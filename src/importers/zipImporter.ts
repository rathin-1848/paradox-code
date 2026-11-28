import JSZip from 'jszip';
import {createVfsFile, normalizeVfsPath} from '../filesystem/vfs';
import type {PcodeManifest, ProjectRecord, VfsNode} from '../types/ide';
import {detectLanguageFromPath, getMimeTypeFromPath} from '../utils/languageUtils';

export const ZIP_MAX_FILES = 500;
export const ZIP_MAX_TOTAL_BYTES = 25 * 1024 * 1024; // 25 MB uncompressed cap
export const ZIP_MAX_SINGLE_FILE_BYTES = 5 * 1024 * 1024; // 5 MB single file cap

const BINARY_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.woff',
  '.woff2',
  '.ttf',
  '.sqlite',
  '.db',
];

export function isBinaryExtension(path: string): boolean {
  const lower = path.toLowerCase();
  return BINARY_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function validateZipEntryMeta(
  rawName: string,
  uncompressedSize: number,
  runningTotalBytes: number,
  runningFileCount: number
): string {
  if (runningFileCount + 1 > ZIP_MAX_FILES) {
    throw new Error(`Archive exceeds maximum allowed file count (${ZIP_MAX_FILES}).`);
  }
  if (uncompressedSize > ZIP_MAX_SINGLE_FILE_BYTES) {
    throw new Error(
      `File "${rawName}" exceeds maximum allowed file size (${ZIP_MAX_SINGLE_FILE_BYTES / (1024 * 1024)} MB).`
    );
  }
  if (runningTotalBytes + uncompressedSize > ZIP_MAX_TOTAL_BYTES) {
    throw new Error(
      `Archive exceeds safe uncompressed limit (${ZIP_MAX_TOTAL_BYTES / (1024 * 1024)} MB) — possible ZIP bomb.`
    );
  }
  return normalizeVfsPath(rawName);
}

function uint8ToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

export async function importArchiveToProject(
  file: File
): Promise<{project: ProjectRecord; editorPreferences?: PcodeManifest['editorPreferences']}> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);

  let files: Record<string, VfsNode> = {};
  let manifest: PcodeManifest | null = null;
  let totalBytes = 0;
  let fileCount = 0;

  const entries = Object.values(zip.files);

  // Strip shared single root folder if importing a standard GitHub/folder ZIP
  const nonDirNames = entries.filter((e) => !e.dir).map((e) => e.name.replace(/\\/g, '/'));
  let stripPrefix = '';
  const hasPcodeManifest = nonDirNames.some((n) => n === '.paradox-manifest.json');
  if (!hasPcodeManifest && nonDirNames.length > 0) {
    const firstParts = nonDirNames[0].split('/');
    if (firstParts.length > 1) {
      const candidate = `${firstParts[0]}/`;
      if (nonDirNames.every((n) => n.startsWith(candidate))) {
        stripPrefix = candidate;
      }
    }
  }

  for (const entry of entries) {
    if (entry.dir) continue;
    let relName = entry.name.replace(/\\/g, '/');
    if (stripPrefix && relName.startsWith(stripPrefix)) {
      relName = relName.slice(stripPrefix.length);
    }
    if (!relName) continue;

    // Inspect uncompressed bytes safely
    const bytes = await entry.async('uint8array');
    const cleanPath = validateZipEntryMeta(relName, bytes.byteLength, totalBytes, fileCount);
    totalBytes += bytes.byteLength;
    fileCount++;

    if (cleanPath === '.paradox-manifest.json') {
      try {
        const text = new TextDecoder().decode(bytes);
        const parsed = JSON.parse(text) as PcodeManifest;
        if (parsed.format === 'paradox-code-project') {
          manifest = parsed;
        }
      } catch {
        // Ignore malformed manifest and import files normally
      }
      continue;
    }

    if (isBinaryExtension(cleanPath)) {
      const mimeType = getMimeTypeFromPath(cleanPath);
      files = createVfsFile(files, cleanPath, uint8ToDataUrl(bytes, mimeType), {
        isBinary: true,
        mimeType,
      });
    } else {
      const text = new TextDecoder().decode(bytes);
      files = createVfsFile(files, cleanPath, text);
    }
  }

  const allFiles = Object.values(files).filter((n) => n.type === 'file');
  if (allFiles.length === 0) {
    throw new Error('The archive contains no importable files.');
  }

  const baseName = file.name.replace(/\.(zip|pcode)$/i, '') || 'Imported Project';
  const primaryLang =
    manifest?.project.primaryLanguage ??
    detectLanguageFromPath(allFiles[0].path);

  const now = Date.now();
  const project: ProjectRecord = {
    id: `proj_${now}_${Math.random().toString(36).slice(2, 7)}`,
    name: manifest?.project.name || baseName,
    description: manifest?.project.description || `Imported from ${file.name}`,
    primaryLanguage: primaryLang,
    templateId: manifest?.project.templateId,
    createdAt: now,
    updatedAt: now,
    files,
    openTabs:
      manifest?.project.openTabs?.filter((p) => Boolean(files[p])) ??
      [allFiles[0].path],
    activeTab:
      manifest?.project.activeTab && files[manifest.project.activeTab]
        ? manifest.project.activeTab
        : allFiles[0].path,
    settings: manifest?.project.settings ?? {
      entryFile: allFiles[0].path,
      defaultLanguage: primaryLang,
      previewAutoRefresh: true,
      pythonPackages: [],
    },
  };

  return {project, editorPreferences: manifest?.editorPreferences};
}
