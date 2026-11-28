import React, {useRef, useState} from 'react';
import {
  AlertCircle,
  BookOpen,
  Bug,
  ChevronDown,
  Cpu,
  Database,
  Download,
  FileArchive,
  Files,
  GitBranch,
  Globe,
  Home,
  LayoutTemplate,
  Play,
  Save,
  Search,
  Settings,
  Square,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {AssistantPanel} from '../components/AssistantPanel';
import {BrandLogo} from '../components/BrandLogo';
import {DebugPanel} from '../components/DebugPanel';
import {GitHubToolsPanel} from '../components/GitHubToolsPanel';
import {RuntimeManagerPanel} from '../components/RuntimeManagerPanel';
import {SearchPanel} from '../components/SearchPanel';
import {SqlWorkspace} from '../components/SqlWorkspace';
import {TemplatesPanel} from '../components/TemplatesPanel';
import {CodeEditorPane} from '../editor/CodeEditorPane';
import {FileExplorer} from '../explorer/FileExplorer';
import {
  downloadSingleFile,
  exportProjectAsPcode,
  exportProjectAsZip,
} from '../exporters/projectExporter';
import {useKeyboardShortcuts} from '../hooks/useKeyboardShortcuts';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {LivePreviewPane} from '../preview/LivePreviewPane';
import {saveProjectToLocalFolder} from '../storage/fileSystemAccess';
import {useIdeStore} from '../stores/useIdeStore';
import {VirtualTerminal} from '../terminal/VirtualTerminal';
import type {ActivityView, BottomTab, LanguageId} from '../types/ide';
import {ALL_LANGUAGES, detectLanguageFromPath, LANGUAGES} from '../utils/languageUtils';

interface IdeWorkspacePageProps {
  onGoHome: () => void;
}

type TopMenuKey =
  | 'File'
  | 'Edit'
  | 'Selection'
  | 'View'
  | 'Go'
  | 'Run'
  | 'Terminal'
  | 'Help';

export const IdeWorkspacePage: React.FC<IdeWorkspacePageProps> = ({onGoHome}) => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const settings = useIdeStore((s) => s.settings);
  const saveStatus = useIdeStore((s) => s.saveStatus);
  const sidebarOpen = useIdeStore((s) => s.sidebarOpen);
  const sidebarWidth = useIdeStore((s) => s.sidebarWidth);
  const activityView = useIdeStore((s) => s.activityView);
  const bottomOpen = useIdeStore((s) => s.bottomOpen);
  const bottomHeight = useIdeStore((s) => s.bottomHeight);
  const bottomTab = useIdeStore((s) => s.bottomTab);
  const rightPane = useIdeStore((s) => s.rightPane);
  const cursorLine = useIdeStore((s) => s.cursorLine);
  const cursorColumn = useIdeStore((s) => s.cursorColumn);
  const isRunning = useIdeStore((s) => s.isRunning);
  const runtimeStatusText = useIdeStore((s) => s.runtimeStatusText);
  const outputLines = useIdeStore((s) => s.outputLines);
  const problems = useIdeStore((s) => s.problems);
  const executionHistory = useIdeStore((s) => s.executionHistory);

  const renameProject = useIdeStore((s) => s.renameProject);
  const saveAllFiles = useIdeStore((s) => s.saveAllFiles);
  const runFile = useIdeStore((s) => s.runFile);
  const stopExecution = useIdeStore((s) => s.stopExecution);
  const createFile = useIdeStore((s) => s.createFile);
  const createFolder = useIdeStore((s) => s.createFolder);
  const formatActiveDocument = useIdeStore((s) => s.formatActiveDocument);
  const setSidebarOpen = useIdeStore((s) => s.setSidebarOpen);
  const setSidebarWidth = useIdeStore((s) => s.setSidebarWidth);
  const setActivityView = useIdeStore((s) => s.setActivityView);
  const setBottomOpen = useIdeStore((s) => s.setBottomOpen);
  const setBottomHeight = useIdeStore((s) => s.setBottomHeight);
  const setBottomTab = useIdeStore((s) => s.setBottomTab);
  const setRightPane = useIdeStore((s) => s.setRightPane);
  const setModalState = useIdeStore((s) => s.setModalState);
  const setActiveFileLanguage = useIdeStore((s) => s.setActiveFileLanguage);
  const clearOutput = useIdeStore((s) => s.clearOutput);
  const clearExecutionHistory = useIdeStore((s) => s.clearExecutionHistory);
  const requestRevealLine = useIdeStore((s) => s.requestRevealLine);
  const closeActiveProject = useIdeStore((s) => s.closeActiveProject);
  const addToast = useIdeStore((s) => s.addToast);

  useKeyboardShortcuts(true);
  const isOnline = useOnlineStatus();

  const [openMenu, setOpenMenu] = useState<TopMenuKey | null>(null);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const [editingProjName, setEditingProjName] = useState(false);
  const [projNameDraft, setProjNameDraft] = useState('');

  const resizingSidebar = useRef(false);
  const resizingBottom = useRef(false);

  if (!activeProject) return null;

  const activePath = activeProject.activeTab;
  const activeNode = activePath ? activeProject.files[activePath] : null;
  const activeLang: LanguageId = activeNode
    ? activeNode.language ?? detectLanguageFromPath(activeNode.path)
    : activeProject.primaryLanguage;

  const errorCount = problems.filter((p) => p.severity === 'error').length;
  const warningCount = problems.filter((p) => p.severity === 'warning').length;

  const startSidebarResize = (e: React.MouseEvent) => {
    e.preventDefault();
    resizingSidebar.current = true;
    const onMove = (ev: MouseEvent) => {
      if (!resizingSidebar.current) return;
      const w =
        settings.sidebarPosition === 'left'
          ? ev.clientX - 48
          : window.innerWidth - ev.clientX - 48;
      setSidebarWidth(w);
    };
    const onUp = () => {
      resizingSidebar.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const startBottomResize = (e: React.MouseEvent) => {
    e.preventDefault();
    resizingBottom.current = true;
    const onMove = (ev: MouseEvent) => {
      if (!resizingBottom.current) return;
      setBottomHeight(window.innerHeight - ev.clientY - 26);
    };
    const onUp = () => {
      resizingBottom.current = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const menuDefinitions: Record<
    TopMenuKey,
    Array<{label: string; shortcut?: string; action: () => void}>
  > = {
    File: [
      {
        label: 'New File',
        action: () => createFile(`file_${Date.now().toString().slice(-4)}.py`, ''),
      },
      {
        label: 'New Folder',
        action: () => createFolder(`folder_${Date.now().toString().slice(-4)}`),
      },
      {label: 'Save All', shortcut: 'Ctrl+Shift+S', action: () => void saveAllFiles()},
      {
        label: 'Export ZIP',
        action: () => void exportProjectAsZip(activeProject),
      },
      {
        label: 'Export Native (.pcode)',
        action: () => void exportProjectAsPcode(activeProject, settings),
      },
      {
        label: 'Close Project (Home)',
        action: () => {
          closeActiveProject();
          onGoHome();
        },
      },
    ],
    Edit: [
      {
        label: 'Format Document',
        shortcut: 'Shift+Alt+F',
        action: () => void formatActiveDocument(),
      },
      {
        label: 'Search in All Files',
        shortcut: 'Ctrl+Shift+F',
        action: () => {
          setActivityView('search');
          setSidebarOpen(true);
        },
      },
    ],
    Selection: [
      {
        label: 'Open Command Palette',
        shortcut: 'Ctrl+Shift+P',
        action: () => setModalState('commandPaletteOpen', true),
      },
    ],
    View: [
      {
        label: sidebarOpen ? 'Hide Sidebar' : 'Show Sidebar',
        shortcut: 'Ctrl+B',
        action: () => setSidebarOpen(!sidebarOpen),
      },
      {
        label: bottomOpen ? 'Hide Bottom Panel' : 'Show Bottom Panel',
        action: () => setBottomOpen(!bottomOpen),
      },
      {
        label: rightPane === 'preview' ? 'Hide Live Preview' : 'Open Live Preview',
        action: () => setRightPane(rightPane === 'preview' ? 'none' : 'preview'),
      },
      {
        label: rightPane === 'sql' ? 'Hide SQLite Workspace' : 'Open SQLite Workspace',
        action: () => setRightPane(rightPane === 'sql' ? 'none' : 'sql'),
      },
    ],
    Go: [
      {
        label: 'Quick Open File',
        shortcut: 'Ctrl+P',
        action: () => setModalState('quickOpenOpen', true),
      },
      {
        label: 'Go to Line',
        shortcut: 'Ctrl+G',
        action: () => setModalState('gotoLineOpen', true),
      },
    ],
    Run: [
      {label: 'Run Active File', shortcut: 'Ctrl+Enter', action: () => void runFile()},
      {label: 'Stop Execution', action: stopExecution},
    ],
    Terminal: [
      {label: 'Virtual Terminal', action: () => setBottomTab('terminal')},
      {label: 'Output Console', action: () => setBottomTab('output')},
      {label: 'Problems Panel', action: () => setBottomTab('problems')},
      {label: 'Execution History', action: () => setBottomTab('history')},
    ],
    Help: [
      {
        label: 'Developer Assistant',
        action: () => {
          setActivityView('assistant');
          setSidebarOpen(true);
        },
      },
      {label: 'Settings', action: () => setModalState('settingsOpen', true)},
      {label: 'About Paradox Orbit', action: () => setModalState('aboutOpen', true)},
    ],
  };

  const activityItems: Array<{id: ActivityView; label: string; icon: React.ReactNode}> = [
    {id: 'explorer', label: 'File Explorer', icon: <Files className="w-5 h-5" />},
    {id: 'search', label: 'Search Files', icon: <Search className="w-5 h-5" />},
    {id: 'debug', label: 'Run and Debug', icon: <Bug className="w-5 h-5" />},
    {id: 'runtimes', label: 'Language Runtimes', icon: <Cpu className="w-5 h-5" />},
    {id: 'templates', label: 'Project Templates', icon: <LayoutTemplate className="w-5 h-5" />},
    {id: 'assistant', label: 'Developer Assistant', icon: <BookOpen className="w-5 h-5" />},
    {id: 'github', label: 'GitHub Tools', icon: <GitBranch className="w-5 h-5" />},
  ];

  const renderSidebarContent = () => {
    switch (activityView) {
      case 'explorer':
        return <FileExplorer />;
      case 'search':
        return <SearchPanel />;
      case 'debug':
        return <DebugPanel />;
      case 'runtimes':
        return <RuntimeManagerPanel />;
      case 'templates':
        return <TemplatesPanel />;
      case 'assistant':
        return <AssistantPanel />;
      case 'github':
        return <GitHubToolsPanel />;
      default:
        return <FileExplorer />;
    }
  };

  const activityBarEl = (
    <aside
      aria-label="IDE Activity Bar"
      className="w-12 shrink-0 flex flex-col items-center justify-between py-2 border-r border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B1120]"
    >
      <div className="flex flex-col items-center gap-1">
        {activityItems.map((item) => {
          const active = sidebarOpen && activityView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.label}
              aria-label={item.label}
              onClick={() => setActivityView(item.id)}
              className={`p-2.5 rounded-lg transition-colors ${
                active
                  ? 'bg-violet-600/20 text-violet-600 dark:text-violet-400'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          title="Settings"
          aria-label="Open Settings"
          onClick={() => setModalState('settingsOpen', true)}
          className="p-2.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
        >
          <Settings className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );

  const sidebarEl = sidebarOpen ? (
    <aside
      style={{width: `${sidebarWidth}px`}}
      className="shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F172A] min-h-0 relative"
    >
      {renderSidebarContent()}
      <div
        role="separator"
        aria-orientation="vertical"
        onMouseDown={startSidebarResize}
        className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-violet-500/60"
      />
    </aside>
  ) : null;

  return (
    <div
      className="h-screen flex flex-col overflow-hidden bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100"
      onClick={() => {
        if (openMenu) setOpenMenu(null);
        if (downloadMenuOpen) setDownloadMenuOpen(false);
      }}
    >
      {/* Top IDE Menu Bar */}
      <header className="h-11 shrink-0 flex items-center justify-between gap-4 px-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] text-xs select-none">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            title="Back to Paradox Code Home"
            aria-label="Back to Paradox Code Home"
            onClick={() => {
              closeActiveProject();
              onGoHome();
            }}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <BrandLogo size={20} showWordmark={false} />
            <Home className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </button>

          {/* Menu triggers */}
          <nav className="hidden lg:flex items-center gap-0.5 relative">
            {(Object.keys(menuDefinitions) as TopMenuKey[]).map((key) => (
              <div key={key} className="relative">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenu(openMenu === key ? null : key);
                  }}
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    openMenu === key
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {key}
                </button>
                {openMenu === key && (
                  <div
                    className="absolute left-0 top-full mt-1 z-50 w-56 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {menuDefinitions[key].map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          item.action();
                        }}
                        className="w-full flex items-center justify-between px-3 py-1.5 text-left text-xs hover:bg-violet-600 hover:text-white"
                      >
                        <span>{item.label}</span>
                        {item.shortcut && (
                          <span className="font-mono text-[10px] opacity-70">{item.shortcut}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>

          {/* Editable Project Name + Save Status */}
          <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3 min-w-0">
            {editingProjName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void renameProject(activeProject.id, projNameDraft);
                  setEditingProjName(false);
                }}
              >
                <input
                  type="text"
                  autoFocus
                  value={projNameDraft}
                  onChange={(e) => setProjNameDraft(e.target.value)}
                  onBlur={() => {
                    void renameProject(activeProject.id, projNameDraft);
                    setEditingProjName(false);
                  }}
                  className="rounded border border-violet-500 bg-slate-50 dark:bg-slate-950 px-2 py-0.5 text-xs font-semibold focus:outline-none"
                />
              </form>
            ) : (
              <button
                type="button"
                title="Click to rename project"
                onClick={() => {
                  setProjNameDraft(activeProject.name);
                  setEditingProjName(true);
                }}
                className="font-display font-semibold truncate max-w-[180px] hover:text-violet-500"
              >
                {activeProject.name}
              </button>
            )}
            <span className="text-[11px] text-slate-400 whitespace-nowrap">
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'unsaved'
                  ? 'Unsaved'
                  : 'Saved locally'}
            </span>
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            title="Save All (Ctrl+Shift+S)"
            aria-label="Save All"
            onClick={() => void saveAllFiles()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Save</span>
          </button>

          <button
            type="button"
            onClick={() => setRightPane(rightPane === 'preview' ? 'none' : 'preview')}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
              rightPane === 'preview'
                ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300'
                : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setRightPane(rightPane === 'sql' ? 'none' : 'sql')}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
              rightPane === 'sql'
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">SQL</span>
          </button>

          {!isRunning ? (
            <button
              type="button"
              onClick={() => void runFile()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#7C3AED] px-3 py-1 text-xs font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Run Code
            </button>
          ) : (
            <button
              type="button"
              onClick={stopExecution}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 transition-colors whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" aria-hidden="true" />
              Stop
            </button>
          )}

          {/* Download Project Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDownloadMenuOpen((o) => !o);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Export</span>
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            </button>
            {downloadMenuOpen && (
              <div
                className="absolute right-0 top-full mt-1 z-50 w-56 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    void exportProjectAsZip(activeProject);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-violet-600 hover:text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Download Project (.zip)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    void exportProjectAsPcode(activeProject, settings);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-violet-600 hover:text-white"
                >
                  <FileArchive className="w-3.5 h-3.5" /> Export Native (.pcode)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setDownloadMenuOpen(false);
                    try {
                      const count = await saveProjectToLocalFolder(activeProject);
                      addToast({
                        type: 'success',
                        title: `Saved ${count} file(s) to local folder`,
                      });
                    } catch (err) {
                      addToast({
                        type: 'warning',
                        title: 'Folder Save Unavailable',
                        detail: err instanceof Error ? err.message : String(err),
                      });
                    }
                  }}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-violet-600 hover:text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Save to Local Folder
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Middle Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {settings.sidebarPosition === 'left' && activityBarEl}
        {settings.sidebarPosition === 'left' && sidebarEl}

        {/* Center Editor + Bottom Panel + Optional Right Pane */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex-1 flex min-h-0 min-w-0">
            <CodeEditorPane />
            {rightPane === 'preview' && <LivePreviewPane />}
            {rightPane === 'sql' && <SqlWorkspace />}
          </div>

          {/* Resizable Bottom Panel */}
          {bottomOpen && (
            <section
              style={{height: `${bottomHeight}px`}}
              aria-label="IDE Bottom Panel"
              className="shrink-0 flex flex-col border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] relative"
            >
              <div
                role="separator"
                aria-orientation="horizontal"
                onMouseDown={startBottomResize}
                className="absolute top-0 left-0 right-0 h-1 cursor-row-resize hover:bg-violet-500/60"
              />
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B1120] text-xs">
                <div className="flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      {id: 'terminal', label: 'Terminal'},
                      {id: 'output', label: 'Output'},
                      {id: 'problems', label: `Problems (${problems.length})`},
                      {id: 'debug', label: 'Debug Console'},
                      {id: 'history', label: `Execution History (${executionHistory.length})`},
                    ] as Array<{id: BottomTab; label: string}>
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setBottomTab(t.id)}
                      className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap ${
                        bottomTab === t.id
                          ? 'bg-violet-600/20 text-violet-700 dark:text-violet-300 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {bottomTab === 'output' && outputLines.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          downloadSingleFile(
                            'paradox-output.txt',
                            outputLines.map((l) => l.text).join('\n'),
                            false,
                            'text/plain'
                          )
                        }
                        className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-1.5"
                      >
                        Save .txt
                      </button>
                      <button
                        type="button"
                        aria-label="Clear output"
                        onClick={clearOutput}
                        className="p-1 text-slate-400 hover:text-slate-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setBottomOpen(false)}
                    className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-1.5"
                  >
                    Hide
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-hidden">
                {bottomTab === 'terminal' && <VirtualTerminal />}

                {bottomTab === 'output' && (
                  <div className="h-full overflow-y-auto p-3 font-mono text-xs space-y-1.5">
                    {outputLines.length === 0 ? (
                      <p className="text-slate-500">
                        Click &ldquo;Run Code&rdquo; (or press Ctrl+Enter) to execute Python,
                        JavaScript, TypeScript, C, or C++ locally.
                      </p>
                    ) : (
                      outputLines.map((line) => (
                        <div key={line.id}>
                          <pre
                            className={`whitespace-pre-wrap break-words ${
                              line.stream === 'stderr'
                                ? 'text-red-500'
                                : line.stream === 'system'
                                  ? 'text-violet-500 font-semibold'
                                  : line.stream === 'info'
                                    ? 'text-cyan-500'
                                    : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {line.text}
                          </pre>
                          {line.imageDataUrl && (
                            <div className="mt-2 space-y-1.5">
                              <img
                                src={line.imageDataUrl}
                                alt="Matplotlib plot output"
                                referrerPolicy="no-referrer"
                                className="max-w-md rounded-lg border border-slate-700 bg-white"
                              />
                              <div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadSingleFile(
                                      `chart-${Date.now()}.png`,
                                      line.imageDataUrl!,
                                      true,
                                      'image/png'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded bg-violet-600 px-2.5 py-1 text-[11px] font-sans font-semibold text-white hover:bg-violet-700"
                                >
                                  <Download className="w-3 h-3" aria-hidden="true" />
                                  Download Chart PNG
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {bottomTab === 'problems' && (
                  <div className="h-full overflow-y-auto p-2 space-y-1 text-xs">
                    {problems.length === 0 ? (
                      <p className="p-2 text-slate-500">No problems detected in the workspace.</p>
                    ) : (
                      problems.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => requestRevealLine(p.filePath, p.line)}
                          className="w-full text-left rounded-md px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800/70 flex items-start gap-2.5"
                        >
                          <AlertCircle
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              p.severity === 'error' ? 'text-red-500' : 'text-amber-500'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium text-slate-900 dark:text-slate-100">
                                {p.message}
                              </span>
                              <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                                {p.filePath}:{p.line}:{p.column}
                              </span>
                            </div>
                            {p.explanation && (
                              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                {p.explanation} ({p.source})
                              </p>
                            )}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {bottomTab === 'debug' && (
                  <div className="h-full overflow-y-auto p-3 text-xs space-y-2">
                    <p className="font-semibold text-slate-700 dark:text-slate-200">
                      Execution Sandbox &amp; Diagnostics Summary
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      Active file: <span className="font-mono">{activePath ?? 'None'}</span> ·
                      Runtime mode: {LANGUAGES[activeLang].executionLabel}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {LANGUAGES[activeLang].runtimeNote}
                    </p>
                  </div>
                )}

                {bottomTab === 'history' && (
                  <div className="h-full overflow-y-auto p-2 text-xs">
                    <div className="flex justify-between items-center px-2 pb-2">
                      <span className="text-slate-500">Recent local runs</span>
                      {executionHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void clearExecutionHistory()}
                          className="text-red-500 hover:underline"
                        >
                          Clear History
                        </button>
                      )}
                    </div>
                    {executionHistory.length === 0 ? (
                      <p className="px-2 text-slate-500">No execution history recorded yet.</p>
                    ) : (
                      <div className="space-y-1">
                        {executionHistory.map((h) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between rounded px-2.5 py-1.5 border border-slate-100 dark:border-slate-800/70"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`font-semibold uppercase text-[10px] ${
                                  h.status === 'success'
                                    ? 'text-emerald-500'
                                    : h.status === 'stopped'
                                      ? 'text-amber-500'
                                      : 'text-red-500'
                                }`}
                              >
                                {h.status}
                              </span>
                              <span className="font-mono truncate">{h.filePath}</span>
                              <span className="text-slate-400 truncate">{h.summary}</span>
                            </div>
                            <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0 ml-2">
                              {h.durationMs} ms · {new Date(h.timestamp).toLocaleTimeString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>

        {settings.sidebarPosition === 'right' && sidebarEl}
        {settings.sidebarPosition === 'right' && activityBarEl}
      </div>

      {/* Status Bar */}
      <footer className="h-6 shrink-0 flex items-center justify-between px-3 border-t border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#0B1120] text-[11px] text-slate-600 dark:text-slate-300 select-none">
        <div className="flex items-center gap-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => setBottomTab('problems')}
            className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white tabular-nums whitespace-nowrap"
          >
            <AlertCircle className="w-3 h-3 text-red-500" aria-hidden="true" />
            <span>{errorCount}</span>
            <span className="text-amber-500">⚠ {warningCount}</span>
          </button>

          <span className="text-slate-400">·</span>

          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            {isOnline ? (
              <Wifi className="w-3 h-3 text-emerald-500" aria-hidden="true" />
            ) : (
              <WifiOff className="w-3 h-3 text-amber-500" aria-hidden="true" />
            )}
            {isOnline ? 'Offline PWA Ready' : 'Offline Mode'}
          </span>

          <span className="text-slate-400 hidden sm:inline">·</span>
          <span className="hidden sm:inline truncate max-w-[260px]">{runtimeStatusText}</span>
        </div>

        <div className="flex items-center gap-3 tabular-nums shrink-0">
          {!bottomOpen && (
            <button
              type="button"
              onClick={() => setBottomOpen(true)}
              className="hover:text-violet-500 font-medium"
            >
              Show Panel
            </button>
          )}
          <span>
            Ln {cursorLine}, Col {cursorColumn}
          </span>
          <span className="hidden sm:inline">Spaces: {settings.tabSize}</span>
          <span className="hidden sm:inline">UTF-8</span>
          <select
            aria-label="Active Language Mode"
            value={activeLang}
            onChange={(e) => setActiveFileLanguage(e.target.value as LanguageId)}
            className="bg-transparent font-medium text-violet-600 dark:text-cyan-400 focus:outline-none cursor-pointer"
          >
            {ALL_LANGUAGES.map((l) => (
              <option key={l.id} value={l.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </footer>
    </div>
  );
};
