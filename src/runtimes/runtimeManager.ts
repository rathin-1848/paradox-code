import type {RuntimeStatusInfo} from '../types/ide';
import {transpileTypeScript} from '../utils/tsCompiler';

export const AVAILABLE_PYTHON_PACKAGES = [
  {id: 'numpy', name: 'NumPy', description: 'N-dimensional arrays & numerical computing'},
  {id: 'pandas', name: 'Pandas', description: 'DataFrames and tabular data analysis'},
  {id: 'matplotlib', name: 'Matplotlib', description: '2D charts exported as PNG images'},
  {id: 'sympy', name: 'SymPy', description: 'Symbolic mathematics & algebra'},
  {id: 'scikit-learn', name: 'scikit-learn', description: 'Classical machine learning algorithms'},
];

export interface ExecutionCallbacks {
  onOutput: (stream: 'stdout' | 'stderr' | 'info' | 'system', text: string) => void;
  onChart?: (imageDataUrl: string) => void;
  onInputRequest?: (prompt: string) => Promise<string>;
  onStatus?: (message: string) => void;
  onErrorMarker?: (line: number | undefined, message: string) => void;
  onFilesUpdated?: (files: Record<string, string>) => void;
}

class LocalRuntimeManager {
  private activeWorker: Worker | null = null;
  private pyodideWorker: Worker | null = null;
  private activeType: 'python' | 'js' | 'cpp' | null = null;
  private activeReject: ((err: Error) => void) | null = null;
  private pyodideCached = false;

  async checkPyodideCacheStatus(): Promise<boolean> {
    if (typeof caches === 'undefined') return false;
    try {
      const cache = await caches.open('paradox-pyodide-runtime');
      const keys = await cache.keys();
      this.pyodideCached = keys.length > 0;
      return this.pyodideCached;
    } catch {
      return false;
    }
  }

  async getRuntimeCatalog(): Promise<RuntimeStatusInfo[]> {
    const pyCached = await this.checkPyodideCacheStatus();
    return [
      {
        id: 'js-ts',
        name: 'JavaScript & TypeScript Worker',
        languages: ['JavaScript', 'TypeScript'],
        status: 'ready',
        sizeLabel: 'Bundled locally (~0 KB extra)',
        progress: 100,
        offlineReady: true,
        removable: false,
        description:
          'Isolated Web Worker execution for JS and locally-transpiled TypeScript with async support and instant loop cancellation.',
        limitations: 'Runs inside a Web Worker without DOM access; use Live Preview for DOM scripts.',
      },
      {
        id: 'web-preview',
        name: 'Sandboxed Web Preview Engine',
        languages: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'Markdown', 'SVG'],
        status: 'ready',
        sizeLabel: 'Bundled locally',
        progress: 100,
        offlineReady: true,
        removable: false,
        description:
          'Renders multi-file websites inside a sandboxed iframe with relative VFS asset resolution and console capture.',
        limitations: 'Sandboxed without allow-same-origin; preview code cannot access IDE storage.',
      },
      {
        id: 'sql-wasm',
        name: 'SQLite WebAssembly (sql.js)',
        languages: ['SQL'],
        status: 'ready',
        sizeLabel: 'Bundled locally (~1.1 MB WASM)',
        progress: 100,
        offlineReady: true,
        removable: false,
        description:
          'Full local SQLite relational database engine compiled to WebAssembly with CSV and .sqlite export.',
        limitations: 'In-memory database unless saved/exported locally.',
      },
      {
        id: 'cpp-jscpp',
        name: 'C / C++ Local Engine (JSCPP)',
        languages: ['C', 'C++'],
        status: 'ready',
        sizeLabel: 'Bundled locally (~320 KB)',
        progress: 100,
        offlineReady: true,
        removable: false,
        description:
          'Local C & C++ interpreter running in a Web Worker supporting stdio, iostream, loops, arrays, pointers, and structs.',
        limitations:
          'Interpreter subset: supports standard core headers (<stdio.h>, <iostream>, <cmath>, <cstring>), not full GCC/Clang or POSIX syscalls.',
      },
      {
        id: 'pyodide',
        name: 'Python WebAssembly (Pyodide v0.27.4)',
        languages: ['Python'],
        status: pyCached ? 'ready' : 'not-downloaded',
        sizeLabel: '~14 MB base + optional packages',
        progress: pyCached ? 100 : 0,
        offlineReady: pyCached,
        removable: pyCached,
        description:
          'CPython compiled to WebAssembly running inside a dedicated Web Worker with NumPy, Pandas, Matplotlib, SymPy, and scikit-learn.',
        limitations:
          'Only pure-Python wheels and Pyodide-compiled WASM packages are supported; packages requiring native C sockets or desktop OS APIs cannot run in the browser.',
      },
    ];
  }

  async downloadPyodideRuntime(packages: string[], onProgress?: (msg: string) => void): Promise<void> {
    if (!this.pyodideWorker) {
      this.pyodideWorker = new Worker(new URL('../workers/pyodide.worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    return new Promise((resolve, reject) => {
      const worker = this.pyodideWorker!;
      const handler = (ev: MessageEvent) => {
        const data = ev.data;
        if (data.type === 'status') {
          onProgress?.(data.message);
        } else if (data.type === 'preload_done') {
          worker.removeEventListener('message', handler);
          this.pyodideCached = true;
          resolve();
        } else if (data.type === 'error') {
          worker.removeEventListener('message', handler);
          reject(new Error(data.message));
        }
      };
      worker.addEventListener('message', handler);
      worker.postMessage({type: 'preload', packages});
    });
  }

  async removePyodideCache(): Promise<void> {
    if (this.pyodideWorker) {
      this.pyodideWorker.terminate();
      this.pyodideWorker = null;
    }
    if (typeof caches !== 'undefined') {
      await caches.delete('paradox-pyodide-runtime');
    }
    this.pyodideCached = false;
  }

  stopExecution(): boolean {
    if (!this.activeWorker) return false;
    const worker = this.activeWorker;
    const type = this.activeType;
    this.activeWorker = null;
    this.activeType = null;
    worker.terminate();
    if (type === 'python') {
      this.pyodideWorker = null;
    }
    if (this.activeReject) {
      const rej = this.activeReject;
      this.activeReject = null;
      rej(new Error('Execution stopped by user.'));
    }
    return true;
  }

  async runJavaScriptOrTypeScript(
    code: string,
    filename: string,
    isTypeScript: boolean,
    callbacks: ExecutionCallbacks
  ): Promise<{durationMs: number; status: 'success' | 'error'}> {
    this.stopExecution();
    const executableCode = isTypeScript ? transpileTypeScript(code, filename) : code;
    const worker = new Worker(new URL('../workers/js.worker.ts', import.meta.url), {type: 'module'});
    this.activeWorker = worker;
    this.activeType = 'js';

    return new Promise((resolve, reject) => {
      this.activeReject = reject;
      worker.onmessage = (ev: MessageEvent) => {
        const d = ev.data;
        if (d.type === 'output') {
          callbacks.onOutput(d.stream, d.text);
        } else if (d.type === 'done') {
          this.activeWorker = null;
          this.activeType = null;
          this.activeReject = null;
          worker.terminate();
          resolve({durationMs: d.durationMs, status: 'success'});
        } else if (d.type === 'error') {
          callbacks.onOutput('stderr', d.stack || d.message);
          callbacks.onErrorMarker?.(d.line, d.message);
          this.activeWorker = null;
          this.activeType = null;
          this.activeReject = null;
          worker.terminate();
          resolve({durationMs: d.durationMs, status: 'error'});
        }
      };
      worker.onerror = (err) => {
        callbacks.onOutput('stderr', err.message || 'Worker error');
        this.activeWorker = null;
        this.activeType = null;
        this.activeReject = null;
        worker.terminate();
        resolve({durationMs: 0, status: 'error'});
      };
      worker.postMessage({code: executableCode, filename});
    });
  }

  async runCpp(
    code: string,
    stdin: string,
    callbacks: ExecutionCallbacks
  ): Promise<{durationMs: number; status: 'success' | 'error'}> {
    this.stopExecution();
    const worker = new Worker(new URL('../workers/cpp.worker.ts', import.meta.url), {type: 'module'});
    this.activeWorker = worker;
    this.activeType = 'cpp';

    return new Promise((resolve, reject) => {
      this.activeReject = reject;
      worker.onmessage = (ev: MessageEvent) => {
        const d = ev.data;
        if (d.type === 'output') {
          callbacks.onOutput(d.stream, d.text);
        } else if (d.type === 'done') {
          this.activeWorker = null;
          this.activeType = null;
          this.activeReject = null;
          worker.terminate();
          callbacks.onOutput('info', `Program exited with code ${d.exitCode} in ${d.durationMs} ms.`);
          resolve({durationMs: d.durationMs, status: 'success'});
        } else if (d.type === 'error') {
          callbacks.onOutput('stderr', d.message);
          callbacks.onErrorMarker?.(d.line, d.message);
          this.activeWorker = null;
          this.activeType = null;
          this.activeReject = null;
          worker.terminate();
          resolve({durationMs: d.durationMs, status: 'error'});
        }
      };
      worker.onerror = (err) => {
        callbacks.onOutput('stderr', err.message || 'C/C++ Worker error');
        this.activeWorker = null;
        this.activeType = null;
        this.activeReject = null;
        worker.terminate();
        resolve({durationMs: 0, status: 'error'});
      };
      worker.postMessage({code, stdin, maxTimeoutMs: 5000});
    });
  }

  async runPython(
    entryFile: string,
    files: Record<string, {content: string; isBinary?: boolean}>,
    packages: string[],
    callbacks: ExecutionCallbacks
  ): Promise<{durationMs: number; status: 'success' | 'error'}> {
    this.stopExecution();
    if (!this.pyodideWorker) {
      this.pyodideWorker = new Worker(new URL('../workers/pyodide.worker.ts', import.meta.url), {
        type: 'module',
      });
    }
    const worker = this.pyodideWorker;
    this.activeWorker = worker;
    this.activeType = 'python';

    return new Promise((resolve, reject) => {
      this.activeReject = reject;
      const cleanup = () => {
        worker.removeEventListener('message', onMsg);
        this.activeWorker = null;
        this.activeType = null;
        this.activeReject = null;
      };

      const onMsg = async (ev: MessageEvent) => {
        const d = ev.data;
        if (d.type === 'status') {
          callbacks.onStatus?.(d.message);
          if (d.phase === 'ready') this.pyodideCached = true;
        } else if (d.type === 'output') {
          callbacks.onOutput(d.stream, d.text);
        } else if (d.type === 'chart') {
          callbacks.onChart?.(d.imageDataUrl);
        } else if (d.type === 'input_request') {
          const answer = callbacks.onInputRequest
            ? await callbacks.onInputRequest(d.prompt || 'Input:')
            : '';
          callbacks.onOutput('info', `${d.prompt || ''}${answer}`);
          worker.postMessage({type: 'input_response', value: answer});
        } else if (d.type === 'done') {
          cleanup();
          if (d.updatedFiles) {
            callbacks.onFilesUpdated?.(d.updatedFiles);
          }
          resolve({durationMs: d.durationMs, status: 'success'});
        } else if (d.type === 'error') {
          callbacks.onOutput('stderr', d.message);
          callbacks.onErrorMarker?.(d.line, d.message);
          cleanup();
          resolve({durationMs: d.durationMs, status: 'error'});
        }
      };

      worker.addEventListener('message', onMsg);
      worker.postMessage({type: 'run', entryFile, files, packages});
    });
  }
}

export const runtimeManager = new LocalRuntimeManager();
