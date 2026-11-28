import React, {useEffect, useMemo, useState} from 'react';
import {Command, Search} from 'lucide-react';
import {exportProjectAsPcode, exportProjectAsZip} from '../exporters/projectExporter';
import {useIdeStore} from '../stores/useIdeStore';
import {THEME_LIST} from '../themes/themes';
import {ALL_LANGUAGES} from '../utils/languageUtils';

interface PaletteAction {
  id: string;
  label: string;
  category: string;
  shortcut?: string;
  run: () => void;
}

export const CommandPalette: React.FC = () => {
  const open = useIdeStore((s) => s.commandPaletteOpen);
  const setModalState = useIdeStore((s) => s.setModalState);
  const activeProject = useIdeStore((s) => s.activeProject);
  const createFile = useIdeStore((s) => s.createFile);
  const createFolder = useIdeStore((s) => s.createFolder);
  const runFile = useIdeStore((s) => s.runFile);
  const stopExecution = useIdeStore((s) => s.stopExecution);
  const saveAllFiles = useIdeStore((s) => s.saveAllFiles);
  const formatActiveDocument = useIdeStore((s) => s.formatActiveDocument);
  const updateSettings = useIdeStore((s) => s.updateSettings);
  const setBottomOpen = useIdeStore((s) => s.setBottomOpen);
  const setBottomTab = useIdeStore((s) => s.setBottomTab);
  const bottomOpen = useIdeStore((s) => s.bottomOpen);
  const setRightPane = useIdeStore((s) => s.setRightPane);
  const rightPane = useIdeStore((s) => s.rightPane);
  const setActiveFileLanguage = useIdeStore((s) => s.setActiveFileLanguage);
  const settings = useIdeStore((s) => s.settings);

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [subMode, setSubMode] = useState<'commands' | 'theme' | 'language'>('commands');

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setSubMode('commands');
    }
  }, [open]);

  const actions = useMemo<PaletteAction[]>(() => {
    if (subMode === 'theme') {
      return THEME_LIST.map((t) => ({
        id: `theme-${t.id}`,
        category: 'Theme',
        label: `Theme: ${t.name}`,
        run: () => {
          void updateSettings({theme: t.id});
          setModalState('commandPaletteOpen', false);
        },
      }));
    }
    if (subMode === 'language') {
      return ALL_LANGUAGES.map((l) => ({
        id: `lang-${l.id}`,
        category: 'Language Mode',
        label: `${l.label} (${l.executionLabel})`,
        run: () => {
          setActiveFileLanguage(l.id);
          setModalState('commandPaletteOpen', false);
        },
      }));
    }

    const base: PaletteAction[] = [
      {
        id: 'new-file',
        category: 'File',
        label: 'New File',
        run: () => {
          const name = `untitled_${Date.now().toString().slice(-4)}.txt`;
          createFile(name, '');
          setModalState('commandPaletteOpen', false);
        },
      },
      {
        id: 'new-folder',
        category: 'File',
        label: 'New Folder',
        run: () => {
          createFolder(`folder_${Date.now().toString().slice(-4)}`);
          setModalState('commandPaletteOpen', false);
        },
      },
      {
        id: 'run-code',
        category: 'Run',
        label: 'Run Active File',
        shortcut: 'Ctrl+Enter',
        run: () => {
          setModalState('commandPaletteOpen', false);
          void runFile();
        },
      },
      {
        id: 'stop-exec',
        category: 'Run',
        label: 'Stop Execution',
        run: () => {
          stopExecution();
          setModalState('commandPaletteOpen', false);
        },
      },
      {
        id: 'save-all',
        category: 'File',
        label: 'Save All Files',
        shortcut: 'Ctrl+Shift+S',
        run: () => {
          void saveAllFiles();
          setModalState('commandPaletteOpen', false);
        },
      },
      {
        id: 'format-doc',
        category: 'Editor',
        label: 'Format Document',
        shortcut: 'Shift+Alt+F',
        run: () => {
          setModalState('commandPaletteOpen', false);
          void formatActiveDocument();
        },
      },
      {
        id: 'toggle-terminal',
        category: 'View',
        label: 'Toggle Terminal',
        run: () => {
          if (bottomOpen) setBottomOpen(false);
          else setBottomTab('terminal');
          setModalState('commandPaletteOpen', false);
        },
      },
      {
        id: 'toggle-preview',
        category: 'View',
        label: rightPane === 'preview' ? 'Close Live Preview' : 'Open Live Preview',
        run: () => {
          setRightPane(rightPane === 'preview' ? 'none' : 'preview');
          setModalState('commandPaletteOpen', false);
        },
      },
      {
        id: 'open-sql',
        category: 'View',
        label: rightPane === 'sql' ? 'Close SQLite Workspace' : 'Open SQLite Workspace',
        run: () => {
          setRightPane(rightPane === 'sql' ? 'none' : 'sql');
          setModalState('commandPaletteOpen', false);
        },
      },
      {
        id: 'change-theme',
        category: 'Preferences',
        label: 'Change Color Theme...',
        run: () => {
          setSubMode('theme');
          setQuery('');
          setSelectedIdx(0);
        },
      },
      {
        id: 'change-lang',
        category: 'Editor',
        label: 'Change Language Mode...',
        run: () => {
          setSubMode('language');
          setQuery('');
          setSelectedIdx(0);
        },
      },
      {
        id: 'open-settings',
        category: 'Preferences',
        label: 'Open Settings',
        run: () => {
          setModalState('commandPaletteOpen', false);
          setModalState('settingsOpen', true);
        },
      },
      {
        id: 'goto-line',
        category: 'Go',
        label: 'Go to Line...',
        shortcut: 'Ctrl+G',
        run: () => {
          setModalState('commandPaletteOpen', false);
          setModalState('gotoLineOpen', true);
        },
      },
    ];

    if (activeProject) {
      base.push(
        {
          id: 'export-zip',
          category: 'Export',
          label: 'Export Project as ZIP',
          run: () => {
            setModalState('commandPaletteOpen', false);
            void exportProjectAsZip(activeProject);
          },
        },
        {
          id: 'export-pcode',
          category: 'Export',
          label: 'Export Native Paradox Project (.pcode)',
          run: () => {
            setModalState('commandPaletteOpen', false);
            void exportProjectAsPcode(activeProject, settings);
          },
        }
      );
    }

    return base;
  }, [
    subMode,
    activeProject,
    bottomOpen,
    rightPane,
    settings,
    createFile,
    createFolder,
    runFile,
    stopExecution,
    saveAllFiles,
    formatActiveDocument,
    updateSettings,
    setBottomOpen,
    setBottomTab,
    setRightPane,
    setActiveFileLanguage,
    setModalState,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((a) => {
      const hay = `${a.category} ${a.label}`.toLowerCase();
      // Fuzzy subsequence or substring match
      if (hay.includes(q)) return true;
      let qi = 0;
      for (let i = 0; i < hay.length && qi < q.length; i++) {
        if (hay[i] === q[qi]) qi++;
      }
      return qi === q.length;
    });
  }, [actions, query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[selectedIdx]) {
      e.preventDefault();
      filtered[selectedIdx].run();
    } else if (e.key === 'Escape') {
      setModalState('commandPaletteOpen', false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-20 px-4"
      onClick={() => setModalState('commandPaletteOpen', false)}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Command className="w-4 h-4 text-violet-500 shrink-0" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              subMode === 'theme'
                ? 'Select a color theme...'
                : subMode === 'language'
                  ? 'Select language mode...'
                  : 'Type a command or search...'
            }
            aria-label="Command Palette Search"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
        </div>

        <div className="max-h-80 overflow-y-auto py-1.5">
          {filtered.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-slate-500">No matching commands.</p>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={item.run}
                className={`w-full flex items-center justify-between px-4 py-2 text-left text-xs transition-colors ${
                  idx === selectedIdx
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>
                  <span
                    className={`mr-2 ${
                      idx === selectedIdx ? 'text-violet-200' : 'text-slate-400'
                    }`}
                  >
                    {item.category}:
                  </span>
                  <span className="font-medium">{item.label}</span>
                </span>
                {item.shortcut && (
                  <kbd
                    className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
                      idx === selectedIdx
                        ? 'bg-violet-700 text-violet-100'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.shortcut}
                  </kbd>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
