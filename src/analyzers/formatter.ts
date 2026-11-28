import * as prettier from 'prettier/standalone';
import * as parserBabel from 'prettier/plugins/babel';
import * as parserEstree from 'prettier/plugins/estree';
import * as parserHtml from 'prettier/plugins/html';
import * as parserMarkdown from 'prettier/plugins/markdown';
import * as parserPostcss from 'prettier/plugins/postcss';
import * as parserTypescript from 'prettier/plugins/typescript';
import * as parserYaml from 'prettier/plugins/yaml';
import type {LanguageId} from '../types/ide';

const PRETTIER_PLUGINS = [
  parserBabel,
  parserEstree,
  parserHtml,
  parserMarkdown,
  parserPostcss,
  parserTypescript,
  parserYaml,
];

function mapLanguageToParser(language: LanguageId): string | null {
  switch (language) {
    case 'javascript':
      return 'babel';
    case 'typescript':
      return 'typescript';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'markdown':
      return 'markdown';
    case 'yaml':
      return 'yaml';
    default:
      return null;
  }
}

export async function formatCodeWithPrettier(
  code: string,
  language: LanguageId,
  tabWidth = 2
): Promise<{formatted: string; supported: boolean}> {
  const parser = mapLanguageToParser(language);
  if (!parser) {
    return {formatted: code, supported: false};
  }

  const formatted = await prettier.format(code, {
    parser,
    plugins: PRETTIER_PLUGINS,
    tabWidth,
    semi: true,
    singleQuote: true,
    trailingComma: 'es5',
  });
  return {formatted, supported: true};
}
