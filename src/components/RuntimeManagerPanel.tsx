import React, {useEffect, useState} from 'react';
import {CheckCircle2, Cpu, Download, Trash2} from 'lucide-react';
import {AVAILABLE_PYTHON_PACKAGES, runtimeManager} from '../runtimes/runtimeManager';
import {useIdeStore} from '../stores/useIdeStore';
import type {RuntimeStatusInfo} from '../types/ide';
import {ALL_LANGUAGES} from '../utils/languageUtils';

export const RuntimeManagerPanel: React.FC = () => {
  const addToast = useIdeStore((s) => s.addToast);
  const [runtimes, setRuntimes] = useState<RuntimeStatusInfo[]>([]);
  const [downloadingPy, setDownloadingPy] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');

  const refresh = async () => {
    const catalog = await runtimeManager.getRuntimeCatalog();
    setRuntimes(catalog);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleDownloadPyodide = async (withDataScience = false) => {
    setDownloadingPy(true);
    setProgressMsg('Starting Pyodide runtime download...');
    try {
      const pkgs = withDataScience ? ['numpy', 'pandas', 'matplotlib'] : [];
      await runtimeManager.downloadPyodideRuntime(pkgs, (msg) => setProgressMsg(msg));
      await refresh();
      addToast({
        type: 'success',
        title: 'Python Pyodide runtime cached for offline use',
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Failed to download Python runtime',
        detail: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setDownloadingPy(false);
      setProgressMsg('');
    }
  };

  const handleRemovePyodide = async () => {
    await runtimeManager.removePyodideCache();
    await refresh();
    addToast({type: 'info', title: 'Removed cached Pyodide runtime files'});
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto p-3 space-y-4 text-xs">
      <div>
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <Cpu className="w-4 h-4 text-cyan-500" aria-hidden="true" />
          <span>Language Runtime Manager</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Download and cache only the runtimes you need. Cached runtimes work offline.
        </p>
      </div>

      <div className="space-y-2.5">
        {runtimes.map((rt) => (
          <div
            key={rt.id}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">{rt.name}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {rt.languages.join(' · ')} · {rt.sizeLabel}
                </p>
              </div>
              {rt.offlineReady ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Cached
                </span>
              ) : (
                <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium shrink-0">
                  On Demand
                </span>
              )}
            </div>

            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {rt.description}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
              Note: {rt.limitations}
            </p>

            {rt.id === 'pyodide' && (
              <div className="pt-1 space-y-2">
                {downloadingPy && (
                  <p className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
                    {progressMsg}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={downloadingPy}
                    onClick={() => void handleDownloadPyodide(false)}
                    className="inline-flex items-center gap-1 rounded-md bg-violet-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    <Download className="w-3 h-3" aria-hidden="true" />
                    {rt.offlineReady ? 'Verify Core' : 'Download Core'}
                  </button>
                  <button
                    type="button"
                    disabled={downloadingPy}
                    onClick={() => void handleDownloadPyodide(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                  >
                    + NumPy/Pandas/Plot
                  </button>
                  {rt.removable && (
                    <button
                      type="button"
                      onClick={() => void handleRemovePyodide()}
                      className="inline-flex items-center gap-1 rounded-md border border-red-500/40 px-2 py-1 text-[11px] text-red-600 dark:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-500">
                  Tested scientific wheels: {AVAILABLE_PYTHON_PACKAGES.map((p) => p.name).join(', ')}.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
        <p className="font-semibold text-slate-800 dark:text-slate-100 mb-2">
          All 18 Language Modes
        </p>
        <div className="space-y-1.5">
          {ALL_LANGUAGES.filter((l) => l.id !== 'plaintext').map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between py-1 border-b border-slate-100 dark:border-slate-800/70"
            >
              <span className="font-medium text-slate-700 dark:text-slate-200">{l.label}</span>
              <span
                className={`text-[11px] ${
                  l.executionSupport === 'editor-only'
                    ? 'text-slate-500'
                    : 'text-cyan-600 dark:text-cyan-400 font-medium'
                }`}
              >
                {l.executionLabel}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
