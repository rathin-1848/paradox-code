import type {LanguageId, ProblemMarker} from '../types/ide';
import {getTypeScriptSyntacticDiagnostics} from '../utils/tsCompiler';

export function explainDiagnosticRule(message: string, language: LanguageId): string {
  const lower = message.toLowerCase();
  if (lower.includes('unclosed') || lower.includes('expected') || lower.includes('bracket')) {
    return 'Check that every opening "(", "[", or "{" has a matching closing delimiter on the same or enclosing block.';
  }
  if (lower.includes('unexpected token') || lower.includes('syntax')) {
    return 'There is a syntax mismatch near this line. Check for missing colons, semicolons, quotes, or commas.';
  }
  if (lower.includes('indent') || lower.includes('tabs and spaces')) {
    return 'Python relies on consistent indentation. Avoid mixing tabs and spaces; use 4 spaces per block level.';
  }
  if (lower.includes('cannot find name') || lower.includes('not defined')) {
    return 'This identifier is referenced before being declared or imported in the current scope.';
  }
  if (language === 'json' && (lower.includes('json') || lower.includes('position'))) {
    return 'JSON requires double-quoted keys/strings and forbids trailing commas or comments.';
  }
  if (lower.includes('missing') && lower.includes('colon')) {
    return 'Statements like def, if, elif, else, for, while, and class require a trailing ":" in Python.';
  }
  return 'Review the highlighted line and surrounding statements for syntax or type mismatches.';
}

function checkBalancedBrackets(
  content: string,
  filePath: string,
  language: LanguageId
): ProblemMarker[] {
  const markers: ProblemMarker[] = [];
  const stack: Array<{char: string; line: number; col: number}> = [];
  const pairs: Record<string, string> = {'(': ')', '[': ']', '{': '}'};
  const closingToOpening: Record<string, string> = {')': '(', ']': '[', '}': '{'};

  let inSingle = false;
  let inDouble = false;
  let inLineComment = false;
  let inBlockComment = false;
  let line = 1;
  let col = 0;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1] ?? '';
    const prev = content[i - 1] ?? '';

    if (ch === '\n') {
      line++;
      col = 0;
      inLineComment = false;
      if (language === 'python') {
        inSingle = false;
        inDouble = false;
      }
      continue;
    }
    col++;

    if (inLineComment) continue;
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
        col++;
      }
      continue;
    }

    if (!inSingle && !inDouble) {
      if ((language === 'python' || language === 'shell' || language === 'yaml') && ch === '#') {
        inLineComment = true;
        continue;
      }
      if (
        (language === 'javascript' ||
          language === 'typescript' ||
          language === 'c' ||
          language === 'cpp' ||
          language === 'java' ||
          language === 'css') &&
        ch === '/' &&
        next === '*'
      ) {
        inBlockComment = true;
        i++;
        col++;
        continue;
      }
      if (
        (language === 'javascript' ||
          language === 'typescript' ||
          language === 'c' ||
          language === 'cpp' ||
          language === 'java') &&
        ch === '/' &&
        next === '/'
      ) {
        inLineComment = true;
        continue;
      }
    }

    if (ch === "'" && !inDouble && prev !== '\\') {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle && prev !== '\\') {
      inDouble = !inDouble;
      continue;
    }
    if (inSingle || inDouble) continue;

    if (pairs[ch]) {
      stack.push({char: ch, line, col});
    } else if (closingToOpening[ch]) {
      const expectedOpen = closingToOpening[ch];
      const top = stack[stack.length - 1];
      if (!top) {
        markers.push({
          id: `${filePath}:unmatched-${line}-${col}`,
          filePath,
          line,
          column: col,
          severity: 'error',
          message: `Unexpected closing '${ch}' with no matching '${expectedOpen}'`,
          explanation: explainDiagnosticRule('bracket', language),
          source: 'Paradox Analyzer',
        });
      } else if (top.char !== expectedOpen) {
        markers.push({
          id: `${filePath}:mismatch-${line}-${col}`,
          filePath,
          line,
          column: col,
          severity: 'error',
          message: `Mismatched bracket: expected '${pairs[top.char]}' but found '${ch}'`,
          explanation: explainDiagnosticRule('bracket', language),
          source: 'Paradox Analyzer',
        });
        stack.pop();
      } else {
        stack.pop();
      }
    }
  }

  for (const unclosed of stack) {
    markers.push({
      id: `${filePath}:unclosed-${unclosed.line}-${unclosed.col}`,
      filePath,
      line: unclosed.line,
      column: unclosed.col,
      severity: 'error',
      message: `Unclosed '${unclosed.char}' opened at line ${unclosed.line}`,
      explanation: explainDiagnosticRule('unclosed', language),
      source: 'Paradox Analyzer',
    });
  }

  return markers;
}

function analyzePythonStatic(content: string, filePath: string): ProblemMarker[] {
  const markers: ProblemMarker[] = checkBalancedBrackets(content, filePath, 'python');
  const lines = content.split('\n');
  let sawSpaces = false;
  let sawTabs = false;

  const blockHeaderRe = /^\s*(def|class|if|elif|else|for|while|try|except|finally|with)\b.*$/;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const leading = raw.match(/^([ \t]+)/)?.[1] ?? '';
    if (leading.includes(' ')) sawSpaces = true;
    if (leading.includes('\t')) sawTabs = true;

    if (leading.includes(' ') && leading.includes('\t')) {
      markers.push({
        id: `${filePath}:indent-mix-${i + 1}`,
        filePath,
        line: i + 1,
        column: 1,
        severity: 'warning',
        message: 'Mixed tabs and spaces in indentation',
        explanation: explainDiagnosticRule('tabs and spaces', 'python'),
        source: 'Python Static Check',
      });
    } else if (sawSpaces && sawTabs) {
      markers.push({
        id: `${filePath}:indent-file-${i + 1}`,
        filePath,
        line: i + 1,
        column: 1,
        severity: 'warning',
        message: 'Inconsistent indentation style (file mixes tabs and spaces)',
        explanation: explainDiagnosticRule('tabs and spaces', 'python'),
        source: 'Python Static Check',
      });
      sawTabs = false;
      sawSpaces = false;
    }

    const codePart = raw.split('#')[0].trimEnd();
    if (
      blockHeaderRe.test(codePart) &&
      !codePart.endsWith(':') &&
      !codePart.endsWith('\\') &&
      !codePart.endsWith(',') &&
      !codePart.endsWith('(')
    ) {
      const openParens = (codePart.match(/\(/g) ?? []).length;
      const closeParens = (codePart.match(/\)/g) ?? []).length;
      if (openParens === closeParens) {
        markers.push({
          id: `${filePath}:colon-${i + 1}`,
          filePath,
          line: i + 1,
          column: codePart.length + 1,
          severity: 'warning',
          message: 'Possible missing ":" at end of Python block header',
          explanation: explainDiagnosticRule('missing colon', 'python'),
          source: 'Python Static Check',
        });
      }
    }
  }
  return markers;
}

function analyzeJsTsStatic(
  content: string,
  filePath: string,
  language: 'javascript' | 'typescript'
): ProblemMarker[] {
  const diagnostics = getTypeScriptSyntacticDiagnostics(content, filePath);
  return diagnostics.map((diag, idx) => ({
    id: `${filePath}:ts-${diag.code}-${diag.line}-${diag.column}-${idx}`,
    filePath,
    line: diag.line,
    column: diag.column,
    severity: diag.category,
    message: diag.message,
    explanation: explainDiagnosticRule(diag.message, language),
    source: language === 'typescript' ? 'TypeScript Compiler' : 'JS Syntax Check',
  }));
}

export function analyzeSourceCode(
  content: string,
  filePath: string,
  language: LanguageId
): ProblemMarker[] {
  if (!content.trim()) return [];

  if (language === 'javascript' || language === 'typescript') {
    return analyzeJsTsStatic(content, filePath, language);
  }

  if (language === 'json') {
    try {
      JSON.parse(content);
      return [];
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON';
      const lineMatch = msg.match(/line\s+(\d+)/i);
      const colMatch = msg.match(/column\s+(\d+)/i);
      return [
        {
          id: `${filePath}:json-err`,
          filePath,
          line: lineMatch ? Number(lineMatch[1]) : 1,
          column: colMatch ? Number(colMatch[1]) : 1,
          severity: 'error',
          message: msg,
          explanation: explainDiagnosticRule(msg, 'json'),
          source: 'JSON Validator',
        },
      ];
    }
  }

  if (language === 'python') {
    return analyzePythonStatic(content, filePath);
  }

  if (language === 'c' || language === 'cpp' || language === 'java' || language === 'css') {
    return checkBalancedBrackets(content, filePath, language);
  }

  return [];
}
