import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeSourceCode} from './codeAnalyzer';

test('detects syntax error in TypeScript/JavaScript', () => {
  const markers = analyzeSourceCode('const x = ;', 'app.ts', 'typescript');
  assert.ok(markers.length > 0);
  assert.equal(markers[0].severity, 'error');
});

test('detects invalid JSON with helpful explanation', () => {
  const markers = analyzeSourceCode('{"a": 1,}', 'data.json', 'json');
  assert.equal(markers.length, 1);
  assert.equal(markers[0].severity, 'error');
  assert.ok(markers[0].explanation);
});

test('detects Python unclosed brackets and mixed indentation', () => {
  const code = 'def hello()\n\t  print("hi"';
  const markers = analyzeSourceCode(code, 'main.py', 'python');
  assert.ok(markers.some((m) => m.message.includes('Unclosed')));
  assert.ok(markers.some((m) => m.message.includes('Mixed tabs')));
});

test('valid C++ code returns zero bracket errors', () => {
  const code = `#include <iostream>\nint main() {\n  std::cout << "Ok";\n  return 0;\n}`;
  const markers = analyzeSourceCode(code, 'main.cpp', 'cpp');
  assert.equal(markers.length, 0);
});
