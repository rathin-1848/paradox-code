export type LanguageId =
  | 'python'
  | 'c'
  | 'cpp'
  | 'java'
  | 'javascript'
  | 'typescript'
  | 'html'
  | 'css'
  | 'sql'
  | 'json'
  | 'xml'
  | 'markdown'
  | 'php'
  | 'kotlin'
  | 'rust'
  | 'go'
  | 'yaml'
  | 'shell'
  | 'plaintext';

export type ExecutionSupport =
  | 'worker-python'
  | 'worker-js'
  | 'worker-ts'
  | 'worker-cpp'
  | 'web-preview'
  | 'local-sql'
  | 'editor-only';

export type ThemeId =
  | 'paradox-dark'
  | 'paradox-light'
  | 'midnight-purple'
  | 'github-dark'
  | 'monokai'
  | 'dracula'
  | 'high-contrast';

export type ActivityView =
  | 'explorer'
  | 'search'
  | 'debug'
  | 'runtimes'
  | 'templates'
  | 'assistant'
  | 'github'
  | 'settings';

export type BottomTab =
  | 'terminal'
  | 'output'
  | 'problems'
  | 'debug'
  | 'history';

export type RightPaneMode = 'none' | 'preview' | 'sql';

export type ViewportPreset = 'desktop' | 'tablet' | 'mobile' | 'custom';

export interface VfsNode {
  path: string;
  name: string;
  type: 'file' | 'folder';
  content: string;
  isBinary?: boolean;
  mimeType?: string;
  language?: LanguageId;
  updatedAt: number;
}

export interface VfsTreeItem {
  node: VfsNode;
  children: VfsTreeItem[];
}

export interface ProjectSettings {
  entryFile?: string;
  defaultLanguage: LanguageId;
  previewAutoRefresh: boolean;
  pythonPackages: string[];
}

export interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  primaryLanguage: LanguageId;
  templateId?: string;
  createdAt: number;
  updatedAt: number;
  files: Record<string, VfsNode>;
  openTabs: string[];
  activeTab: string | null;
  settings: ProjectSettings;
}

export interface EditorSettings {
  theme: ThemeId;
  fontFamily: string;
  fontSize: number;
  lineHeight: number;
  tabSize: number;
  autoSave: boolean;
  wordWrap: 'on' | 'off';
  minimap: boolean;
  cursorStyle: 'line' | 'block' | 'underline';
  cursorBlinking: 'blink' | 'smooth' | 'phase' | 'expand' | 'solid';
  lineNumbers: 'on' | 'off' | 'relative';
  terminalFontSize: number;
  terminalTheme: 'match' | 'dark' | 'light' | 'matrix';
  sidebarPosition: 'left' | 'right';
  defaultLanguage: LanguageId;
  defaultTemplateId: string;
}

export interface ProblemMarker {
  id: string;
  filePath: string;
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
  explanation?: string;
  source: string;
}

export interface OutputLine {
  id: string;
  timestamp: number;
  stream: 'stdout' | 'stderr' | 'system' | 'info' | 'chart';
  text: string;
  imageDataUrl?: string;
}

export interface ExecutionRecord {
  id: string;
  timestamp: number;
  filePath: string;
  language: LanguageId;
  status: 'success' | 'error' | 'stopped';
  durationMs: number;
  summary: string;
}

export interface PreviewConsoleEntry {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error';
  message: string;
  timestamp: number;
}

export interface RuntimeStatusInfo {
  id: 'pyodide' | 'js-ts' | 'cpp-jscpp' | 'sql-wasm' | 'web-preview';
  name: string;
  languages: string[];
  status: 'ready' | 'not-downloaded' | 'downloading' | 'error';
  sizeLabel: string;
  progress: number;
  offlineReady: boolean;
  removable: boolean;
  description: string;
  limitations: string;
}

export interface ProjectTemplate {
  id: string;
  name: string;
  category: 'Python' | 'C & C++' | 'Web Development' | 'SQL & Data' | 'Documentation';
  primaryLanguage: LanguageId;
  description: string;
  entryFile: string;
  files: Array<{
    path: string;
    content: string;
  }>;
}

export interface SqlTableSchema {
  name: string;
  columns: Array<{
    cid: number;
    name: string;
    type: string;
    notnull: number;
    pk: number;
  }>;
  rowCount: number;
}

export interface SqlQueryResult {
  columns: string[];
  rows: Array<Array<string | number | null>>;
  rowsAffected: number;
  durationMs: number;
  statementType: 'select' | 'modify';
}

export interface ToastMessage {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  detail?: string;
}

export interface PcodeManifest {
  format: 'paradox-code-project';
  formatVersion: 1;
  exportedAt: number;
  project: {
    id: string;
    name: string;
    description: string;
    primaryLanguage: LanguageId;
    templateId?: string;
    settings: ProjectSettings;
    openTabs: string[];
    activeTab: string | null;
  };
  editorPreferences?: Partial<EditorSettings>;
}
