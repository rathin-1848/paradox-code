import React from 'react';
import {ShieldCheck, X} from 'lucide-react';
import {useIdeStore} from '../stores/useIdeStore';
import {BrandLogo} from './BrandLogo';

export const AboutModal: React.FC = () => {
  const open = useIdeStore((s) => s.aboutOpen);
  const setModalState = useIdeStore((s) => s.setModalState);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <BrandLogo size={30} />
          <button
            type="button"
            aria-label="Close About dialog"
            onClick={() => setModalState('aboutOpen', false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <div>
            <p className="font-display font-semibold text-slate-900 dark:text-white">
              Write. Build. Innovate.
            </p>
            <p className="mt-1">
              Paradox Code is a local-first, privacy-focused browser IDE built under{' '}
              <strong className="text-slate-900 dark:text-white">Paradox Orbit</strong>. All
              projects, files, and execution history remain inside your browser&apos;s IndexedDB
              storage with zero mandatory accounts or backend servers.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
            <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white text-xs">
              <ShieldCheck className="w-4 h-4 text-cyan-500" aria-hidden="true" />
              <span>Browser Sandbox &amp; Execution Transparency</span>
            </div>
            <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
              <li>
                <strong>Python:</strong> Executed locally in a Web Worker via Pyodide WebAssembly.
              </li>
              <li>
                <strong>JavaScript &amp; TypeScript:</strong> Transpiled locally and run in an
                isolated Web Worker (separate from IDE state).
              </li>
              <li>
                <strong>C &amp; C++:</strong> Executed locally via the JSCPP Web Worker subset
                interpreter (core stdio/iostream, loops, arrays, pointers, structs).
              </li>
              <li>
                <strong>SQL:</strong> Local SQLite WebAssembly engine via sql.js.
              </li>
              <li>
                <strong>HTML/CSS/JS Preview:</strong> Isolated inside a sandboxed iframe without
                same-origin access to IDE storage.
              </li>
              <li>
                <strong>Sandbox Boundaries:</strong> Browser sandboxes isolate user code from the
                host OS, though browser-level memory limits apply and clearing browser site data
                will remove locally stored IndexedDB projects.
              </li>
            </ul>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            <p className="font-medium text-slate-700 dark:text-slate-300">
              Paradox Orbit Ecosystem Architecture
            </p>
            <p className="mt-1">
              Designed for future interoperability with Paradox Hub, Paradox Account, Paradox
              Drive, Paradox Slides, Paradox Excel, and Paradox Learn while remaining 100%
              functional offline without an account.
            </p>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>© 2026 Paradox Orbit. All rights reserved.</span>
          <button
            type="button"
            onClick={() => setModalState('aboutOpen', false)}
            className="rounded-lg bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
