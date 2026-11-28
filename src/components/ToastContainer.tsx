import React from 'react';
import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';
import {useIdeStore} from '../stores/useIdeStore';

export const ToastContainer: React.FC = () => {
  const toasts = useIdeStore((s) => s.toasts);
  const dismissToast = useIdeStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-10 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon =
          t.type === 'success' ? CheckCircle2 : t.type === 'error' || t.type === 'warning' ? AlertCircle : Info;
        const borderStyle =
          t.type === 'error'
            ? 'border-red-500/50'
            : t.type === 'warning'
              ? 'border-amber-500/50'
              : t.type === 'success'
                ? 'border-emerald-500/50'
                : 'border-slate-300 dark:border-slate-700';

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border ${borderStyle} bg-white dark:bg-slate-900 px-3.5 py-2.5 shadow-lg text-slate-900 dark:text-slate-100`}
          >
            <Icon
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                t.type === 'error'
                  ? 'text-red-500'
                  : t.type === 'warning'
                    ? 'text-amber-500'
                    : t.type === 'success'
                      ? 'text-emerald-500'
                      : 'text-violet-500'
              }`}
              aria-hidden="true"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold leading-snug">{t.title}</p>
              {t.detail && (
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 break-words">
                  {t.detail}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(t.id)}
              className="p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
