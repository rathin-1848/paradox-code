import React, {useState} from 'react';
import {Terminal, X} from 'lucide-react';
import {useIdeStore} from '../stores/useIdeStore';

export const InputPromptModal: React.FC = () => {
  const inputPrompt = useIdeStore((s) => s.inputPrompt);
  const submitInputPrompt = useIdeStore((s) => s.submitInputPrompt);
  const cancelInputPrompt = useIdeStore((s) => s.cancelInputPrompt);
  const [value, setValue] = useState('');

  if (!inputPrompt) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitted = value;
    setValue('');
    submitInputPrompt(submitted);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-violet-500" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              Program Input Requested
            </h3>
          </div>
          <button
            type="button"
            aria-label="Cancel execution"
            onClick={cancelInputPrompt}
            className="p-1 text-slate-400 hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-xs font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-lg">
          {inputPrompt.prompt || 'stdin:'}
        </p>

        <label htmlFor="stdin-prompt-input" className="sr-only">
          Standard input value
        </label>
        <input
          id="stdin-prompt-input"
          type="text"
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type input and press Enter..."
          className="mt-3 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={cancelInputPrompt}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Stop Program
          </button>
          <button
            type="submit"
            className="rounded-lg bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Send Input
          </button>
        </div>
      </form>
    </div>
  );
};
