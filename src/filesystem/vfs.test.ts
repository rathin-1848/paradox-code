import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVfsTree,
  createVfsFile,
  createVfsFolder,
  deleteVfsNode,
  duplicateVfsFile,
  normalizeVfsPath,
  renameOrMoveVfsNode,
  resolveRelativeVfsPath,
  searchVfsContent,
} from './vfs';

test('normalizeVfsPath cleans slashes and rejects path traversal', () => {
  assert.equal(normalizeVfsPath('src\\app/main.py'), 'src/app/main.py');
  assert.equal(normalizeVfsPath('/index.html'), 'index.html');
  assert.throws(() => normalizeVfsPath('../secret.txt'), /Unsafe path traversal/);
  assert.throws(() => normalizeVfsPath('src/../../etc/passwd'), /Unsafe path traversal/);
});

test('create, rename, duplicate, and delete VFS nodes cleanly', () => {
  let files = createVfsFile({}, 'src/main.py', 'print("hi")');
  assert.ok(files['src']);
  assert.equal(files['src'].type, 'folder');
  assert.equal(files['src/main.py'].language, 'python');

  const dup = duplicateVfsFile(files, 'src/main.py');
  files = dup.files;
  assert.equal(dup.newPath, 'src/main_copy.py');
  assert.equal(files['src/main_copy.py'].content, 'print("hi")');

  files = createVfsFolder(files, 'src/utils');
  files = renameOrMoveVfsNode(files, 'src/main_copy.py', 'src/utils/helper.py');
  assert.equal(files['src/main_copy.py'], undefined);
  assert.equal(files['src/utils/helper.py'].name, 'helper.py');

  files = deleteVfsNode(files, 'src/utils');
  assert.equal(files['src/utils'], undefined);
  assert.equal(files['src/utils/helper.py'], undefined);
  assert.ok(files['src/main.py']);
});

test('buildVfsTree orders folders before files alphabetically', () => {
  let files = createVfsFile({}, 'zeta.txt', 'z');
  files = createVfsFile(files, 'alpha/beta.js', 'console.log(1)');
  files = createVfsFile(files, 'apple.py', 'x = 1');

  const tree = buildVfsTree(files);
  assert.equal(tree[0].node.name, 'alpha');
  assert.equal(tree[0].node.type, 'folder');
  assert.equal(tree[1].node.name, 'apple.py');
  assert.equal(tree[2].node.name, 'zeta.txt');
});

test('resolveRelativeVfsPath resolves relative links and ignores external URLs', () => {
  assert.equal(resolveRelativeVfsPath('pages/about.html', '../styles/main.css'), 'styles/main.css');
  assert.equal(resolveRelativeVfsPath('index.html', './app.js?v=1'), 'app.js');
  assert.equal(resolveRelativeVfsPath('index.html', 'https://example.com/a.js'), null);
});

test('searchVfsContent finds matching lines across files', () => {
  let files = createVfsFile({}, 'a.py', 'def greet():\n    return "Paradox"');
  files = createVfsFile(files, 'b.js', 'const title = "Paradox Code";');
  const results = searchVfsContent(files, 'paradox');
  assert.equal(results.length, 2);
});
