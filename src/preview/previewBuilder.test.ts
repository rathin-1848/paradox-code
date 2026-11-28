import test from 'node:test';
import assert from 'node:assert/strict';
import {createVfsFile} from '../filesystem/vfs';
import {buildSandboxedPreviewHtml} from './previewBuilder';

test('buildSandboxedPreviewHtml inlines local CSS, TypeScript, and console bridge', () => {
  let files = createVfsFile(
    {},
    'index.html',
    '<!doctype html><html><head><link rel="stylesheet" href="styles/main.css"></head><body><h1>Hi</h1><script src="app.ts"></script></body></html>'
  );
  files = createVfsFile(files, 'styles/main.css', 'body { color: red; }');
  files = createVfsFile(files, 'app.ts', 'const msg: string = "Hello"; console.log(msg);');

  const result = buildSandboxedPreviewHtml(files, 'index.html', 'tok-123');
  assert.equal(result.entryFile, 'index.html');
  assert.ok(result.html.includes('body { color: red; }'));
  assert.ok(result.html.includes('const msg = "Hello"'));
  assert.ok(result.html.includes('paradox-preview'));
});

test('buildSandboxedPreviewHtml renders markdown files when active', () => {
  const files = createVfsFile({}, 'README.md', '# Paradox Docs\n\nHello **world**');
  const result = buildSandboxedPreviewHtml(files, 'README.md', 'tok-123');
  assert.ok(result.html.includes('<h1>Paradox Docs</h1>'));
  assert.ok(result.html.includes('<strong>world</strong>'));
});
