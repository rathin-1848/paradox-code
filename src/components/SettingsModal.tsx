import React, {useEffect, useRef, useState} from 'react';
import {AlertTriangle, Download, Trash2, Upload, X} from 'lucide-react';
import {exportFullBackupJson} from '../exporters/projectExporter';
import {estimateStorageUsage, listProjectsFromDb, saveProjectToDb} from '../storage/indexedDb';
import {useIdeStore} from '../stores/useIdeStore';
import {PROJECT_TEMPLATES} from '../templates/projectTemplates';
import {THEME_LIST} from '../themes/themes';
import type {EditorSettings, LanguageId, ProjectRecord, ThemeId} from '../types/ide';
import {ALL_LANGUAGES} from '../utils/languageUtils';

export const SettingsModal: React.FC = () => {
  const open = useIdeStore((s) => s.settingsOpen);
  const settings = useIdeStore((s) => s.settings);
  const updateSettings = useIdeStore((s) => s.updateSettings);
  const setModalState = useIdeStore((s) => s.setModalState);
  const clearAllProjects = useIdeStore((s) => s.clearAllProjects);
  const refreshProjects = useIdeStore((s) => s.refreshProjects);
  const addToast = useIdeStore((s) => s.addToast);

  const [storageStats, setStorageStats] = useState<{
    usedBytes: number;
    quotaBytes: number | null;
    projectCount: number;
  } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      void estimateStorageUsage().then(setStorageStats);
      setConfirmClear(false);
    }
  }, [open]);

  if (!open) return null;

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleBackup = async () => {
    const all = await listProjectsFromDb();
    exportFullBackupJson(all, settings);
    addToast({type: 'success', title: 'Workspace backup downloaded'});
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        projects?: ProjectRecord[];
        settings?: Partial<EditorSettings>;
      };
      if (parsed.settings) {
        await updateSettings(parsed.settings);
      }
      if (Array.isArray(parsed.projects)) {
        for (const p of parsed.projects) {
          if (p.id && p.files) {
            await saveProjectToDb(p);
          }
        }
      }
      await refreshProjects();
      const stats = await estimateStorageUsage();
      setStorageStats(stats);
      addToast({
        type: 'success',
        title: `Restored ${parsed.projects?.length ?? 0} project(s) from backup`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Invalid backup file',
        detail: err instanceof Error ? err.message : String(err),
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl text-slate-900 dark:text-slate-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold">IDE &amp; Editor Settings</h2>
          <button
            type="button"
            aria-label="Close Settings"
            onClick={() => setModalState('settingsOpen', false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-6 text-sm">
          {/* Appearance */}
          <section className="space-y-3">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Appearance &amp; Layout
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Color Theme
                </span>
                <select
                  value={settings.theme}
                  onChange={(e) => void updateSettings({theme: e.target.value as ThemeId})}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  {THEME_LIST.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Sidebar Position
                </span>
                <select
                  value={settings.sidebarPosition}
                  onChange={(e) =>
                    void updateSettings({sidebarPosition: e.target.value as 'left' | 'right'})
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="left">Left (Standard)</option>
                  <option value="right">Right</option>
                </select>
              </label>
            </div>
          </section>

          {/* Code Editor */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Code Editor
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Font Size ({settings.fontSize}px)
                </span>
                <input
                  type="range"
                  min={11}
                  max={22}
                  value={settings.fontSize}
                  onChange={(e) => void updateSettings({fontSize: Number(e.target.value)})}
                  className="mt-2 w-full accent-violet-600"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Line Height ({settings.lineHeight}px)
                </span>
                <input
                  type="range"
                  min={18}
                  max={32}
                  value={settings.lineHeight}
                  onChange={(e) => void updateSettings({lineHeight: Number(e.target.value)})}
                  className="mt-2 w-full accent-violet-600"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Tab Size
                </span>
                <select
                  value={settings.tabSize}
                  onChange={(e) => void updateSettings({tabSize: Number(e.target.value)})}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value={2}>2 spaces</option>
                  <option value={4}>4 spaces</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Font Family
                </span>
                <select
                  value={settings.fontFamily}
                  onChange={(e) => void updateSettings({fontFamily: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value='"JetBrains Mono", ui-monospace, monospace'>JetBrains Mono</option>
                  <option value='"Fira Code", ui-monospace, monospace'>Fira Code</option>
                  <option value='ui-monospace, SFMono-Regular, Menlo, monospace'>System Monospace</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Cursor Style
                </span>
                <select
                  value={settings.cursorStyle}
                  onChange={(e) =>
                    void updateSettings({
                      cursorStyle: e.target.value as EditorSettings['cursorStyle'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="line">Line</option>
                  <option value="block">Block</option>
                  <option value="underline">Underline</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Cursor Animation
                </span>
                <select
                  value={settings.cursorBlinking}
                  onChange={(e) =>
                    void updateSettings({
                      cursorBlinking: e.target.value as EditorSettings['cursorBlinking'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="smooth">Smooth</option>
                  <option value="blink">Blink</option>
                  <option value="phase">Phase</option>
                  <option value="expand">Expand</option>
                  <option value="solid">Solid</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settings.autoSave}
                  onChange={(e) => void updateSettings({autoSave: e.target.checked})}
                  className="accent-violet-600"
                />
                Auto-Save
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settings.wordWrap === 'on'}
                  onChange={(e) =>
                    void updateSettings({wordWrap: e.target.checked ? 'on' : 'off'})
                  }
                  className="accent-violet-600"
                />
                Word Wrap
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settings.minimap}
                  onChange={(e) => void updateSettings({minimap: e.target.checked})}
                  className="accent-violet-600"
                />
                Minimap
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settings.lineNumbers !== 'off'}
                  onChange={(e) =>
                    void updateSettings({lineNumbers: e.target.checked ? 'on' : 'off'})
                  }
                  className="accent-violet-600"
                />
                Line Numbers
              </label>
            </div>
          </section>

          {/* Terminal & Defaults */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Terminal &amp; Project Defaults
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Terminal Font Size ({settings.terminalFontSize}px)
                </span>
                <input
                  type="range"
                  min={11}
                  max={18}
                  value={settings.terminalFontSize}
                  onChange={(e) => void updateSettings({terminalFontSize: Number(e.target.value)})}
                  className="mt-2 w-full accent-violet-600"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Terminal Theme
                </span>
                <select
                  value={settings.terminalTheme}
                  onChange={(e) =>
                    void updateSettings({
                      terminalTheme: e.target.value as EditorSettings['terminalTheme'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  <option value="match">Match IDE Theme</option>
                  <option value="dark">Obsidian Dark</option>
                  <option value="light">Clean Light</option>
                  <option value="matrix">Phosphor Green</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Default Language
                </span>
                <select
                  value={settings.defaultLanguage}
                  onChange={(e) =>
                    void updateSettings({defaultLanguage: e.target.value as LanguageId})
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  {ALL_LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Default Project Template
                </span>
                <select
                  value={settings.defaultTemplateId}
                  onChange={(e) => void updateSettings({defaultTemplateId: e.target.value})}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                >
                  {PROJECT_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* Local IndexedDB Storage & Backup */}
          <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Local Browser Storage (IndexedDB)
            </h3>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Clearing your browser site data or cookies for this origin permanently deletes
                locally stored IndexedDB projects. Export backups or <code>.pcode</code> archives
                regularly.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-xs">
              <div className="tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">Projects stored:</span>{' '}
                <strong className="font-mono">{storageStats?.projectCount ?? 0}</strong>
                <span className="mx-2 text-slate-400">·</span>
                <span className="text-slate-500 dark:text-slate-400">Estimated usage:</span>{' '}
                <strong className="font-mono">
                  {storageStats ? formatBytes(storageStats.usedBytes) : '...'}
                </strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleBackup()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Backup JSON
                </button>
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Restore JSON
                </button>
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleRestore}
                  className="hidden"
                />
                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 px-3 py-1.5 font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Clear Storage
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      void clearAllProjects().then(() =>
                        estimateStorageUsage().then(setStorageStats)
                      );
                      setConfirmClear(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
                  >
                    Confirm Wipe
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={() => setModalState('settingsOpen', false)}
            className="rounded-lg bg-violet-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
