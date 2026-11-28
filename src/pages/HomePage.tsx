import React, {useMemo, useRef, useState} from 'react';
import {
  Copy,
  FileArchive,
  FolderOpen,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
} from 'lucide-react';
import {BrandLogo} from '../components/BrandLogo';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {exportProjectAsPcode} from '../exporters/projectExporter';
import {importArchiveToProject} from '../importers/zipImporter';
import {openLocalFolderAsProject} from '../storage/fileSystemAccess';
import {useIdeStore} from '../stores/useIdeStore';
import {PROJECT_TEMPLATES} from '../templates/projectTemplates';
import type {LanguageId, ProjectRecord} from '../types/ide';
import {ALL_LANGUAGES, LANGUAGES} from '../utils/languageUtils';

interface HomePageProps {
  onOpenIde: (projectId: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({onOpenIde}) => {
  const projects = useIdeStore((s) => s.projects);
  const settings = useIdeStore((s) => s.settings);
  const updateSettings = useIdeStore((s) => s.updateSettings);
  const createBlankProject = useIdeStore((s) => s.createBlankProject);
  const createProjectFromTemplate = useIdeStore((s) => s.createProjectFromTemplate);
  const openProjectById = useIdeStore((s) => s.openProjectById);
  const importLoadedProject = useIdeStore((s) => s.importLoadedProject);
  const renameProject = useIdeStore((s) => s.renameProject);
  const duplicateProject = useIdeStore((s) => s.duplicateProject);
  const deleteProject = useIdeStore((s) => s.deleteProject);
  const setModalState = useIdeStore((s) => s.setModalState);
  const addToast = useIdeStore((s) => s.addToast);

  const [projectSearch, setProjectSearch] = useState('');
  const [templateCategory, setTemplateCategory] = useState<string>('All');
  const [showNewModal, setShowNewModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectLang, setNewProjectLang] = useState<LanguageId>(settings.defaultLanguage);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const zipInputRef = useRef<HTMLInputElement>(null);
  const isDark = settings.theme !== 'paradox-light';

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.primaryLanguage.toLowerCase().includes(q)
    );
  }, [projects, projectSearch]);

  const templateCategories = [
    'All',
    'Python',
    'C & C++',
    'Web Development',
    'SQL & Data',
    'Documentation',
  ];

  const filteredTemplates = useMemo(
    () =>
      PROJECT_TEMPLATES.filter(
        (t) => templateCategory === 'All' || t.category === templateCategory
      ),
    [templateCategory]
  );

  const handleOpenProject = async (proj: ProjectRecord) => {
    await openProjectById(proj.id);
    onOpenIde(proj.id);
  };

  const handleCreateBlank = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createBlankProject(
      newProjectName.trim() || 'Untitled Project',
      newProjectLang
    );
    setShowNewModal(false);
    setNewProjectName('');
    onOpenIde(created.id);
  };

  const handleOpenLocalFolder = async () => {
    try {
      const proj = await openLocalFolderAsProject();
      await importLoadedProject(proj);
      onOpenIde(proj.id);
    } catch (err) {
      addToast({
        type: 'warning',
        title: 'Local Folder Access',
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleImportArchive = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const {project, editorPreferences} = await importArchiveToProject(file);
      await importLoadedProject(project, editorPreferences);
      addToast({type: 'success', title: `Imported "${project.name}"`});
      onOpenIde(project.id);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Archive Import Failed',
        detail: err instanceof Error ? err.message : String(err),
      });
    } finally {
      e.target.value = '';
    }
  };

  const formatTime = (ts: number) =>
    new Date(ts).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0F172A] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: Brand wordmark — 4 nav links — 1 primary CTA */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a href="#/" className="whitespace-nowrap shrink-0">
            <BrandLogo size={28} />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#recent-projects"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('recent-projects')?.scrollIntoView({behavior: 'smooth'});
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Projects
            </a>
            <a
              href="#template-gallery"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('template-gallery')?.scrollIntoView({behavior: 'smooth'});
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Templates
            </a>
            <a
              href="#languages"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById('languages')?.scrollIntoView({behavior: 'smooth'});
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <button
              type="button"
              onClick={() => setModalState('aboutOpen', true)}
              className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Paradox Orbit
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              New Project
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 space-y-12">
        {/* Hero & Primary Workspace Actions */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-xl space-y-3">
            <p className="text-xs font-medium text-violet-600 dark:text-cyan-400">
              Paradox Orbit · Local-First Browser IDE
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
              Write. Build. Innovate.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Create, edit, and execute Python, C, C++, JavaScript, TypeScript, SQL, and web
              projects directly inside your browser. Every file stays on your device in IndexedDB.
            </p>
          </div>

          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (projects[0]) void handleOpenProject(projects[0]);
                else setShowNewModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-violet-500" aria-hidden="true" />
              Open Recent
            </button>
            <button
              type="button"
              onClick={() => void handleOpenLocalFolder()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-cyan-500" aria-hidden="true" />
              Open Local Folder
            </button>
            <button
              type="button"
              onClick={() => zipInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FileArchive className="w-3.5 h-3.5 text-indigo-500" aria-hidden="true" />
              Import ZIP / .pcode
            </button>
            <input
              ref={zipInputRef}
              type="file"
              accept=".zip,.pcode"
              onChange={(e) => void handleImportArchive(e)}
              className="hidden"
            />
            <PWAInstallButton />
            <button
              type="button"
              aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
              onClick={() =>
                void updateSettings({theme: isDark ? 'paradox-light' : 'paradox-dark'})
              }
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              aria-label="Open IDE Settings"
              title="Settings"
              onClick={() => setModalState('settingsOpen', true)}
              className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Settings className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Recent Projects (from IndexedDB) */}
        <section id="recent-projects" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Recent Projects</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Stored locally in your browser&apos;s IndexedDB database.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 absolute left-3 top-2.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search projects..."
                aria-label="Search recent projects"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {projects.length === 0
                ? 'No projects stored yet. Create a new project or launch a template below.'
                : 'No projects match your search query.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProjects.map((proj) => {
                const fileCount = Object.values(proj.files).filter(
                  (f) => f.type === 'file'
                ).length;
                const langMeta = LANGUAGES[proj.primaryLanguage] ?? LANGUAGES.plaintext;
                const isRenaming = renamingId === proj.id;

                return (
                  <div
                    key={proj.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-4 hover:border-violet-500/50 transition-colors"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{langMeta.label}</span>
                        <span className="tabular-nums">
                          {fileCount} file{fileCount === 1 ? '' : 's'} · {formatTime(proj.updatedAt)}
                        </span>
                      </div>

                      {isRenaming ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            void renameProject(proj.id, renameValue);
                            setRenamingId(null);
                          }}
                          className="mt-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => setRenamingId(null)}
                            className="w-full rounded border border-violet-500 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-sm font-semibold focus:outline-none"
                          />
                        </form>
                      ) : (
                        <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                          {proj.name}
                        </h3>
                      )}

                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {proj.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => void handleOpenProject(proj)}
                        className="rounded-lg bg-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-700 transition-colors"
                      >
                        Open IDE
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          title={`Rename ${proj.name}`}
                          aria-label={`Rename ${proj.name}`}
                          onClick={() => {
                            setRenamingId(proj.id);
                            setRenameValue(proj.name);
                          }}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          title={`Duplicate ${proj.name}`}
                          aria-label={`Duplicate ${proj.name}`}
                          onClick={() => void duplicateProject(proj.id)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          title={`Export ${proj.name} (.pcode)`}
                          aria-label={`Export ${proj.name}`}
                          onClick={() => void exportProjectAsPcode(proj, settings)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <FileArchive className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          title={`Delete ${proj.name}`}
                          aria-label={`Delete ${proj.name}`}
                          onClick={() => void deleteProject(proj.id)}
                          className="p-1.5 rounded-md text-slate-500 hover:text-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Project Template Gallery (21 Starter Templates) */}
        <section id="template-gallery" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Project Template Gallery ({PROJECT_TEMPLATES.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Launch multi-file starter projects configured for in-browser execution or preview.
              </p>
            </div>
            <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900">
              {templateCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTemplateCategory(cat)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    templateCategory === cat
                      ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map((tpl) => {
              const langMeta = LANGUAGES[tpl.primaryLanguage];
              return (
                <div
                  key={tpl.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{tpl.category}</span>
                      <span className="text-cyan-600 dark:text-cyan-400 font-medium">
                        {langMeta.executionLabel}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {tpl.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {tpl.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <span className="font-mono text-[11px] text-slate-500">
                      {tpl.entryFile} · {tpl.files.length} file(s)
                    </span>
                    <button
                      type="button"
                      aria-label={`Use template ${tpl.name}`}
                      onClick={async () => {
                        const created = await createProjectFromTemplate(tpl);
                        onOpenIde(created.id);
                      }}
                      className="rounded-md bg-violet-600/15 text-violet-700 dark:text-violet-300 px-3 py-1 font-semibold hover:bg-violet-600/25 transition-colors"
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Supported Languages Matrix */}
        <section id="languages" className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Supported Languages &amp; Execution Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paradox Code clearly separates languages with real browser execution from languages
              supported for syntax highlighting and editing.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ALL_LANGUAGES.filter((l) => l.id !== 'plaintext').map((lang) => (
              <div
                key={lang.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold">{lang.label}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    {lang.extensions.join(', ')}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium text-right ${
                    lang.executionSupport === 'editor-only'
                      ? 'text-slate-500 dark:text-slate-400'
                      : 'text-cyan-600 dark:text-cyan-400'
                  }`}
                >
                  {lang.executionLabel}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span>© 2026 Paradox Orbit. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setModalState('settingsOpen', true)}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() => setModalState('aboutOpen', true)}
              className="hover:text-slate-900 dark:hover:text-white"
            >
              About Paradox Orbit
            </button>
          </div>
        </div>
      </footer>

      {/* Create New Project Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleCreateBlank}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <h2 className="font-display text-base font-semibold">Create New Project</h2>
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Project Name
              </span>
              <input
                type="text"
                autoFocus
                required
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="e.g. orbit-solver"
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Primary Language
              </span>
              <select
                value={newProjectLang}
                onChange={(e) => setNewProjectLang(e.target.value as LanguageId)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                {ALL_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label} — {l.executionLabel}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                Create &amp; Open IDE
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
