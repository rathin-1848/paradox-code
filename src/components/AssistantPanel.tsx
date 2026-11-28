import React, {useMemo, useState} from 'react';
import {BookOpen, Copy, PlusCircle} from 'lucide-react';
import {useIdeStore} from '../stores/useIdeStore';
import {ASSISTANT_TOPICS, type AssistantTopic} from '../utils/assistantData';

export const AssistantPanel: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const updateFileContent = useIdeStore((s) => s.updateFileContent);
  const addToast = useIdeStore((s) => s.addToast);

  const [category, setCategory] = useState<'All' | AssistantTopic['category']>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ASSISTANT_TOPICS.filter((t) => {
      if (category !== 'All' && t.category !== category) return false;
      if (!q) return true;
      return `${t.title} ${t.summary} ${t.language}`.toLowerCase().includes(q);
    });
  }, [category, query]);

  const insertSnippet = (code: string) => {
    if (!activeProject?.activeTab) {
      addToast({type: 'warning', title: 'Open a file first to insert a snippet'});
      return;
    }
    const current = activeProject.files[activeProject.activeTab];
    if (!current || current.isBinary) return;
    const next = current.content ? `${current.content}\n\n${code}\n` : `${code}\n`;
    updateFileContent(current.path, next);
    addToast({type: 'success', title: `Appended snippet to ${current.name}`});
  };

  return (
    <div className="flex flex-col h-full text-xs">
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <BookOpen className="w-4 h-4 text-violet-500" aria-hidden="true" />
          <span>Offline Developer Assistant</span>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Local syntax references, troubleshooting guides, and snippets. Works 100% offline.
        </p>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search syntax, errors, algorithms..."
          aria-label="Search Developer Assistant"
          className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
        />
        <div className="flex flex-wrap gap-1">
          {(['All', 'Syntax', 'Errors', 'Algorithms', 'Tips'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2 py-1 rounded text-[11px] font-medium ${
                category === cat
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {filtered.map((topic) => (
          <div
            key={topic.id}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>{topic.category}</span>
              <span>{topic.language}</span>
            </div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{topic.title}</p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {topic.summary}
            </p>
            {topic.code && (
              <>
                <pre className="rounded bg-slate-900 text-slate-100 p-2 font-mono text-[11px] overflow-x-auto">
                  {topic.code}
                </pre>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => insertSnippet(topic.code!)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 dark:text-violet-400 hover:underline"
                  >
                    <PlusCircle className="w-3 h-3" aria-hidden="true" />
                    Insert into file
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(topic.code!);
                      addToast({type: 'info', title: 'Snippet copied'});
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    Copy
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
