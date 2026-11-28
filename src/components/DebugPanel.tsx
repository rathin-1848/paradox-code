import React from 'react';
import {Bug, Play, Square} from 'lucide-react';
import {AVAILABLE_PYTHON_PACKAGES} from '../runtimes/runtimeManager';
import {saveProjectToDb} from '../storage/indexedDb';
import {useIdeStore} from '../stores/useIdeStore';
import {detectLanguageFromPath, LANGUAGES} from '../utils/languageUtils';

export const DebugPanel: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const isRunning = useIdeStore((s) => s.isRunning);
  const runFile = useIdeStore((s) => s.runFile);
  const stopExecution = useIdeStore((s) => s.stopExecution);
  const problems = useIdeStore((s) => s.problems);
  const cppStdinBuffer = useIdeStore((s) => s.cppStdinBuffer);
  const setCppStdinBuffer = useIdeStore((s) => s.setCppStdinBuffer);
  const requestRevealLine = useIdeStore((s) => s.requestRevealLine);

  if (!activeProject) return null;

  const activePath = activeProject.activeTab ?? activeProject.settings.entryFile ?? '';
  const activeLang = activePath ? detectLanguageFromPath(activePath) : 'plaintext';
  const langMeta = LANGUAGES[activeLang];
  const selectedPackages = activeProject.settings.pythonPackages ?? [];

  const togglePackage = async (pkgId: string) => {
    const nextPkgs = selectedPackages.includes(pkgId)
      ? selectedPackages.filter((p) => p !== pkgId)
      : [...selectedPackages, pkgId];
    const updated = {
      ...activeProject,
      settings: {...activeProject.settings, pythonPackages: nextPkgs},
    };
    useIdeStore.setState({activeProject: updated});
    await saveProjectToDb(updated);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto p-3 space-y-4 text-xs">
      <div>
        <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
          <Bug className="w-4 h-4 text-violet-500" aria-hidden="true" />
          <span>Run &amp; Diagnostics</span>
        </div>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Target file: <span className="font-mono">{activePath || 'None selected'}</span>
        </p>
        <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
          Mode: {langMeta.executionLabel}
        </p>

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={!activePath || isRunning}
            onClick={() => void runFile(activePath)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-violet-600 px-3 py-1.5 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            Run File
          </button>
          {isRunning && (
            <button
              type="button"
              onClick={stopExecution}
              className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
            >
              <Square className="w-3 h-3" aria-hidden="true" />
              Stop
            </button>
          )}
        </div>
      </div>

      {/* C / C++ Stdin buffer */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <label className="block">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            C / C++ Standard Input (stdin)
          </span>
          <textarea
            rows={3}
            value={cppStdinBuffer}
            onChange={(e) => setCppStdinBuffer(e.target.value)}
            placeholder="Pre-supply lines for scanf / cin..."
            className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 p-2 font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-violet-500"
          />
        </label>
      </div>

      {/* Python On-Demand Packages */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <p className="font-semibold text-slate-700 dark:text-slate-300">
          Preload Python Packages (Pyodide)
        </p>
        <p className="mt-0.5 text-[11px] text-slate-500">
          Imports are also detected automatically. Only Pyodide-compatible packages run in-browser.
        </p>
        <div className="mt-2 space-y-1.5">
          {AVAILABLE_PYTHON_PACKAGES.map((pkg) => (
            <label key={pkg.id} className="flex items-start gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedPackages.includes(pkg.id)}
                onChange={() => void togglePackage(pkg.id)}
                className="mt-0.5 accent-violet-600"
              />
              <div>
                <span className="font-medium text-slate-800 dark:text-slate-200">{pkg.name}</span>
                <p className="text-[11px] text-slate-500">{pkg.description}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Active Diagnostic Problems */}
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
        <p className="font-semibold text-slate-700 dark:text-slate-300">
          Detected Diagnostics ({problems.length})
        </p>
        {problems.length === 0 ? (
          <p className="mt-1 text-[11px] text-slate-500">No syntax or static issues detected.</p>
        ) : (
          <div className="mt-2 space-y-1.5">
            {problems.slice(0, 12).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => requestRevealLine(p.filePath, p.line)}
                className="w-full text-left rounded-md border border-slate-200 dark:border-slate-800 p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <div className="flex justify-between text-[11px]">
                  <span
                    className={
                      p.severity === 'error' ? 'text-red-500 font-semibold' : 'text-amber-500 font-semibold'
                    }
                  >
                    {p.severity.toUpperCase()}
                  </span>
                  <span className="font-mono text-slate-400">
                    {p.filePath}:{p.line}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-700 dark:text-slate-300">{p.message}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
