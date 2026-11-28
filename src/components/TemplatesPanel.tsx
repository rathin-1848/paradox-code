import React, {useState} from 'react';
import {LayoutTemplate} from 'lucide-react';
import {useIdeStore} from '../stores/useIdeStore';
import {PROJECT_TEMPLATES} from '../templates/projectTemplates';

export const TemplatesPanel: React.FC = () => {
  const createProjectFromTemplate = useIdeStore((s) => s.createProjectFromTemplate);
  const addToast = useIdeStore((s) => s.addToast);
  const [category, setCategory] = useState<string>('All');

  const categories = ['All', 'Python', 'C & C++', 'Web Development', 'SQL & Data', 'Documentation'];
  const filtered = PROJECT_TEMPLATES.filter(
    (t) => category === 'All' || t.category === category
  );

  return (
    <div className="flex flex-col h-full text-xs">
      <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <LayoutTemplate className="w-4 h-4 text-violet-500" aria-hidden="true" />
          <span>Project Templates ({PROJECT_TEMPLATES.length})</span>
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter template category"
          className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filtered.map((tpl) => (
          <div
            key={tpl.id}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 space-y-1.5"
          >
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>{tpl.category}</span>
              <span className="font-mono">{tpl.files.length} file(s)</span>
            </div>
            <p className="font-semibold text-slate-900 dark:text-slate-100">{tpl.name}</p>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">{tpl.description}</p>
            <button
              type="button"
              aria-label={`Launch template ${tpl.name}`}
              onClick={async () => {
                const created = await createProjectFromTemplate(tpl);
                window.location.hash = `#/ide/${encodeURIComponent(created.id)}`;
                addToast({type: 'success', title: `Opened template "${tpl.name}"`});
              }}
              className="mt-1 w-full rounded-md bg-violet-600/15 text-violet-700 dark:text-violet-300 py-1 font-semibold hover:bg-violet-600/25 transition-colors"
            >
              Launch Template
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
