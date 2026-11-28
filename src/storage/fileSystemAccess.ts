import {createVfsFile} from '../filesystem/vfs';
import type {ProjectRecord, VfsNode} from '../types/ide';
import {detectLanguageFromPath, getMimeTypeFromPath} from '../utils/languageUtils';
import {isBinaryExtension} from '../importers/zipImporter';

interface FileSystemDirectoryHandleLike {
  name: string;
  entries(): AsyncIterableIterator<[string, FileSystemHandleLike]>;
  getDirectoryHandle(name: string, options?: {create?: boolean}): Promise<FileSystemDirectoryHandleLike>;
  getFileHandle(name: string, options?: {create?: boolean}): Promise<FileSystemFileHandleLike>;
}

interface FileSystemFileHandleLike {
  kind: 'file';
  name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<{
    write(data: string | Uint8Array): Promise<void>;
    close(): Promise<void>;
  }>;
}

interface FileSystemHandleLike {
  kind: 'file' | 'directory';
  name: string;
}

const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '__pycache__']);

export function isFileSystemAccessSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'showDirectoryPicker' in window &&
    window.self === window.top
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function traverseDirectoryHandle(
  dirHandle: FileSystemDirectoryHandleLike,
  prefix: string,
  acc: Record<string, VfsNode>,
  counter: {files: number; bytes: number}
): Promise<Record<string, VfsNode>> {
  let next = acc;
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === 'directory') {
      if (IGNORED_DIRS.has(name)) continue;
      next = await traverseDirectoryHandle(
        handle as unknown as FileSystemDirectoryHandleLike,
        prefix ? `${prefix}/${name}` : name,
        next,
        counter
      );
    } else if (handle.kind === 'file') {
      if (counter.files >= 300) break;
      const fileHandle = handle as unknown as FileSystemFileHandleLike;
      const file = await fileHandle.getFile();
      if (file.size > 3 * 1024 * 1024 || counter.bytes + file.size > 20 * 1024 * 1024) {
        continue;
      }
      counter.files++;
      counter.bytes += file.size;
      const relPath = prefix ? `${prefix}/${name}` : name;
      if (isBinaryExtension(relPath)) {
        const dataUrl = await readFileAsDataUrl(file);
        next = createVfsFile(next, relPath, dataUrl, {
          isBinary: true,
          mimeType: getMimeTypeFromPath(relPath),
        });
      } else {
        const text = await file.text();
        next = createVfsFile(next, relPath, text);
      }
    }
  }
  return next;
}

export async function openLocalFolderAsProject(): Promise<ProjectRecord> {
  const picker = (window as unknown as {
    showDirectoryPicker?: (opts?: {mode?: 'read' | 'readwrite'}) => Promise<FileSystemDirectoryHandleLike>;
  }).showDirectoryPicker;

  if (!picker) {
    throw new Error(
      'File System Access API is unavailable in this browser or embedded frame. Use "Import Folder" or "Import ZIP" instead.'
    );
  }

  const dirHandle = await picker({mode: 'read'});
  const files = await traverseDirectoryHandle(dirHandle, '', {}, {files: 0, bytes: 0});
  const fileEntries = Object.values(files).filter((n) => n.type === 'file');
  if (fileEntries.length === 0) {
    throw new Error('Selected folder contains no supported files.');
  }

  const primaryLanguage = detectLanguageFromPath(fileEntries[0].path);
  const now = Date.now();
  return {
    id: `proj_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: dirHandle.name || 'Local Folder',
    description: `Opened from local directory "${dirHandle.name}"`,
    primaryLanguage,
    createdAt: now,
    updatedAt: now,
    files,
    openTabs: [fileEntries[0].path],
    activeTab: fileEntries[0].path,
    settings: {
      entryFile: fileEntries[0].path,
      defaultLanguage: primaryLanguage,
      previewAutoRefresh: true,
      pythonPackages: [],
    },
  };
}

export async function saveProjectToLocalFolder(project: ProjectRecord): Promise<number> {
  const picker = (window as unknown as {
    showDirectoryPicker?: (opts?: {mode?: 'read' | 'readwrite'}) => Promise<FileSystemDirectoryHandleLike>;
  }).showDirectoryPicker;

  if (!picker) {
    throw new Error(
      'Direct folder saving requires the File System Access API (Chrome/Edge top-level window). Use "Export ZIP" or "Export .pcode" instead.'
    );
  }

  const root = await picker({mode: 'readwrite'});
  let written = 0;

  for (const node of Object.values(project.files)) {
    if (node.type !== 'file') continue;
    const parts = node.path.split('/');
    let currentDir = root;
    for (let i = 0; i < parts.length - 1; i++) {
      currentDir = await currentDir.getDirectoryHandle(parts[i], {create: true});
    }
    const fileHandle = await currentDir.getFileHandle(parts[parts.length - 1], {create: true});
    const writable = await fileHandle.createWritable();
    if (node.isBinary && node.content.startsWith('data:')) {
      const base64 = node.content.split(',')[1] ?? '';
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      await writable.write(bytes);
    } else {
      await writable.write(node.content);
    }
    await writable.close();
    written++;
  }
  return written;
}

export async function importFileListToVfs(
  existingFiles: Record<string, VfsNode>,
  fileList: FileList,
  stripRootFolder = false
): Promise<{files: Record<string, VfsNode>; importedPaths: string[]}> {
  let next = {...existingFiles};
  const importedPaths: string[] = [];

  for (const file of Array.from(fileList)) {
    if (file.size > 5 * 1024 * 1024) continue;
    let relPath = (file as File & {webkitRelativePath?: string}).webkitRelativePath || file.name;
    relPath = relPath.replace(/\\/g, '/');
    if (stripRootFolder && relPath.includes('/')) {
      relPath = relPath.slice(relPath.indexOf('/') + 1);
    }
    if (!relPath) continue;

    if (isBinaryExtension(relPath)) {
      const dataUrl = await readFileAsDataUrl(file);
      next = createVfsFile(next, relPath, dataUrl, {
        isBinary: true,
        mimeType: getMimeTypeFromPath(relPath),
      });
    } else {
      const text = await file.text();
      next = createVfsFile(next, relPath, text);
    }
    importedPaths.push(relPath);
  }
  return {files: next, importedPaths};
}
