// @ts-expect-error monaco-editor internal typescriptServices has no separate .d.ts export
import * as tsServices from 'monaco-editor/languages/features/typescript/lib/typescriptServices.js';

export interface TsDiagnosticItem {
  line: number;
  column: number;
  message: string;
  category: 'error' | 'warning' | 'info';
  code: number;
}

function createLanguageServiceForSingleFile(code: string, fileName: string) {
  const normalizedName = fileName || 'module.ts';
  const files: Record<string, string> = {[normalizedName]: code};
  const makeSnap = (t: string) => ({
    getText: (s: number, e: number) => t.slice(s, e),
    getLength: () => t.length,
    getChangeRange: () => undefined,
  });

  const host = {
    getScriptFileNames: () => [normalizedName],
    getScriptVersion: () => '1',
    getScriptSnapshot: (name: string) =>
      files[name] !== undefined ? makeSnap(files[name]) : undefined,
    getCurrentDirectory: () => '',
    getCompilationSettings: () => ({
      target: 9, // ES2022
      module: 0, // None (clean browser script/worker emit)
      allowJs: true,
      jsx: 4, // ReactJSX
    }),
    getDefaultLibFileName: () => 'lib.d.ts',
    fileExists: (name: string) => files[name] !== undefined,
    readFile: (name: string) => files[name],
  };

  return {
    ls: tsServices.createLanguageService(host),
    normalizedName,
  };
}

export function transpileTypeScript(code: string, fileName = 'script.ts'): string {
  const {ls, normalizedName} = createLanguageServiceForSingleFile(code, fileName);
  const emit = ls.getEmitOutput(normalizedName);
  if (emit.outputFiles && emit.outputFiles.length > 0) {
    return emit.outputFiles[0].text;
  }
  return code;
}

export function getTypeScriptSyntacticDiagnostics(
  code: string,
  fileName = 'script.ts'
): TsDiagnosticItem[] {
  const {ls, normalizedName} = createLanguageServiceForSingleFile(code, fileName);
  const diagnostics = ls.getSyntacticDiagnostics(normalizedName) ?? [];
  return diagnostics.map((diag: {start?: number; messageText: unknown; category: number; code: number}) => {
    const start = diag.start ?? 0;
    const before = code.slice(0, start);
    const lines = before.split('\n');
    const line = lines.length;
    const column = lines[lines.length - 1].length + 1;
    const msg = tsServices.flattenDiagnosticMessageText(diag.messageText, ' ');
    return {
      line,
      column,
      message: msg,
      category: diag.category === 1 ? 'error' : diag.category === 0 ? 'warning' : 'info',
      code: diag.code ?? 0,
    };
  });
}
