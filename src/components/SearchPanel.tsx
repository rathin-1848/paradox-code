import React, {useMemo, useState} from 'react';
import {Search} from 'lucide-react';
import {searchVfsContent} from '../filesystem/vfs';
import {useIdeStore} from '../stores/useIdeStore';

export const SearchPanel: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const requestRevealLine = useIdeStore((s) => s.requestRevealLine);
  const [query, setQuery] = useState('');

  const matches = useMemo(() => {
    if (!activeProject || !query.trim()) return [];
    return searchVfsContent(activeProject.files, query);
  }, [activeProject, query]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
          Search Across Files
        </p>
        <div className="mt-2 relative">
          <Search
            className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find in project..."
            aria-label="Search across all project files"
            className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {!query.trim() ? (
          <p className="px-2 py-4 text-xs text-slate-500">
            Enter a symbol, variable, or phrase to search every text file in this project.
          </p>
        ) : matches.length === 0 ? (
          <p className="px-2 py-4 text-xs text-slate-500">No matches found for &ldquo;{query}&rdquo;.</p>
        ) : (
          matches.map((m, idx) => (
            <button
              key={`${m.path}-${m.line}-${idx}`}
              type="button"
              onClick={() => requestRevealLine(m.path, m.line)}
              className="w-full text-left rounded-md px-2.5 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <div className="flex items-center justify-between text-[11px] font-medium text-violet-600 dark:text-violet-400">
                <span className="truncate">{m.path}</span>
                <span className="font-mono tabular-nums ml-2 shrink-0">:{m.line}</span>
              </div>
              <p className="mt-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate">
                {m.preview}
              </p>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
