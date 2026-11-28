import JSZip from 'jszip';
import type {EditorSettings, PcodeManifest, ProjectRecord} from '../types/ide';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const bin = atob(base64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

export function downloadSingleFile(filename: string, content: string, isBinary = false, mimeType = 'text/plain') {
  if (isBinary && content.startsWith('data:')) {
    const bytes = dataUrlToUint8Array(content);
    triggerDownload(new Blob([bytes.buffer as ArrayBuffer], {type: mimeType}), filename);
  } else {
    triggerDownload(new Blob([content], {type: `${mimeType};charset=utf-8`}), filename);
  }
}

export async function exportFolderAsZip(project: ProjectRecord, folderPath: string) {
  const zip = new JSZip();
  const prefix = folderPath.endsWith('/') ? folderPath : `${folderPath}/`;
  for (const node of Object.values(project.files)) {
    if (node.type !== 'file') continue;
    if (node.path.startsWith(prefix)) {
      const rel = node.path.slice(prefix.length);
      if (node.isBinary && node.content.startsWith('data:')) {
        zip.file(rel, dataUrlToUint8Array(node.content));
      } else {
        zip.file(rel, node.content);
      }
    }
  }
  const blob = await zip.generateAsync({type: 'blob'});
  const safeName = folderPath.split('/').pop() || 'folder';
  triggerDownload(blob, `${safeName}.zip`);
}

export async function exportProjectAsZip(project: ProjectRecord) {
  const zip = new JSZip();
  for (const node of Object.values(project.files)) {
    if (node.type !== 'file') continue;
    if (node.isBinary && node.content.startsWith('data:')) {
      zip.file(node.path, dataUrlToUint8Array(node.content));
    } else {
      zip.file(node.path, node.content);
    }
  }
  const blob = await zip.generateAsync({type: 'blob'});
  const slug = project.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  triggerDownload(blob, `${slug || 'paradox-project'}.zip`);
}

export async function exportProjectAsPcode(
  project: ProjectRecord,
  editorPreferences?: EditorSettings
) {
  const zip = new JSZip();
  const manifest: PcodeManifest = {
    format: 'paradox-code-project',
    formatVersion: 1,
    exportedAt: Date.now(),
    project: {
      id: project.id,
      name: project.name,
      description: project.description,
      primaryLanguage: project.primaryLanguage,
      templateId: project.templateId,
      settings: project.settings,
      openTabs: project.openTabs,
      activeTab: project.activeTab,
    },
    editorPreferences,
  };
  zip.file('.paradox-manifest.json', JSON.stringify(manifest, null, 2));
  for (const node of Object.values(project.files)) {
    if (node.type !== 'file') continue;
    if (node.isBinary && node.content.startsWith('data:')) {
      zip.file(node.path, dataUrlToUint8Array(node.content));
    } else {
      zip.file(node.path, node.content);
    }
  }
  const blob = await zip.generateAsync({type: 'blob'});
  const slug = project.name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  triggerDownload(blob, `${slug || 'paradox-project'}.pcode`);
}

export function exportFullBackupJson(projects: ProjectRecord[], settings: EditorSettings) {
  const payload = {
    app: 'Paradox Code',
    exportedAt: new Date().toISOString(),
    settings,
    projects,
  };
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'}),
    `paradox-code-backup-${new Date().toISOString().slice(0, 10)}.json`
  );
}
