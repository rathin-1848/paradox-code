import {openDB, type DBSchema, type IDBPDatabase} from 'idb';
import type {EditorSettings, ExecutionRecord, ProjectRecord} from '../types/ide';

interface ParadoxCodeDB extends DBSchema {
  projects: {
    key: string;
    value: ProjectRecord;
    indexes: {'by-updatedAt': number};
  };
  preferences: {
    key: string;
    value: unknown;
  };
  executionHistory: {
    key: string;
    value: ExecutionRecord;
    indexes: {'by-timestamp': number};
  };
}

const DB_NAME = 'paradox-code-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<ParadoxCodeDB>> | null = null;

function getDb(): Promise<IDBPDatabase<ParadoxCodeDB>> {
  if (!dbPromise) {
    dbPromise = openDB<ParadoxCodeDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('projects')) {
          const projectStore = db.createObjectStore('projects', {keyPath: 'id'});
          projectStore.createIndex('by-updatedAt', 'updatedAt');
        }
        if (!db.objectStoreNames.contains('preferences')) {
          db.createObjectStore('preferences');
        }
        if (!db.objectStoreNames.contains('executionHistory')) {
          const histStore = db.createObjectStore('executionHistory', {keyPath: 'id'});
          histStore.createIndex('by-timestamp', 'timestamp');
        }
      },
    });
  }
  return dbPromise;
}

export const DEFAULT_EDITOR_SETTINGS: EditorSettings = {
  theme: 'paradox-dark',
  fontFamily: '"JetBrains Mono", ui-monospace, monospace',
  fontSize: 14,
  lineHeight: 22,
  tabSize: 2,
  autoSave: true,
  wordWrap: 'off',
  minimap: true,
  cursorStyle: 'line',
  cursorBlinking: 'smooth',
  lineNumbers: 'on',
  terminalFontSize: 13,
  terminalTheme: 'match',
  sidebarPosition: 'left',
  defaultLanguage: 'python',
  defaultTemplateId: 'python-hello',
};

export async function listProjectsFromDb(): Promise<ProjectRecord[]> {
  const db = await getDb();
  const all = await db.getAll('projects');
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProjectFromDb(id: string): Promise<ProjectRecord | undefined> {
  const db = await getDb();
  return db.get('projects', id);
}

export async function saveProjectToDb(project: ProjectRecord): Promise<void> {
  const db = await getDb();
  await db.put('projects', project);
}

export async function deleteProjectFromDb(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('projects', id);
}

export async function loadEditorSettingsFromDb(): Promise<EditorSettings> {
  const db = await getDb();
  const saved = await db.get('preferences', 'editorSettings');
  return {
    ...DEFAULT_EDITOR_SETTINGS,
    ...(typeof saved === 'object' && saved !== null ? (saved as Partial<EditorSettings>) : {}),
  };
}

export async function saveEditorSettingsToDb(settings: EditorSettings): Promise<void> {
  const db = await getDb();
  await db.put('preferences', settings, 'editorSettings');
}

export async function saveTerminalHistoryToDb(history: string[]): Promise<void> {
  const db = await getDb();
  await db.put('preferences', history.slice(-200), 'terminalHistory');
}

export async function loadTerminalHistoryFromDb(): Promise<string[]> {
  const db = await getDb();
  const saved = await db.get('preferences', 'terminalHistory');
  return Array.isArray(saved) ? (saved as string[]) : [];
}

export async function appendExecutionHistoryToDb(record: ExecutionRecord): Promise<void> {
  const db = await getDb();
  await db.put('executionHistory', record);
  const all = await db.getAll('executionHistory');
  if (all.length > 100) {
    const sorted = all.sort((a, b) => a.timestamp - b.timestamp);
    const toRemove = sorted.slice(0, all.length - 100);
    const tx = db.transaction('executionHistory', 'readwrite');
    for (const item of toRemove) {
      await tx.store.delete(item.id);
    }
    await tx.done;
  }
}

export async function loadExecutionHistoryFromDb(): Promise<ExecutionRecord[]> {
  const db = await getDb();
  const all = await db.getAll('executionHistory');
  return all.sort((a, b) => b.timestamp - a.timestamp);
}

export async function clearExecutionHistoryDb(): Promise<void> {
  const db = await getDb();
  await db.clear('executionHistory');
}

export async function clearAllLocalDataDb(): Promise<void> {
  const db = await getDb();
  await db.clear('projects');
  await db.clear('executionHistory');
}

export async function estimateStorageUsage(): Promise<{
  usedBytes: number;
  quotaBytes: number | null;
  projectCount: number;
}> {
  const projects = await listProjectsFromDb();
  const serializedSize = new Blob([JSON.stringify(projects)]).size;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      return {
        usedBytes: est.usage ?? serializedSize,
        quotaBytes: est.quota ?? null,
        projectCount: projects.length,
      };
    } catch {
      // Fallback below
    }
  }
  return {
    usedBytes: serializedSize,
    quotaBytes: null,
    projectCount: projects.length,
  };
}
