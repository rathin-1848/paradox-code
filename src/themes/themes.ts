import type {ThemeId} from '../types/ide';

export interface IdeThemeDefinition {
  id: ThemeId;
  name: string;
  isDark: boolean;
  monacoBase: 'vs-dark' | 'vs' | 'hc-black';
  colors: {
    bg: string;
    surface: string;
    surfaceElevated: string;
    border: string;
    text: string;
    textMuted: string;
    primary: string;
    secondary: string;
    accent: string;
    editorBg: string;
    activityBg: string;
    statusBarBg: string;
    statusBarText: string;
    terminalBg: string;
    terminalFg: string;
  };
  monacoRules: Array<{token: string; foreground?: string; fontStyle?: string}>;
  monacoColors: Record<string, string>;
}

export const IDE_THEMES: Record<ThemeId, IdeThemeDefinition> = {
  'paradox-dark': {
    id: 'paradox-dark',
    name: 'Paradox Dark',
    isDark: true,
    monacoBase: 'vs-dark',
    colors: {
      bg: '#0F172A',
      surface: '#111827',
      surfaceElevated: '#1E293B',
      border: '#1F2937',
      text: '#F8FAFC',
      textMuted: '#94A3B8',
      primary: '#7C3AED',
      secondary: '#6366F1',
      accent: '#22D3EE',
      editorBg: '#111827',
      activityBg: '#0B1120',
      statusBarBg: '#111827',
      statusBarText: '#CBD5E1',
      terminalBg: '#0B1120',
      terminalFg: '#E2E8F0',
    },
    monacoRules: [
      {token: 'comment', foreground: '64748B', fontStyle: 'italic'},
      {token: 'keyword', foreground: 'A78BFA'},
      {token: 'string', foreground: '34D399'},
      {token: 'number', foreground: '22D3EE'},
      {token: 'type', foreground: '60A5FA'},
    ],
    monacoColors: {
      'editor.background': '#111827',
      'editor.foreground': '#E2E8F0',
      'editor.lineHighlightBackground': '#1E293B80',
      'editorLineNumber.foreground': '#475569',
      'editorLineNumber.activeForeground': '#A78BFA',
      'editor.selectionBackground': '#7C3AED44',
      'editorCursor.foreground': '#22D3EE',
    },
  },
  'paradox-light': {
    id: 'paradox-light',
    name: 'Paradox Light',
    isDark: false,
    monacoBase: 'vs',
    colors: {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceElevated: '#F1F5F9',
      border: '#E2E8F0',
      text: '#0F172A',
      textMuted: '#475569',
      primary: '#7C3AED',
      secondary: '#6366F1',
      accent: '#0891B2',
      editorBg: '#FFFFFF',
      activityBg: '#F1F5F9',
      statusBarBg: '#F1F5F9',
      statusBarText: '#334155',
      terminalBg: '#F8FAFC',
      terminalFg: '#0F172A',
    },
    monacoRules: [
      {token: 'comment', foreground: '64748B', fontStyle: 'italic'},
      {token: 'keyword', foreground: '6D28D9'},
      {token: 'string', foreground: '059669'},
      {token: 'number', foreground: '0891B2'},
    ],
    monacoColors: {
      'editor.background': '#FFFFFF',
      'editor.foreground': '#0F172A',
      'editor.lineHighlightBackground': '#F1F5F9',
      'editorLineNumber.foreground': '#94A3B8',
      'editorLineNumber.activeForeground': '#6D28D9',
      'editor.selectionBackground': '#7C3AED28',
      'editorCursor.foreground': '#7C3AED',
    },
  },
  'midnight-purple': {
    id: 'midnight-purple',
    name: 'Midnight Purple',
    isDark: true,
    monacoBase: 'vs-dark',
    colors: {
      bg: '#130D24',
      surface: '#191130',
      surfaceElevated: '#231942',
      border: '#2E2252',
      text: '#F5F3FF',
      textMuted: '#A79EC2',
      primary: '#8B5CF6',
      secondary: '#6366F1',
      accent: '#22D3EE',
      editorBg: '#191130',
      activityBg: '#100A1F',
      statusBarBg: '#140E26',
      statusBarText: '#DDD6FE',
      terminalBg: '#100A1F',
      terminalFg: '#EDE9FE',
    },
    monacoRules: [
      {token: 'comment', foreground: '7B6F99', fontStyle: 'italic'},
      {token: 'keyword', foreground: 'C084FC'},
      {token: 'string', foreground: '5EEAD4'},
      {token: 'number', foreground: 'F472B6'},
    ],
    monacoColors: {
      'editor.background': '#191130',
      'editor.foreground': '#F5F3FF',
      'editor.lineHighlightBackground': '#23194299',
      'editorLineNumber.foreground': '#5B4E80',
      'editorLineNumber.activeForeground': '#C084FC',
      'editor.selectionBackground': '#8B5CF644',
      'editorCursor.foreground': '#22D3EE',
    },
  },
  'github-dark': {
    id: 'github-dark',
    name: 'GitHub Dark',
    isDark: true,
    monacoBase: 'vs-dark',
    colors: {
      bg: '#0D1117',
      surface: '#161B22',
      surfaceElevated: '#21262D',
      border: '#30363D',
      text: '#E6EDF3',
      textMuted: '#8B949E',
      primary: '#7C3AED',
      secondary: '#58A6FF',
      accent: '#39C5CF',
      editorBg: '#0D1117',
      activityBg: '#090C10',
      statusBarBg: '#161B22',
      statusBarText: '#C9D1D9',
      terminalBg: '#0D1117',
      terminalFg: '#E6EDF3',
    },
    monacoRules: [
      {token: 'comment', foreground: '8B949E', fontStyle: 'italic'},
      {token: 'keyword', foreground: 'FF7B72'},
      {token: 'string', foreground: 'A5D6FF'},
      {token: 'number', foreground: '79C0FF'},
    ],
    monacoColors: {
      'editor.background': '#0D1117',
      'editor.foreground': '#E6EDF3',
      'editor.lineHighlightBackground': '#161B22',
      'editorLineNumber.foreground': '#484F58',
      'editorLineNumber.activeForeground': '#E6EDF3',
      'editor.selectionBackground': '#388BFD40',
    },
  },
  monokai: {
    id: 'monokai',
    name: 'Monokai',
    isDark: true,
    monacoBase: 'vs-dark',
    colors: {
      bg: '#1E1F1C',
      surface: '#272822',
      surfaceElevated: '#34352E',
      border: '#3E3D32',
      text: '#F8F8F2',
      textMuted: '#A6A28C',
      primary: '#A6E22E',
      secondary: '#66D9EF',
      accent: '#F92672',
      editorBg: '#272822',
      activityBg: '#1A1B18',
      statusBarBg: '#1E1F1C',
      statusBarText: '#F8F8F2',
      terminalBg: '#1E1F1C',
      terminalFg: '#F8F8F2',
    },
    monacoRules: [
      {token: 'comment', foreground: '75715E', fontStyle: 'italic'},
      {token: 'keyword', foreground: 'F92672'},
      {token: 'string', foreground: 'E6DB74'},
      {token: 'number', foreground: 'AE81FF'},
      {token: 'type', foreground: '66D9EF'},
    ],
    monacoColors: {
      'editor.background': '#272822',
      'editor.foreground': '#F8F8F2',
      'editor.lineHighlightBackground': '#3E3D3280',
      'editorLineNumber.foreground': '#75715E',
      'editorLineNumber.activeForeground': '#F8F8F2',
      'editor.selectionBackground': '#49483E',
    },
  },
  dracula: {
    id: 'dracula',
    name: 'Dracula',
    isDark: true,
    monacoBase: 'vs-dark',
    colors: {
      bg: '#21222C',
      surface: '#282A36',
      surfaceElevated: '#343746',
      border: '#44475A',
      text: '#F8F8F2',
      textMuted: '#9EA8C7',
      primary: '#BD93F9',
      secondary: '#FF79C6',
      accent: '#8BE9FD',
      editorBg: '#282A36',
      activityBg: '#1D1E28',
      statusBarBg: '#21222C',
      statusBarText: '#F8F8F2',
      terminalBg: '#21222C',
      terminalFg: '#F8F8F2',
    },
    monacoRules: [
      {token: 'comment', foreground: '6272A4', fontStyle: 'italic'},
      {token: 'keyword', foreground: 'FF79C6'},
      {token: 'string', foreground: 'F1FA8C'},
      {token: 'number', foreground: 'BD93F9'},
      {token: 'type', foreground: '8BE9FD'},
    ],
    monacoColors: {
      'editor.background': '#282A36',
      'editor.foreground': '#F8F8F2',
      'editor.lineHighlightBackground': '#44475A75',
      'editorLineNumber.foreground': '#6272A4',
      'editorLineNumber.activeForeground': '#F8F8F2',
      'editor.selectionBackground': '#44475A',
    },
  },
  'high-contrast': {
    id: 'high-contrast',
    name: 'High Contrast',
    isDark: true,
    monacoBase: 'hc-black',
    colors: {
      bg: '#000000',
      surface: '#0A0A0A',
      surfaceElevated: '#171717',
      border: '#52525B',
      text: '#FFFFFF',
      textMuted: '#D4D4D8',
      primary: '#A855F7',
      secondary: '#38BDF8',
      accent: '#22D3EE',
      editorBg: '#000000',
      activityBg: '#000000',
      statusBarBg: '#000000',
      statusBarText: '#FFFFFF',
      terminalBg: '#000000',
      terminalFg: '#FFFFFF',
    },
    monacoRules: [
      {token: 'comment', foreground: '7CA668'},
      {token: 'keyword', foreground: '569CD6', fontStyle: 'bold'},
      {token: 'string', foreground: 'CE9178'},
    ],
    monacoColors: {
      'editor.background': '#000000',
      'editor.foreground': '#FFFFFF',
      'editor.lineHighlightBorder': '#F38518',
    },
  },
};

export const THEME_LIST: IdeThemeDefinition[] = Object.values(IDE_THEMES);

export function applyThemeToDocument(themeId: ThemeId) {
  const theme = IDE_THEMES[themeId] ?? IDE_THEMES['paradox-dark'];
  const root = document.documentElement;
  if (theme.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.style.setProperty('--pc-bg', theme.colors.bg);
  root.style.setProperty('--pc-surface', theme.colors.surface);
  root.style.setProperty('--pc-surface-elevated', theme.colors.surfaceElevated);
  root.style.setProperty('--pc-border', theme.colors.border);
  root.style.setProperty('--pc-text', theme.colors.text);
  root.style.setProperty('--pc-text-muted', theme.colors.textMuted);
  root.style.setProperty('--pc-primary', theme.colors.primary);
  root.style.setProperty('--pc-secondary', theme.colors.secondary);
  root.style.setProperty('--pc-accent', theme.colors.accent);
  root.style.setProperty('--pc-editor-bg', theme.colors.editorBg);
}
