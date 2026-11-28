const PYODIDE_VERSION = '0.27.4';
const PYODIDE_CDN_BASE = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const CACHE_NAME = 'paradox-pyodide-runtime';

interface PyodideInterface {
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackage: (names: string | string[]) => Promise<void>;
  loadPackagesFromImports: (code: string) => Promise<void>;
  FS: {
    mkdirTree: (path: string) => void;
    writeFile: (path: string, data: string | Uint8Array) => void;
    readFile: (path: string, opts?: {encoding?: 'utf8'}) => string | Uint8Array;
    readdir: (path: string) => string[];
    stat: (path: string) => {mode: number};
    isDir: (mode: number) => boolean;
    chdir: (path: string) => void;
  };
  globals: {
    set: (key: string, value: unknown) => void;
    get: (key: string) => unknown;
  };
}

let pyodideInstance: PyodideInterface | null = null;
let pendingInputResolver: ((val: string) => void) | null = null;

async function ensurePyodideLoaded(): Promise<PyodideInterface> {
  if (pyodideInstance) return pyodideInstance;

  self.postMessage({type: 'status', phase: 'loading-runtime', message: 'Loading Pyodide WebAssembly runtime...'});

  const mod = await import(/* @vite-ignore */ `${PYODIDE_CDN_BASE}pyodide.mjs`);
  const pyodide = (await mod.loadPyodide({
    indexURL: PYODIDE_CDN_BASE,
  })) as PyodideInterface;

  // Cache core pyodide manifest & wasm into Cache API for offline readiness
  if ('caches' in self) {
    try {
      const cache = await caches.open(CACHE_NAME);
      const coreAssets = [
        `${PYODIDE_CDN_BASE}pyodide.mjs`,
        `${PYODIDE_CDN_BASE}pyodide.asm.js`,
        `${PYODIDE_CDN_BASE}pyodide.asm.wasm`,
        `${PYODIDE_CDN_BASE}python_stdlib.zip`,
        `${PYODIDE_CDN_BASE}pyodide-lock.json`,
      ];
      await Promise.allSettled(coreAssets.map((u) => cache.add(u)));
    } catch {
      // Cache API optional if storage restricted
    }
  }

  pyodideInstance = pyodide;
  self.postMessage({type: 'status', phase: 'ready', message: 'Pyodide runtime ready'});
  return pyodide;
}

const PYTHON_RUNNER_PRELUDE = `
import sys, io, ast, asyncio, os, base64, builtins

class _ParadoxStream(io.TextIOBase):
    def __init__(self, emit_fn, stream_name):
        self._emit = emit_fn
        self._name = stream_name
    def write(self, s):
        if s:
            self._emit(self._name, str(s))
        return len(s)
    def flush(self):
        pass

def _paradox_setup_matplotlib(emit_chart_fn):
    try:
        import matplotlib
        matplotlib.use("AGG")
        import matplotlib.pyplot as plt
        def _custom_show(*args, **kwargs):
            buf = io.BytesIO()
            plt.savefig(buf, format="png", dpi=140, bbox_inches="tight")
            buf.seek(0)
            b64 = base64.b64encode(buf.read()).decode("ascii")
            emit_chart_fn("data:image/png;base64," + b64)
            plt.close("all")
        plt.show = _custom_show
    except Exception:
        pass

class _AsyncInputTransformer(ast.NodeTransformer):
    def __init__(self):
        self.async_funcs = set()
    def _contains_input(self, node):
        for child in ast.walk(node):
            if isinstance(child, ast.Call) and isinstance(child.func, ast.Name) and child.func.id == "input":
                return True
        return False
    def visit_FunctionDef(self, node):
        self.generic_visit(node)
        if self._contains_input(node):
            self.async_funcs.add(node.name)
            return ast.AsyncFunctionDef(
                name=node.name,
                args=node.args,
                body=node.body,
                decorator_list=node.decorator_list,
                returns=node.returns,
                type_comment=getattr(node, "type_comment", None),
            )
        return node
    def visit_Call(self, node):
        self.generic_visit(node)
        if isinstance(node.func, ast.Name):
            if node.func.id == "input":
                return ast.Await(value=ast.Call(
                    func=ast.Name(id="__paradox_async_input__", ctx=ast.Load()),
                    args=node.args,
                    keywords=node.keywords
                ))
            if node.func.id in self.async_funcs:
                return ast.Await(value=node)
        return node

async def __paradox_exec_source__(source, filename):
    tree = ast.parse(source, filename=filename, mode="exec")
    uses_input = any(
        isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "input"
        for n in ast.walk(tree)
    )
    if uses_input:
        transformer = _AsyncInputTransformer()
        tree = transformer.visit(tree)
        ast.fix_missing_locations(tree)
        wrapper = ast.AsyncFunctionDef(
            name="__paradox_entry__",
            args=ast.arguments(posonlyargs=[], args=[], kwonlyargs=[], kw_defaults=[], defaults=[]),
            body=tree.body or [ast.Pass()],
            decorator_list=[]
        )
        mod = ast.Module(body=[wrapper], type_ignores=[])
        ast.fix_missing_locations(mod)
        ns = {"__name__": "__main__", "__paradox_async_input__": __paradox_async_input__}
        exec(compile(mod, filename, "exec"), ns)
        await ns["__paradox_entry__"]()
    else:
        ns = {"__name__": "__main__"}
        exec(compile(tree, filename, "exec"), ns)
`;

function collectWorkspaceFiles(pyodide: PyodideInterface, rootDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string, relPrefix: string) => {
    let entries: string[] = [];
    try {
      entries = pyodide.FS.readdir(dir);
    } catch {
      return;
    }
    for (const name of entries) {
      if (name === '.' || name === '..') continue;
      const full = `${dir}/${name}`;
      const rel = relPrefix ? `${relPrefix}/${name}` : name;
      try {
        const stat = pyodide.FS.stat(full);
        if (pyodide.FS.isDir(stat.mode)) {
          walk(full, rel);
        } else {
          const content = pyodide.FS.readFile(full, {encoding: 'utf8'}) as string;
          out[rel] = content;
        }
      } catch {
        // Ignore binary/unreadable files
      }
    }
  };
  walk(rootDir, '');
  return out;
}

self.onmessage = async (
  event: MessageEvent<
    | {
        type: 'run';
        entryFile: string;
        files: Record<string, {content: string; isBinary?: boolean}>;
        packages: string[];
      }
    | {type: 'preload'; packages?: string[]}
    | {type: 'input_response'; value: string}
  >
) => {
  const msg = event.data;

  if (msg.type === 'input_response') {
    if (pendingInputResolver) {
      const resolve = pendingInputResolver;
      pendingInputResolver = null;
      resolve(msg.value);
    }
    return;
  }

  if (msg.type === 'preload') {
    try {
      const pyodide = await ensurePyodideLoaded();
      if (msg.packages && msg.packages.length > 0) {
        self.postMessage({
          type: 'status',
          phase: 'loading-packages',
          message: `Caching Python packages: ${msg.packages.join(', ')}...`,
        });
        await pyodide.loadPackage(msg.packages);
      }
      self.postMessage({type: 'preload_done'});
    } catch (err) {
      self.postMessage({
        type: 'error',
        message: err instanceof Error ? err.message : String(err),
        durationMs: 0,
      });
    }
    return;
  }

  if (msg.type === 'run') {
    const start = performance.now();
    try {
      const pyodide = await ensurePyodideLoaded();

      // Write VFS text files into /workspace
      const workspaceDir = '/workspace';
      pyodide.FS.mkdirTree(workspaceDir);
      for (const [relPath, fileData] of Object.entries(msg.files)) {
        if (fileData.isBinary) continue;
        const full = `${workspaceDir}/${relPath}`;
        const lastSlash = full.lastIndexOf('/');
        if (lastSlash > 0) {
          pyodide.FS.mkdirTree(full.slice(0, lastSlash));
        }
        pyodide.FS.writeFile(full, fileData.content);
      }
      pyodide.FS.chdir(workspaceDir);

      // Load requested or imported packages
      const entryContent = msg.files[msg.entryFile]?.content ?? '';
      self.postMessage({
        type: 'status',
        phase: 'loading-packages',
        message: 'Resolving Python imports & packages...',
      });

      if (msg.packages.length > 0) {
        await pyodide.loadPackage(msg.packages);
      }
      await pyodide.loadPackagesFromImports(entryContent);

      // Expose bridges
      pyodide.globals.set('__paradox_emit_stream__', (stream: 'stdout' | 'stderr', text: string) => {
        self.postMessage({type: 'output', stream, text});
      });
      pyodide.globals.set('__paradox_emit_chart__', (dataUrl: string) => {
        self.postMessage({type: 'chart', imageDataUrl: dataUrl});
      });
      pyodide.globals.set('__paradox_async_input__', (promptText = '') => {
        return new Promise<string>((resolve) => {
          pendingInputResolver = resolve;
          self.postMessage({type: 'input_request', prompt: String(promptText)});
        });
      });

      await pyodide.runPythonAsync(PYTHON_RUNNER_PRELUDE);
      await pyodide.runPythonAsync(`
if "${workspaceDir}" not in sys.path:
    sys.path.insert(0, "${workspaceDir}")
sys.stdout = _ParadoxStream(__paradox_emit_stream__, "stdout")
sys.stderr = _ParadoxStream(__paradox_emit_stream__, "stderr")
_paradox_setup_matplotlib(__paradox_emit_chart__)
`);

      self.postMessage({type: 'status', phase: 'running', message: `Running ${msg.entryFile}...`});
      pyodide.globals.set('__paradox_target_source__', entryContent);
      pyodide.globals.set('__paradox_target_file__', msg.entryFile);
      await pyodide.runPythonAsync('await __paradox_exec_source__(__paradox_target_source__, __paradox_target_file__)');

      const updatedFiles = collectWorkspaceFiles(pyodide, workspaceDir);
      const durationMs = Math.round(performance.now() - start);
      self.postMessage({type: 'done', durationMs, updatedFiles});
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      const msgText = err instanceof Error ? err.message : String(err);
      const lineMatch = msgText.match(/File ".*?", line (\d+)/);
      self.postMessage({
        type: 'error',
        message: msgText,
        line: lineMatch ? Number(lineMatch[1]) : undefined,
        durationMs,
      });
    }
  }
};
