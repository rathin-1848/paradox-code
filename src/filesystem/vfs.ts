import type {VfsNode, VfsTreeItem} from '../types/ide';
import {detectLanguageFromPath, getMimeTypeFromPath} from '../utils/languageUtils';

export function normalizeVfsPath(rawPath: string): string {
  const replaced = rawPath.replace(/\\/g, '/').trim();
  const segments = replaced.split('/').filter((s) => s.length > 0 && s !== '.');
  const resolved: string[] = [];
  for (const seg of segments) {
    if (seg === '..') {
      throw new Error(`Unsafe path traversal detected: ${rawPath}`);
    }
    resolved.push(seg);
  }
  return resolved.join('/');
}

export function isValidVfsPath(rawPath: string): boolean {
  try {
    const normalized = normalizeVfsPath(rawPath);
    return normalized.length > 0 && !normalized.includes('\0');
  } catch {
    return false;
  }
}

export function getParentPath(path: string): string {
  const norm = normalizeVfsPath(path);
  const idx = norm.lastIndexOf('/');
  return idx === -1 ? '' : norm.slice(0, idx);
}

export function getBaseName(path: string): string {
  const norm = normalizeVfsPath(path);
  const idx = norm.lastIndexOf('/');
  return idx === -1 ? norm : norm.slice(idx + 1);
}

export function ensureParentFolders(
  files: Record<string, VfsNode>,
  filePath: string
): Record<string, VfsNode> {
  const next = {...files};
  const norm = normalizeVfsPath(filePath);
  const parts = norm.split('/');
  for (let i = 1; i < parts.length; i++) {
    const folderPath = parts.slice(0, i).join('/');
    if (!next[folderPath]) {
      next[folderPath] = {
        path: folderPath,
        name: parts[i - 1],
        type: 'folder',
        content: '',
        updatedAt: Date.now(),
      };
    }
  }
  return next;
}

export function createVfsFile(
  files: Record<string, VfsNode>,
  rawPath: string,
  content = '',
  options?: {isBinary?: boolean; mimeType?: string}
): Record<string, VfsNode> {
  const path = normalizeVfsPath(rawPath);
  if (!path) throw new Error('File path cannot be empty');
  const next = ensureParentFolders(files, path);
  next[path] = {
    path,
    name: getBaseName(path),
    type: 'file',
    content,
    isBinary: options?.isBinary ?? false,
    mimeType: options?.mimeType ?? getMimeTypeFromPath(path),
    language: detectLanguageFromPath(path),
    updatedAt: Date.now(),
  };
  return next;
}

export function createVfsFolder(
  files: Record<string, VfsNode>,
  rawPath: string
): Record<string, VfsNode> {
  const path = normalizeVfsPath(rawPath);
  if (!path) throw new Error('Folder path cannot be empty');
  const next = ensureParentFolders(files, `${path}/_placeholder`);
  if (!next[path]) {
    next[path] = {
      path,
      name: getBaseName(path),
      type: 'folder',
      content: '',
      updatedAt: Date.now(),
    };
  }
  return next;
}

export function deleteVfsNode(
  files: Record<string, VfsNode>,
  rawPath: string
): Record<string, VfsNode> {
  const target = normalizeVfsPath(rawPath);
  const next: Record<string, VfsNode> = {};
  for (const [key, node] of Object.entries(files)) {
    if (key === target || key.startsWith(`${target}/`)) {
      continue;
    }
    next[key] = node;
  }
  return next;
}

export function renameOrMoveVfsNode(
  files: Record<string, VfsNode>,
  oldRawPath: string,
  newRawPath: string
): Record<string, VfsNode> {
  const oldPath = normalizeVfsPath(oldRawPath);
  const newPath = normalizeVfsPath(newRawPath);
  if (!oldPath || !newPath) throw new Error('Invalid source or destination path');
  if (oldPath === newPath) return files;
  if (newPath.startsWith(`${oldPath}/`)) {
    throw new Error('Cannot move a folder into itself');
  }
  const sourceNode = files[oldPath];
  if (!sourceNode) throw new Error(`Path not found: ${oldPath}`);
  if (files[newPath]) throw new Error(`Destination already exists: ${newPath}`);

  let next: Record<string, VfsNode> = {};
  for (const [key, node] of Object.entries(files)) {
    if (key === oldPath) {
      next[newPath] = {
        ...node,
        path: newPath,
        name: getBaseName(newPath),
        language: node.type === 'file' ? detectLanguageFromPath(newPath) : undefined,
        mimeType: node.type === 'file' ? getMimeTypeFromPath(newPath) : undefined,
        updatedAt: Date.now(),
      };
    } else if (key.startsWith(`${oldPath}/`)) {
      const suffix = key.slice(oldPath.length + 1);
      const relocated = `${newPath}/${suffix}`;
      next[relocated] = {
        ...node,
        path: relocated,
        name: getBaseName(relocated),
        updatedAt: Date.now(),
      };
    } else {
      next[key] = node;
    }
  }
  next = ensureParentFolders(next, newPath);
  return next;
}

export function duplicateVfsFile(
  files: Record<string, VfsNode>,
  rawPath: string
): {files: Record<string, VfsNode>; newPath: string} {
  const path = normalizeVfsPath(rawPath);
  const node = files[path];
  if (!node || node.type !== 'file') {
    throw new Error(`File not found: ${path}`);
  }
  const parent = getParentPath(path);
  const base = getBaseName(path);
  const dotIdx = base.lastIndexOf('.');
  const stem = dotIdx > 0 ? base.slice(0, dotIdx) : base;
  const ext = dotIdx > 0 ? base.slice(dotIdx) : '';

  let counter = 1;
  let candidate = parent ? `${parent}/${stem}_copy${ext}` : `${stem}_copy${ext}`;
  while (files[candidate]) {
    counter++;
    candidate = parent ? `${parent}/${stem}_copy${counter}${ext}` : `${stem}_copy${counter}${ext}`;
  }

  return {
    files: createVfsFile(files, candidate, node.content, {
      isBinary: node.isBinary,
      mimeType: node.mimeType,
    }),
    newPath: candidate,
  };
}

export function buildVfsTree(files: Record<string, VfsNode>): VfsTreeItem[] {
  const itemMap = new Map<string, VfsTreeItem>();
  const roots: VfsTreeItem[] = [];

  const sortedPaths = Object.keys(files).sort((a, b) => a.localeCompare(b));
  for (const path of sortedPaths) {
    itemMap.set(path, {node: files[path], children: []});
  }

  for (const path of sortedPaths) {
    const item = itemMap.get(path)!;
    const parentPath = getParentPath(path);
    if (parentPath && itemMap.has(parentPath)) {
      itemMap.get(parentPath)!.children.push(item);
    } else {
      roots.push(item);
    }
  }

  const sortTree = (items: VfsTreeItem[]) => {
    items.sort((a, b) => {
      if (a.node.type !== b.node.type) {
        return a.node.type === 'folder' ? -1 : 1;
      }
      return a.node.name.localeCompare(b.node.name);
    });
    for (const child of items) {
      if (child.children.length > 0) sortTree(child.children);
    }
  };
  sortTree(roots);
  return roots;
}

export function resolveRelativeVfsPath(baseFilePath: string, relativeRef: string): string | null {
  const cleanRef = relativeRef.split('?')[0].split('#')[0].trim();
  if (
    !cleanRef ||
    cleanRef.startsWith('http://') ||
    cleanRef.startsWith('https://') ||
    cleanRef.startsWith('data:') ||
    cleanRef.startsWith('blob:')
  ) {
    return null;
  }

  const stripped = cleanRef.replace(/^\//, '');
  if (cleanRef.startsWith('/')) {
    try {
      return normalizeVfsPath(stripped);
    } catch {
      return null;
    }
  }

  const parent = getParentPath(baseFilePath);
  const baseSegments = parent ? parent.split('/') : [];
  for (const seg of cleanRef.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (baseSegments.length === 0) return null;
      baseSegments.pop();
    } else {
      baseSegments.push(seg);
    }
  }
  return baseSegments.join('/');
}

export function searchVfsContent(
  files: Record<string, VfsNode>,
  query: string
): Array<{path: string; line: number; preview: string}> {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];
  const matches: Array<{path: string; line: number; preview: string}> = [];
  for (const node of Object.values(files)) {
    if (node.type !== 'file' || node.isBinary) continue;
    const lines = node.content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].toLowerCase().includes(trimmed)) {
        matches.push({
          path: node.path,
          line: i + 1,
          preview: lines[i].trim().slice(0, 140),
        });
        if (matches.length >= 200) return matches;
      }
    }
  }
  return matches;
}
