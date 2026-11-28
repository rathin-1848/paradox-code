import {create} from 'zustand';
import {analyzeSourceCode} from '../analyzers/codeAnalyzer';
import {formatCodeWithPrettier} from '../analyzers/formatter';
import {
  createVfsFile,
  createVfsFolder,
  deleteVfsNode,
  duplicateVfsFile,
  renameOrMoveVfsNode,
} from '../filesystem/vfs';
import {runtimeManager} from '../runtimes/runtimeManager';
import {
  appendExecutionHistoryToDb,
  clearAllLocalDataDb,
  clearExecutionHistoryDb,
  DEFAULT_EDITOR_SETTINGS,
  deleteProjectFromDb,
  getProjectFromDb,
  listProjectsFromDb,
  loadEditorSettingsFromDb,
  loadExecutionHistoryFromDb,
  saveEditorSettingsToDb,
  saveProjectToDb,
} from '../storage/indexedDb';
import {instantiateProjectFromTemplate, PROJECT_TEMPLATES} from '../templates/projectTemplates';
import {applyThemeToDocument} from '../themes/themes';
import type {
  ActivityView,
  BottomTab,
  EditorSettings,
  ExecutionRecord,
  LanguageId,
  OutputLine,
  PreviewConsoleEntry,
  ProblemMarker,
  ProjectRecord,
  ProjectTemplate,
  RightPaneMode,
  ToastMessage,
} from '../types/ide';
import {detectLanguageFromPath} from '../utils/languageUtils';

let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingInputResolver: ((value: string) => void) | null = null;

interface IdeState {
  initialized: boolean;
  projects: ProjectRecord[];
  activeProject: ProjectRecord | null;
  dirtyFiles: Record<string, boolean>;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  settings: EditorSettings;

  // Layout
  sidebarOpen: boolean;
  sidebarWidth: number;
  activityView: ActivityView;
  bottomOpen: boolean;
  bottomHeight: number;
  bottomTab: BottomTab;
  rightPane: RightPaneMode;
  splitFilePath: string | null;

  // Editor telemetry
  cursorLine: number;
  cursorColumn: number;
  revealLineRequest: {filePath: string; line: number; ts: number} | null;

  // Execution & diagnostics
  isRunning: boolean;
  runtimeStatusText: string;
  outputLines: OutputLine[];
  problems: ProblemMarker[];
  executionHistory: ExecutionRecord[];
  previewConsole: PreviewConsoleEntry[];
  previewRefreshNonce: number;

  // Interactive stdin prompt
  inputPrompt: {prompt: string} | null;
  cppStdinBuffer: string;

  // Modals & UI
  commandPaletteOpen: boolean;
  quickOpenOpen: boolean;
  settingsOpen: boolean;
  aboutOpen: boolean;
  gotoLineOpen: boolean;
  toasts: ToastMessage[];

  // Actions
  initApp: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  createProjectFromTemplate: (template: ProjectTemplate, customName?: string) => Promise<ProjectRecord>;
  createBlankProject: (name: string, language: LanguageId) => Promise<ProjectRecord>;
  openProjectById: (id: string) => Promise<ProjectRecord | null>;
  importLoadedProject: (project: ProjectRecord, prefs?: Partial<EditorSettings>) => Promise<ProjectRecord>;
  closeActiveProject: () => void;
  renameProject: (id: string, newName: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  clearAllProjects: () => Promise<void>;

  // File operations
  openFileTab: (path: string) => void;
  closeFileTab: (path: string) => void;
  setActiveTab: (path: string | null) => void;
  setSplitFilePath: (path: string | null) => void;
  updateFileContent: (path: string, content: string) => void;
  createFile: (path: string, content?: string) => void;
  createFolder: (path: string) => void;
  renameOrMoveNode: (oldPath: string, newPath: string) => void;
  duplicateFile: (path: string) => void;
  deleteNode: (path: string) => void;
  mergeImportedFiles: (newFiles: ProjectRecord['files']) => void;
  setActiveFileLanguage: (lang: LanguageId) => void;
  saveActiveFile: () => Promise<void>;
  saveAllFiles: () => Promise<void>;
  formatActiveDocument: () => Promise<void>;

  // Execution
  runFile: (targetPath?: string) => Promise<void>;
  stopExecution: () => void;
  submitInputPrompt: (value: string) => void;
  cancelInputPrompt: () => void;
  setCppStdinBuffer: (val: string) => void;
  appendOutput: (stream: OutputLine['stream'], text: string, imageDataUrl?: string) => void;
  clearOutput: () => void;
  clearExecutionHistory: () => Promise<void>;
  appendPreviewConsole: (entry: Omit<PreviewConsoleEntry, 'id' | 'timestamp'>) => void;
  clearPreviewConsole: () => void;
  triggerPreviewRefresh: () => void;

  // UI & Settings
  updateSettings: (partial: Partial<EditorSettings>) => Promise<void>;
  setCursorPosition: (line: number, column: number) => void;
  requestRevealLine: (filePath: string, line: number) => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarWidth: (width: number) => void;
  setActivityView: (view: ActivityView) => void;
  setBottomOpen: (open: boolean) => void;
  setBottomHeight: (height: number) => void;
  setBottomTab: (tab: BottomTab) => void;
  setRightPane: (mode: RightPaneMode) => void;
  setModalState: (
    modal: 'commandPaletteOpen' | 'quickOpenOpen' | 'settingsOpen' | 'aboutOpen' | 'gotoLineOpen',
    open: boolean
  ) => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

function computeProjectProblems(project: ProjectRecord | null): ProblemMarker[] {
  if (!project) return [];
  const all: ProblemMarker[] = [];
  for (const node of Object.values(project.files)) {
    if (node.type !== 'file' || node.isBinary) continue;
    const lang = node.language ?? detectLanguageFromPath(node.path);
    const markers = analyzeSourceCode(node.content, node.path, lang);
    all.push(...markers);
  }
  return all;
}

function scheduleAutoSave(get: () => IdeState, set: (partial: Partial<IdeState>) => void) {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  const {settings} = get();
  if (!settings.autoSave) return;
  autoSaveTimer = setTimeout(async () => {
    const current = get().activeProject;
    if (!current) return;
    set({saveStatus: 'saving'});
    await saveProjectToDb(current);
    set({saveStatus: 'saved', dirtyFiles: {}});
  }, 550);
}

export const useIdeStore = create<IdeState>((set, get) => ({
  initialized: false,
  projects: [],
  activeProject: null,
  dirtyFiles: {},
  saveStatus: 'saved',
  settings: DEFAULT_EDITOR_SETTINGS,

  sidebarOpen: true,
  sidebarWidth: 260,
  activityView: 'explorer',
  bottomOpen: true,
  bottomHeight: 230,
  bottomTab: 'output',
  rightPane: 'none',
  splitFilePath: null,

  cursorLine: 1,
  cursorColumn: 1,
  revealLineRequest: null,

  isRunning: false,
  runtimeStatusText: 'Ready (Local Browser)',
  outputLines: [],
  problems: [],
  executionHistory: [],
  previewConsole: [],
  previewRefreshNonce: 1,

  inputPrompt: null,
  cppStdinBuffer: '',

  commandPaletteOpen: false,
  quickOpenOpen: false,
  settingsOpen: false,
  aboutOpen: false,
  gotoLineOpen: false,
  toasts: [],

  initApp: async () => {
    if (get().initialized) return;
    const [settings, projects, history] = await Promise.all([
      loadEditorSettingsFromDb(),
      listProjectsFromDb(),
      loadExecutionHistoryFromDb(),
    ]);
    applyThemeToDocument(settings.theme);

    let finalProjects = projects;
    // Seed 2 starter sample projects on very first launch so users can jump right in
    if (finalProjects.length === 0) {
      const webSample = instantiateProjectFromTemplate(
        PROJECT_TEMPLATES.find((t) => t.id === 'web-landing') ?? PROJECT_TEMPLATES[0],
        'Welcome Website'
      );
      const pySample = instantiateProjectFromTemplate(PROJECT_TEMPLATES[0], 'Hello Python');
      await saveProjectToDb(pySample);
      await saveProjectToDb(webSample);
      finalProjects = [webSample, pySample];
    }

    set({
      initialized: true,
      settings,
      projects: finalProjects,
      executionHistory: history,
    });
  },

  refreshProjects: async () => {
    const projects = await listProjectsFromDb();
    set({projects});
  },

  createProjectFromTemplate: async (template, customName) => {
    const project = instantiateProjectFromTemplate(template, customName);
    await saveProjectToDb(project);
    const projects = await listProjectsFromDb();
    const initialRightPane: RightPaneMode =
      project.primaryLanguage === 'html' || project.primaryLanguage === 'markdown'
        ? 'preview'
        : project.primaryLanguage === 'sql'
          ? 'sql'
          : 'none';
    set({
      projects,
      activeProject: project,
      dirtyFiles: {},
      saveStatus: 'saved',
      rightPane: initialRightPane,
      splitFilePath: null,
      problems: computeProjectProblems(project),
      outputLines: [],
      previewConsole: [],
    });
    return project;
  },

  createBlankProject: async (name, language) => {
    const extMap: Record<LanguageId, string> = {
      python: 'main.py',
      c: 'main.c',
      cpp: 'main.cpp',
      java: 'Main.java',
      javascript: 'index.js',
      typescript: 'index.ts',
      html: 'index.html',
      css: 'styles.css',
      sql: 'queries.sql',
      json: 'data.json',
      xml: 'config.xml',
      markdown: 'README.md',
      php: 'index.php',
      kotlin: 'Main.kt',
      rust: 'main.rs',
      go: 'main.go',
      yaml: 'config.yaml',
      shell: 'script.sh',
      plaintext: 'notes.txt',
    };
    const starterMap: Partial<Record<LanguageId, string>> = {
      python: 'print("Hello from Paradox Code!")\n',
      c: '#include <stdio.h>\n\nint main() {\n    printf("Hello, Paradox Code!\\n");\n    return 0;\n}\n',
      cpp: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, Paradox Code!" << endl;\n    return 0;\n}\n',
      javascript: 'console.log("Hello from Paradox Code!");\n',
      typescript: 'const greeting: string = "Hello from Paradox Code!";\nconsole.log(greeting);\n',
      html: '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <title>New Project</title>\n  </head>\n  <body>\n    <h1>Hello, Paradox Code</h1>\n  </body>\n</html>\n',
      sql: 'CREATE TABLE items (id INTEGER PRIMARY KEY, title TEXT);\nINSERT INTO items (title) VALUES (\'First item\');\nSELECT * FROM items;\n',
      markdown: '# New Project\n\nStart writing your documentation here.\n',
    };
    const entry = extMap[language] || 'main.txt';
    const files = createVfsFile({}, entry, starterMap[language] ?? '');
    const now = Date.now();
    const project: ProjectRecord = {
      id: `proj_${now}_${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim() || 'Untitled Project',
      description: `Custom ${language} project`,
      primaryLanguage: language,
      createdAt: now,
      updatedAt: now,
      files,
      openTabs: [entry],
      activeTab: entry,
      settings: {
        entryFile: entry,
        defaultLanguage: language,
        previewAutoRefresh: true,
        pythonPackages: [],
      },
    };
    await saveProjectToDb(project);
    const projects = await listProjectsFromDb();
    set({
      projects,
      activeProject: project,
      dirtyFiles: {},
      saveStatus: 'saved',
      rightPane:
        language === 'html' || language === 'markdown'
          ? 'preview'
          : language === 'sql'
            ? 'sql'
            : 'none',
      splitFilePath: null,
      problems: computeProjectProblems(project),
      outputLines: [],
    });
    return project;
  },

  openProjectById: async (id) => {
    const project = await getProjectFromDb(id);
    if (!project) return null;
    const rightPane: RightPaneMode =
      project.primaryLanguage === 'html' || project.primaryLanguage === 'markdown'
        ? 'preview'
        : project.primaryLanguage === 'sql'
          ? 'sql'
          : 'none';
    set({
      activeProject: project,
      dirtyFiles: {},
      saveStatus: 'saved',
      rightPane,
      splitFilePath: null,
      problems: computeProjectProblems(project),
      outputLines: [],
      previewConsole: [],
    });
    return project;
  },

  importLoadedProject: async (project, prefs) => {
    await saveProjectToDb(project);
    if (prefs) {
      await get().updateSettings(prefs);
    }
    const projects = await listProjectsFromDb();
    const rightPane: RightPaneMode =
      project.primaryLanguage === 'html' || project.primaryLanguage === 'markdown'
        ? 'preview'
        : project.primaryLanguage === 'sql'
          ? 'sql'
          : 'none';
    set({
      projects,
      activeProject: project,
      dirtyFiles: {},
      saveStatus: 'saved',
      rightPane,
      splitFilePath: null,
      problems: computeProjectProblems(project),
      outputLines: [],
    });
    return project;
  },

  closeActiveProject: () => {
    runtimeManager.stopExecution();
    set({activeProject: null, isRunning: false, splitFilePath: null});
  },

  renameProject: async (id, newName) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const target = await getProjectFromDb(id);
    if (!target) return;
    const updated = {...target, name: trimmed, updatedAt: Date.now()};
    await saveProjectToDb(updated);
    const projects = await listProjectsFromDb();
    set((s) => ({
      projects,
      activeProject: s.activeProject?.id === id ? updated : s.activeProject,
    }));
  },

  duplicateProject: async (id) => {
    const target = await getProjectFromDb(id);
    if (!target) return;
    const now = Date.now();
    const copy: ProjectRecord = {
      ...target,
      id: `proj_${now}_${Math.random().toString(36).slice(2, 7)}`,
      name: `${target.name} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await saveProjectToDb(copy);
    const projects = await listProjectsFromDb();
    set({projects});
    get().addToast({type: 'success', title: `Duplicated "${target.name}"`});
  },

  deleteProject: async (id) => {
    await deleteProjectFromDb(id);
    const projects = await listProjectsFromDb();
    set((s) => ({
      projects,
      activeProject: s.activeProject?.id === id ? null : s.activeProject,
    }));
    get().addToast({type: 'info', title: 'Project deleted from local storage'});
  },

  clearAllProjects: async () => {
    await clearAllLocalDataDb();
    set({projects: [], activeProject: null, executionHistory: []});
    get().addToast({type: 'info', title: 'Local IndexedDB workspace cleared'});
  },

  openFileTab: (path) => {
    const proj = get().activeProject;
    if (!proj || !proj.files[path] || proj.files[path].type !== 'file') return;
    const openTabs = proj.openTabs.includes(path) ? proj.openTabs : [...proj.openTabs, path];
    const nextProj = {...proj, openTabs, activeTab: path};
    set({
      activeProject: nextProj,
      rightPane:
        path.toLowerCase().endsWith('.sql')
          ? 'sql'
          : path.toLowerCase().endsWith('.html') || path.toLowerCase().endsWith('.md')
            ? 'preview'
            : get().rightPane,
    });
    saveProjectToDb(nextProj);
  },

  closeFileTab: (path) => {
    const proj = get().activeProject;
    if (!proj) return;
    const openTabs = proj.openTabs.filter((t) => t !== path);
    const activeTab =
      proj.activeTab === path ? (openTabs[openTabs.length - 1] ?? null) : proj.activeTab;
    const nextProj = {...proj, openTabs, activeTab};
    set((s) => ({
      activeProject: nextProj,
      splitFilePath: s.splitFilePath === path ? null : s.splitFilePath,
    }));
    saveProjectToDb(nextProj);
  },

  setActiveTab: (path) => {
    const proj = get().activeProject;
    if (!proj) return;
    const nextProj = {...proj, activeTab: path};
    set({activeProject: nextProj});
    saveProjectToDb(nextProj);
  },

  setSplitFilePath: (path) => set({splitFilePath: path}),

  updateFileContent: (path, content) => {
    const proj = get().activeProject;
    if (!proj || !proj.files[path]) return;
    const updatedNode = {
      ...proj.files[path],
      content,
      updatedAt: Date.now(),
    };
    const nextProj: ProjectRecord = {
      ...proj,
      updatedAt: Date.now(),
      files: {...proj.files, [path]: updatedNode},
    };
    set((s) => ({
      activeProject: nextProj,
      dirtyFiles: {...s.dirtyFiles, [path]: true},
      saveStatus: 'unsaved',
      problems: computeProjectProblems(nextProj),
      previewRefreshNonce: nextProj.settings.previewAutoRefresh
        ? s.previewRefreshNonce + 1
        : s.previewRefreshNonce,
    }));
    scheduleAutoSave(get, set);
  },

  createFile: (path, content = '') => {
    const proj = get().activeProject;
    if (!proj) return;
    try {
      const files = createVfsFile(proj.files, path, content);
      const normalized = Object.keys(files).find((k) => k.toLowerCase() === path.toLowerCase()) || path;
      const openTabs = proj.openTabs.includes(normalized)
        ? proj.openTabs
        : [...proj.openTabs, normalized];
      const nextProj: ProjectRecord = {
        ...proj,
        updatedAt: Date.now(),
        files,
        openTabs,
        activeTab: normalized,
      };
      set({
        activeProject: nextProj,
        problems: computeProjectProblems(nextProj),
        saveStatus: 'unsaved',
      });
      scheduleAutoSave(get, set);
    } catch (err) {
      get().addToast({
        type: 'error',
        title: 'Cannot create file',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  },

  createFolder: (path) => {
    const proj = get().activeProject;
    if (!proj) return;
    try {
      const files = createVfsFolder(proj.files, path);
      const nextProj: ProjectRecord = {...proj, updatedAt: Date.now(), files};
      set({activeProject: nextProj, saveStatus: 'unsaved'});
      scheduleAutoSave(get, set);
    } catch (err) {
      get().addToast({
        type: 'error',
        title: 'Cannot create folder',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  },

  renameOrMoveNode: (oldPath, newPath) => {
    const proj = get().activeProject;
    if (!proj) return;
    try {
      const files = renameOrMoveVfsNode(proj.files, oldPath, newPath);
      const remap = (p: string) =>
        p === oldPath
          ? newPath
          : p.startsWith(`${oldPath}/`)
            ? `${newPath}/${p.slice(oldPath.length + 1)}`
            : p;
      const openTabs = proj.openTabs.map(remap).filter((p) => Boolean(files[p]));
      const activeTab = proj.activeTab ? remap(proj.activeTab) : null;
      const nextProj: ProjectRecord = {
        ...proj,
        updatedAt: Date.now(),
        files,
        openTabs,
        activeTab: activeTab && files[activeTab] ? activeTab : openTabs[0] ?? null,
      };
      set({
        activeProject: nextProj,
        problems: computeProjectProblems(nextProj),
        saveStatus: 'unsaved',
      });
      scheduleAutoSave(get, set);
    } catch (err) {
      get().addToast({
        type: 'error',
        title: 'Rename / Move failed',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  },

  duplicateFile: (path) => {
    const proj = get().activeProject;
    if (!proj) return;
    try {
      const {files, newPath} = duplicateVfsFile(proj.files, path);
      const nextProj: ProjectRecord = {
        ...proj,
        updatedAt: Date.now(),
        files,
        openTabs: [...proj.openTabs, newPath],
        activeTab: newPath,
      };
      set({
        activeProject: nextProj,
        problems: computeProjectProblems(nextProj),
        saveStatus: 'unsaved',
      });
      scheduleAutoSave(get, set);
    } catch (err) {
      get().addToast({
        type: 'error',
        title: 'Duplicate failed',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  },

  deleteNode: (path) => {
    const proj = get().activeProject;
    if (!proj) return;
    const files = deleteVfsNode(proj.files, path);
    const openTabs = proj.openTabs.filter((t) => Boolean(files[t]));
    const activeTab =
      proj.activeTab && files[proj.activeTab] ? proj.activeTab : openTabs[0] ?? null;
    const nextProj: ProjectRecord = {
      ...proj,
      updatedAt: Date.now(),
      files,
      openTabs,
      activeTab,
    };
    set((s) => ({
      activeProject: nextProj,
      splitFilePath: s.splitFilePath && files[s.splitFilePath] ? s.splitFilePath : null,
      problems: computeProjectProblems(nextProj),
      saveStatus: 'unsaved',
    }));
    scheduleAutoSave(get, set);
  },

  mergeImportedFiles: (newFiles) => {
    const proj = get().activeProject;
    if (!proj) return;
    const merged = {...proj.files, ...newFiles};
    const nextProj: ProjectRecord = {...proj, updatedAt: Date.now(), files: merged};
    set({
      activeProject: nextProj,
      problems: computeProjectProblems(nextProj),
      saveStatus: 'unsaved',
    });
    scheduleAutoSave(get, set);
  },

  setActiveFileLanguage: (lang) => {
    const proj = get().activeProject;
    if (!proj || !proj.activeTab || !proj.files[proj.activeTab]) return;
    const target = proj.files[proj.activeTab];
    const nextProj: ProjectRecord = {
      ...proj,
      files: {
        ...proj.files,
        [proj.activeTab]: {...target, language: lang, updatedAt: Date.now()},
      },
    };
    set({activeProject: nextProj, problems: computeProjectProblems(nextProj)});
    saveProjectToDb(nextProj);
  },

  saveActiveFile: async () => {
    const proj = get().activeProject;
    if (!proj) return;
    set({saveStatus: 'saving'});
    await saveProjectToDb(proj);
    const projects = await listProjectsFromDb();
    set((s) => {
      const nextDirty = {...s.dirtyFiles};
      if (proj.activeTab) delete nextDirty[proj.activeTab];
      return {projects, dirtyFiles: nextDirty, saveStatus: 'saved'};
    });
  },

  saveAllFiles: async () => {
    const proj = get().activeProject;
    if (!proj) return;
    set({saveStatus: 'saving'});
    await saveProjectToDb(proj);
    const projects = await listProjectsFromDb();
    set({projects, dirtyFiles: {}, saveStatus: 'saved'});
    get().addToast({type: 'success', title: 'All project files saved locally'});
  },

  formatActiveDocument: async () => {
    const proj = get().activeProject;
    if (!proj || !proj.activeTab) return;
    const node = proj.files[proj.activeTab];
    if (!node || node.isBinary) return;
    const lang = node.language ?? detectLanguageFromPath(node.path);
    try {
      const res = await formatCodeWithPrettier(node.content, lang, get().settings.tabSize);
      if (!res.supported) {
        get().addToast({
          type: 'info',
          title: `Prettier formatting not available for ${lang}`,
          detail: 'Supported: JS, TS, HTML, CSS, JSON, Markdown, YAML.',
        });
        return;
      }
      get().updateFileContent(node.path, res.formatted);
      get().addToast({type: 'success', title: `Formatted ${node.name}`});
    } catch (err) {
      get().addToast({
        type: 'error',
        title: 'Format failed (fix syntax errors first)',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  },

  runFile: async (targetPath) => {
    const proj = get().activeProject;
    if (!proj) return;
    const filePath = targetPath ?? proj.activeTab ?? proj.settings.entryFile;
    if (!filePath || !proj.files[filePath]) {
      get().addToast({type: 'warning', title: 'Select a file to run'});
      return;
    }

    const node = proj.files[filePath];
    const lang = node.language ?? detectLanguageFromPath(node.path);

    if (lang === 'html' || lang === 'css' || lang === 'markdown') {
      set({rightPane: 'preview', previewRefreshNonce: get().previewRefreshNonce + 1});
      get().appendOutput('info', `Opened Live Preview for ${filePath}.`);
      return;
    }

    if (lang === 'sql') {
      set({rightPane: 'sql'});
      get().appendOutput('info', `Opened SQLite Workspace for ${filePath}. Click "Execute SQL" in the SQL panel.`);
      return;
    }

    if (lang !== 'python' && lang !== 'javascript' && lang !== 'typescript' && lang !== 'c' && lang !== 'cpp') {
      set({bottomOpen: true, bottomTab: 'output'});
      get().appendOutput(
        'stderr',
        `Execution unsupported for "${lang}". Paradox Code provides syntax highlighting and editing for ${lang}, but no local ${lang} compiler/runtime is bundled in the browser.`
      );
      return;
    }

    set({
      isRunning: true,
      bottomOpen: true,
      bottomTab: 'output',
      runtimeStatusText: `Running ${filePath}...`,
    });
    get().appendOutput('system', `Running ${filePath} (${lang})...`);

    const onOutput = (stream: 'stdout' | 'stderr' | 'info' | 'system', text: string) => {
      get().appendOutput(stream, text);
    };

    try {
      let result: {durationMs: number; status: 'success' | 'error'} = {
        durationMs: 0,
        status: 'success',
      };

      if (lang === 'javascript' || lang === 'typescript') {
        result = await runtimeManager.runJavaScriptOrTypeScript(
          node.content,
          node.path,
          lang === 'typescript',
          {
            onOutput,
            onErrorMarker: (line, message) => {
              if (line) {
                set((s) => ({
                  problems: [
                    ...s.problems.filter((p) => p.source !== 'Runtime Error'),
                    {
                      id: `runtime-${Date.now()}`,
                      filePath,
                      line,
                      column: 1,
                      severity: 'error',
                      message,
                      source: 'Runtime Error',
                    },
                  ],
                }));
              }
            },
          }
        );
      } else if (lang === 'c' || lang === 'cpp') {
        result = await runtimeManager.runCpp(node.content, get().cppStdinBuffer, {
          onOutput,
          onErrorMarker: (line, message) => {
            if (line) {
              set((s) => ({
                problems: [
                  ...s.problems.filter((p) => p.source !== 'Runtime Error'),
                  {
                    id: `runtime-${Date.now()}`,
                    filePath,
                    line,
                    column: 1,
                    severity: 'error',
                    message,
                    source: 'Runtime Error',
                  },
                ],
              }));
            }
          },
        });
      } else if (lang === 'python') {
        const vfsPayload: Record<string, {content: string; isBinary?: boolean}> = {};
        for (const [k, v] of Object.entries(proj.files)) {
          if (v.type === 'file') {
            vfsPayload[k] = {content: v.content, isBinary: v.isBinary};
          }
        }
        result = await runtimeManager.runPython(
          filePath,
          vfsPayload,
          proj.settings.pythonPackages ?? [],
          {
            onOutput,
            onStatus: (statusMsg) => set({runtimeStatusText: statusMsg}),
            onChart: (imageDataUrl) => {
              get().appendOutput('chart', 'Matplotlib chart rendered:', imageDataUrl);
            },
            onInputRequest: (prompt) =>
              new Promise<string>((resolve) => {
                pendingInputResolver = resolve;
                set({inputPrompt: {prompt}});
              }),
            onFilesUpdated: (updatedFiles) => {
              const latest = get().activeProject;
              if (!latest) return;
              let nextFiles = {...latest.files};
              let changed = false;
              for (const [relPath, text] of Object.entries(updatedFiles)) {
                if (!nextFiles[relPath] || nextFiles[relPath].content !== text) {
                  nextFiles = createVfsFile(nextFiles, relPath, text);
                  changed = true;
                }
              }
              if (changed) {
                const updatedProj = {...latest, files: nextFiles, updatedAt: Date.now()};
                set({activeProject: updatedProj});
                saveProjectToDb(updatedProj);
              }
            },
            onErrorMarker: (line, message) => {
              if (line) {
                set((s) => ({
                  problems: [
                    ...s.problems.filter((p) => p.source !== 'Runtime Error'),
                    {
                      id: `runtime-${Date.now()}`,
                      filePath,
                      line,
                      column: 1,
                      severity: 'error',
                      message,
                      source: 'Runtime Error',
                    },
                  ],
                }));
              }
            },
          }
        );
      }

      const record: ExecutionRecord = {
        id: `exec_${Date.now()}`,
        timestamp: Date.now(),
        filePath,
        language: lang,
        status: result.status,
        durationMs: result.durationMs,
        summary:
          result.status === 'success'
            ? `Completed in ${result.durationMs} ms`
            : `Failed after ${result.durationMs} ms`,
      };
      await appendExecutionHistoryToDb(record);
      set((s) => ({
        isRunning: false,
        runtimeStatusText: 'Ready (Local Browser)',
        executionHistory: [record, ...s.executionHistory].slice(0, 100),
      }));
      get().appendOutput('info', `Finished in ${result.durationMs} ms.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isStopped = msg.toLowerCase().includes('stopped by user');
      const record: ExecutionRecord = {
        id: `exec_${Date.now()}`,
        timestamp: Date.now(),
        filePath,
        language: lang,
        status: isStopped ? 'stopped' : 'error',
        durationMs: 0,
        summary: msg,
      };
      await appendExecutionHistoryToDb(record);
      set((s) => ({
        isRunning: false,
        inputPrompt: null,
        runtimeStatusText: 'Ready (Local Browser)',
        executionHistory: [record, ...s.executionHistory].slice(0, 100),
      }));
    }
  },

  stopExecution: () => {
    if (pendingInputResolver) {
      pendingInputResolver('');
      pendingInputResolver = null;
    }
    const stopped = runtimeManager.stopExecution();
    set({isRunning: false, inputPrompt: null, runtimeStatusText: 'Execution stopped'});
    if (stopped) {
      get().appendOutput('stderr', 'Execution terminated by user (worker recycled).');
    }
  },

  submitInputPrompt: (value) => {
    if (pendingInputResolver) {
      const res = pendingInputResolver;
      pendingInputResolver = null;
      set({inputPrompt: null});
      res(value);
    }
  },

  cancelInputPrompt: () => {
    get().stopExecution();
  },

  setCppStdinBuffer: (val) => set({cppStdinBuffer: val}),

  appendOutput: (stream, text, imageDataUrl) => {
    const entry: OutputLine = {
      id: `out_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      stream,
      text,
      imageDataUrl,
    };
    set((s) => ({outputLines: [...s.outputLines.slice(-400), entry]}));
  },

  clearOutput: () => set({outputLines: []}),

  clearExecutionHistory: async () => {
    await clearExecutionHistoryDb();
    set({executionHistory: []});
  },

  appendPreviewConsole: (entry) => {
    const item: PreviewConsoleEntry = {
      ...entry,
      id: `pc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    set((s) => ({previewConsole: [...s.previewConsole.slice(-150), item]}));
  },

  clearPreviewConsole: () => set({previewConsole: []}),

  triggerPreviewRefresh: () =>
    set((s) => ({previewRefreshNonce: s.previewRefreshNonce + 1})),

  updateSettings: async (partial) => {
    const next = {...get().settings, ...partial};
    applyThemeToDocument(next.theme);
    await saveEditorSettingsToDb(next);
    set({settings: next});
  },

  setCursorPosition: (line, column) => set({cursorLine: line, cursorColumn: column}),

  requestRevealLine: (filePath, line) => {
    get().openFileTab(filePath);
    set({revealLineRequest: {filePath, line, ts: Date.now()}});
  },

  setSidebarOpen: (open) => set({sidebarOpen: open}),
  setSidebarWidth: (width) => set({sidebarWidth: Math.max(200, Math.min(460, width))}),
  setActivityView: (view) =>
    set((s) => ({
      activityView: view,
      sidebarOpen: s.activityView === view ? !s.sidebarOpen : true,
    })),
  setBottomOpen: (open) => set({bottomOpen: open}),
  setBottomHeight: (height) => set({bottomHeight: Math.max(130, Math.min(480, height))}),
  setBottomTab: (tab) => set({bottomTab: tab, bottomOpen: true}),
  setRightPane: (mode) => set({rightPane: mode}),
  setModalState: (modal, open) => set({[modal]: open} as Partial<IdeState>),

  addToast: (toast) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    set((s) => ({toasts: [...s.toasts, {...toast, id}]}));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) =>
    set((s) => ({toasts: s.toasts.filter((t) => t.id !== id)})),
}));
