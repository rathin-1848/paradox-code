import type {ExecutionSupport, LanguageId} from '../types/ide';

export interface LanguageMeta {
  id: LanguageId;
  monacoId: string;
  label: string;
  extensions: string[];
  executionSupport: ExecutionSupport;
  executionLabel: string;
  runtimeNote: string;
  canFormat: boolean;
}

export const LANGUAGES: Record<LanguageId, LanguageMeta> = {
  python: {
    id: 'python',
    monacoId: 'python',
    label: 'Python',
    extensions: ['.py', '.pyw'],
    executionSupport: 'worker-python',
    executionLabel: 'Executable (Pyodide WASM)',
    runtimeNote:
      'Runs locally in a Web Worker via Pyodide WebAssembly. Pure-Python & Pyodide-built packages (NumPy, Pandas, Matplotlib, SymPy, scikit-learn) are supported.',
    canFormat: false,
  },
  c: {
    id: 'c',
    monacoId: 'c',
    label: 'C',
    extensions: ['.c', '.h'],
    executionSupport: 'worker-cpp',
    executionLabel: 'Executable (Local JSCPP Subset)',
    runtimeNote:
      'Runs locally in a Web Worker using the JSCPP interpreter (supports stdio, loops, arrays, pointers, structs). Full GCC/POSIX system headers are not available.',
    canFormat: false,
  },
  cpp: {
    id: 'cpp',
    monacoId: 'cpp',
    label: 'C++',
    extensions: ['.cpp', '.cc', '.cxx', '.hpp'],
    executionSupport: 'worker-cpp',
    executionLabel: 'Executable (Local JSCPP Subset)',
    runtimeNote:
      'Runs locally in a Web Worker using JSCPP (supports iostream, stdio, cmath, cstring, loops, functions, pointers, structs). Full STL/GCC is not available.',
    canFormat: false,
  },
  java: {
    id: 'java',
    monacoId: 'java',
    label: 'Java',
    extensions: ['.java'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Syntax Only',
    runtimeNote:
      'Full syntax highlighting, IntelliSense snippets, and local static checks. No browser JVM runtime is bundled.',
    canFormat: false,
  },
  javascript: {
    id: 'javascript',
    monacoId: 'javascript',
    label: 'JavaScript',
    extensions: ['.js', '.mjs', '.cjs'],
    executionSupport: 'worker-js',
    executionLabel: 'Executable (Isolated Worker)',
    runtimeNote:
      'Executes locally inside an isolated Web Worker with console capture and loop termination.',
    canFormat: true,
  },
  typescript: {
    id: 'typescript',
    monacoId: 'typescript',
    label: 'TypeScript',
    extensions: ['.ts', '.tsx'],
    executionSupport: 'worker-ts',
    executionLabel: 'Executable (Local TS + Worker)',
    runtimeNote:
      'Transpiled locally using the TypeScript compiler and executed in an isolated Web Worker.',
    canFormat: true,
  },
  html: {
    id: 'html',
    monacoId: 'html',
    label: 'HTML',
    extensions: ['.html', '.htm'],
    executionSupport: 'web-preview',
    executionLabel: 'Live Sandboxed Preview',
    runtimeNote:
      'Renders live in a sandboxed iframe with linked CSS, JS, TS, SVG, and local VFS assets.',
    canFormat: true,
  },
  css: {
    id: 'css',
    monacoId: 'css',
    label: 'CSS',
    extensions: ['.css'],
    executionSupport: 'web-preview',
    executionLabel: 'Live Sandboxed Preview',
    runtimeNote: 'Applied inside the sandboxed HTML live preview and validated by local checks.',
    canFormat: true,
  },
  sql: {
    id: 'sql',
    monacoId: 'sql',
    label: 'SQL (SQLite)',
    extensions: ['.sql'],
    executionSupport: 'local-sql',
    executionLabel: 'Executable (SQLite WASM)',
    runtimeNote: 'Executes locally in-browser via sql.js (SQLite WebAssembly) with CSV & .sqlite export.',
    canFormat: false,
  },
  json: {
    id: 'json',
    monacoId: 'json',
    label: 'JSON',
    extensions: ['.json'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing, Validation & Format',
    runtimeNote: 'Syntax highlighting, schema/parse validation, and Prettier formatting.',
    canFormat: true,
  },
  xml: {
    id: 'xml',
    monacoId: 'xml',
    label: 'XML',
    extensions: ['.xml', '.svg'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Syntax Only',
    runtimeNote: 'Syntax highlighting and well-formed tag diagnostics. SVG renders in web preview.',
    canFormat: true,
  },
  markdown: {
    id: 'markdown',
    monacoId: 'markdown',
    label: 'Markdown',
    extensions: ['.md', '.markdown'],
    executionSupport: 'web-preview',
    executionLabel: 'Live Rendered Preview',
    runtimeNote: 'Syntax highlighting, Prettier formatting, and live Markdown HTML preview.',
    canFormat: true,
  },
  php: {
    id: 'php',
    monacoId: 'php',
    label: 'PHP',
    extensions: ['.php'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Syntax Only',
    runtimeNote: 'Syntax highlighting and editing only. No PHP server runtime in browser.',
    canFormat: false,
  },
  kotlin: {
    id: 'kotlin',
    monacoId: 'kotlin',
    label: 'Kotlin',
    extensions: ['.kt', '.kts'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Syntax Only',
    runtimeNote: 'Syntax highlighting and editing only. No Kotlin/JVM compiler in browser.',
    canFormat: false,
  },
  rust: {
    id: 'rust',
    monacoId: 'rust',
    label: 'Rust',
    extensions: ['.rs'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Syntax Only',
    runtimeNote: 'Syntax highlighting and editing only. No local rustc/LLVM compiler in browser.',
    canFormat: false,
  },
  go: {
    id: 'go',
    monacoId: 'go',
    label: 'Go',
    extensions: ['.go'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Syntax Only',
    runtimeNote: 'Syntax highlighting and editing only. No local Go compiler in browser.',
    canFormat: false,
  },
  yaml: {
    id: 'yaml',
    monacoId: 'yaml',
    label: 'YAML',
    extensions: ['.yml', '.yaml'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Format Only',
    runtimeNote: 'Syntax highlighting and Prettier formatting.',
    canFormat: true,
  },
  shell: {
    id: 'shell',
    monacoId: 'shell',
    label: 'Bash / Shell',
    extensions: ['.sh', '.bash'],
    executionSupport: 'editor-only',
    executionLabel: 'Editing & Syntax Only',
    runtimeNote:
      'Syntax highlighting for shell scripts. Use the built-in Virtual Terminal for sandboxed VFS commands.',
    canFormat: false,
  },
  plaintext: {
    id: 'plaintext',
    monacoId: 'plaintext',
    label: 'Plain Text',
    extensions: ['.txt', '.csv', '.log', '.gitignore'],
    executionSupport: 'editor-only',
    executionLabel: 'Plain Text Editor',
    runtimeNote: 'Standard text and data editing.',
    canFormat: false,
  },
};

export const ALL_LANGUAGES: LanguageMeta[] = Object.values(LANGUAGES);

export function detectLanguageFromPath(filePath: string): LanguageId {
  const lower = filePath.toLowerCase();
  const baseName = lower.split('/').pop() ?? lower;
  if (baseName === '.gitignore' || baseName === '.env') return 'plaintext';
  for (const lang of ALL_LANGUAGES) {
    if (lang.extensions.some((ext) => lower.endsWith(ext))) {
      return lang.id;
    }
  }
  return 'plaintext';
}

export function isLanguageExecutable(lang: LanguageId): boolean {
  return LANGUAGES[lang].executionSupport !== 'editor-only';
}

export function getMimeTypeFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'text/html';
  if (lower.endsWith('.css')) return 'text/css';
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'application/javascript';
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.woff2')) return 'font/woff2';
  if (lower.endsWith('.woff')) return 'font/woff';
  if (lower.endsWith('.ttf')) return 'font/ttf';
  if (lower.endsWith('.csv')) return 'text/csv';
  if (lower.endsWith('.sqlite') || lower.endsWith('.db')) return 'application/x-sqlite3';
  return 'text/plain';
}
