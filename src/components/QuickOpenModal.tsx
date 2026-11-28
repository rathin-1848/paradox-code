import React, {useEffect, useMemo, useState} from 'react';
import {FileSearch, Hash} from 'lucide-react';
import {useIdeStore} from '../stores/useIdeStore';
import {FileIcon} from './FileIcon';

export const QuickOpenModal: React.FC = () => {
  const quickOpenOpen = useIdeStore((s) => s.quickOpenOpen);
  const gotoLineOpen = useIdeStore((s) => s.gotoLineOpen);
  const setModalState = useIdeStore((s) => s.setModalState);
  const activeProject = useIdeStore((s) => s.activeProject);
  const openFileTab = useIdeStore((s) => s.openFileTab);
  const requestRevealLine = useIdeStore((s) => s.requestRevealLine);

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (quickOpenOpen || gotoLineOpen) {
      setQuery(gotoLineOpen ? ':' : '');
      setSelectedIdx(0);
    }
  }, [quickOpenOpen, gotoLineOpen]);

  const files = useMemo(() => {
    if (!activeProject) return [];
    return Object.values(activeProject.files)
      .filter((f) => f.type === 'file')
      .sort((a, b) => a.path.localeCompare(b.path));
  }, [activeProject]);

  const isLineMode = gotoLineOpen || query.startsWith(':');

  const filteredFiles = useMemo(() => {
    if (isLineMode) return [];
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => f.path.toLowerCase().includes(q));
  }, [files, query, isLineMode]);

  if (!quickOpenOpen && !gotoLineOpen) return null;

  const closeAll = () => {
    setModalState('quickOpenOpen', false);
    setModalState('gotoLineOpen', false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeAll();
      return;
    }
    if (isLineMode && e.key === 'Enter') {
      e.preventDefault();
      const lineNum = parseInt(query.replace(':', '').trim(), 10);
      if (lineNum > 0 && activeProject?.activeTab) {
        requestRevealLine(activeProject.activeTab, lineNum);
      }
      closeAll();
      return;
    }
    if (!isLineMode) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(filteredFiles.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filteredFiles[selectedIdx]) {
        e.preventDefault();
        openFileTab(filteredFiles[selectedIdx].path);
        closeAll();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-20 px-4"
      onClick={closeAll}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          {isLineMode ? (
            <Hash className="w-4 h-4 text-cyan-500 shrink-0" aria-hidden="true" />
          ) : (
            <FileSearch className="w-4 h-4 text-violet-500 shrink-0" aria-hidden="true" />
          )}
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
              isLineMode
                ? 'Type line number (e.g. :42) and press Enter...'
                : 'Search files by name (or type :line to jump)...'
            }
            aria-label="Quick Open or Go to Line"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
          />
        </div>

        {!isLineMode && (
          <div className="max-h-72 overflow-y-auto py-1.5">
            {filteredFiles.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-slate-500">No matching files.</p>
            ) : (
              filteredFiles.map((f, idx) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => {
                    openFileTab(f.path);
                    closeAll();
                  }}
                  className={`w-full flex items-center gap-2.5 px-4 py-2 text-left text-xs ${
                    idx === selectedIdx
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <FileIcon path={f.path} />
                  <span className="font-medium truncate">{f.name}</span>
                  <span
                    className={`ml-auto text-[11px] truncate ${
                      idx === selectedIdx ? 'text-violet-200' : 'text-slate-400'
                    }`}
                  >
                    {f.path}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
