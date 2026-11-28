import React, {useEffect, useRef} from 'react';
import Editor, {type OnMount} from '@monaco-editor/react';
import {Columns2, Sparkles, X} from 'lucide-react';
import {FileIcon} from '../components/FileIcon';
import {useIdeStore} from '../stores/useIdeStore';
import {detectLanguageFromPath, LANGUAGES} from '../utils/languageUtils';
import {ensureMonacoConfigured, monaco} from './monacoSetup';

ensureMonacoConfigured();

export const CodeEditorPane: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const dirtyFiles = useIdeStore((s) => s.dirtyFiles);
  const settings = useIdeStore((s) => s.settings);
  const problems = useIdeStore((s) => s.problems);
  const splitFilePath = useIdeStore((s) => s.splitFilePath);
  const revealLineRequest = useIdeStore((s) => s.revealLineRequest);

  const setActiveTab = useIdeStore((s) => s.setActiveTab);
  const closeFileTab = useIdeStore((s) => s.closeFileTab);
  const setSplitFilePath = useIdeStore((s) => s.setSplitFilePath);
  const updateFileContent = useIdeStore((s) => s.updateFileContent);
  const setCursorPosition = useIdeStore((s) => s.setCursorPosition);
  const formatActiveDocument = useIdeStore((s) => s.formatActiveDocument);
  const createFile = useIdeStore((s) => s.createFile);

  const primaryEditorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  const activePath = activeProject?.activeTab ?? null;
  const activeNode = activePath && activeProject ? activeProject.files[activePath] : null;
  const splitNode =
    splitFilePath && activeProject ? activeProject.files[splitFilePath] : null;

  // Sync problem markers into Monaco editor model
  useEffect(() => {
    const editor = primaryEditorRef.current;
    if (!editor || !activePath) return;
    const model = editor.getModel();
    if (!model) return;
    const fileMarkers = problems
      .filter((p) => p.filePath === activePath)
      .map((p) => ({
        startLineNumber: p.line,
        startColumn: p.column,
        endLineNumber: p.endLine ?? p.line,
        endColumn: p.endColumn ?? p.column + 1,
        message: p.explanation ? `${p.message}\nTip: ${p.explanation}` : p.message,
        severity:
          p.severity === 'error'
            ? monaco.MarkerSeverity.Error
            : p.severity === 'warning'
              ? monaco.MarkerSeverity.Warning
              : monaco.MarkerSeverity.Info,
        source: p.source,
      }));
    monaco.editor.setModelMarkers(model, 'paradox-analyzer', fileMarkers);
  }, [problems, activePath]);

  // Jump to requested line
  useEffect(() => {
    if (!revealLineRequest || !primaryEditorRef.current) return;
    if (revealLineRequest.filePath === activePath) {
      primaryEditorRef.current.revealLineInCenter(revealLineRequest.line);
      primaryEditorRef.current.setPosition({
        lineNumber: revealLineRequest.line,
        column: 1,
      });
      primaryEditorRef.current.focus();
    }
  }, [revealLineRequest, activePath]);

  if (!activeProject) return null;

  const handlePrimaryMount: OnMount = (editor) => {
    primaryEditorRef.current = editor;
    editor.onDidChangeCursorPosition((e) => {
      setCursorPosition(e.position.lineNumber, e.position.column);
    });
  };

  const renderBinaryNotice = (node: NonNullable<typeof activeNode>) => {
    if (node.mimeType?.startsWith('image/') && node.content.startsWith('data:')) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-auto bg-slate-950/30">
          <img
            src={node.content}
            alt={node.name}
            referrerPolicy="no-referrer"
            className="max-w-full max-h-[65vh] rounded-lg border border-slate-700"
          />
          <p className="mt-3 text-xs text-slate-400">
            {node.path} · {node.mimeType}
          </p>
        </div>
      );
    }
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-400">
        <p className="font-semibold text-slate-200">{node.name}</p>
        <p className="mt-1">Binary asset ({node.mimeType || 'application/octet-stream'})</p>
      </div>
    );
  };

  const renderMonacoOptions = (): monaco.editor.IStandaloneEditorConstructionOptions => ({
    fontFamily: settings.fontFamily,
    fontSize: settings.fontSize,
    lineHeight: settings.lineHeight,
    tabSize: settings.tabSize,
    wordWrap: settings.wordWrap,
    minimap: {enabled: settings.minimap},
    cursorStyle: settings.cursorStyle,
    cursorBlinking: settings.cursorBlinking,
    lineNumbers: settings.lineNumbers,
    automaticLayout: true,
    autoClosingBrackets: 'always',
    autoIndent: 'full',
    folding: true,
    matchBrackets: 'always',
    multiCursorModifier: 'alt',
    scrollBeyondLastLine: false,
    padding: {top: 10, bottom: 12},
  });

  return (
    <div className="flex flex-col flex-1 min-w-0 min-h-0">
      {/* Editor Tab Strip */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950/70">
        <div className="flex items-center overflow-x-auto no-scrollbar">
          {activeProject.openTabs.map((tabPath) => {
            const node = activeProject.files[tabPath];
            if (!node) return null;
            const isSelected = tabPath === activePath;
            const isDirty = Boolean(dirtyFiles[tabPath]);

            return (
              <div
                key={tabPath}
                className={`group flex items-center gap-1.5 border-r border-slate-200 dark:border-slate-800 px-3 py-2 text-xs whitespace-nowrap shrink-0 transition-colors ${
                  isSelected
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white font-medium border-t-2 border-t-violet-500'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveTab(tabPath)}
                  className="flex items-center gap-1.5"
                >
                  <FileIcon path={tabPath} className="w-3.5 h-3.5" />
                  <span>{node.name}</span>
                  {isDirty && (
                    <span
                      title="Unsaved changes"
                      className="text-violet-500 font-bold"
                    >
                      *
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  aria-label={`Close ${node.name}`}
                  onClick={() => closeFileTab(tabPath)}
                  className="ml-1 p-0.5 rounded opacity-60 hover:opacity-100 hover:bg-slate-200 dark:hover:bg-slate-800"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Editor quick toolbar */}
        {activeNode && !activeNode.isBinary && (
          <div className="flex items-center gap-1 px-2 shrink-0">
            <button
              type="button"
              title="Format Document (Shift+Alt+F)"
              aria-label="Format Document"
              onClick={() => void formatActiveDocument()}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <Sparkles className="w-3 h-3 text-violet-500" aria-hidden="true" />
              Format
            </button>
            <button
              type="button"
              title={splitFilePath ? 'Close Split Editor' : 'Split Active File'}
              aria-label="Toggle Split Editor"
              onClick={() => setSplitFilePath(splitFilePath ? null : activeNode.path)}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                splitFilePath
                  ? 'bg-violet-600/20 text-violet-600 dark:text-violet-300'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Columns2 className="w-3 h-3" aria-hidden="true" />
              Split
            </button>
          </div>
        )}
      </div>

      {/* Editor Surface */}
      {!activeNode ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <p className="font-display text-base font-semibold text-slate-700 dark:text-slate-200">
            No file open in editor
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Select a file from the Explorer, press Ctrl+P to quick-open, or create a new file.
          </p>
          <button
            type="button"
            onClick={() => createFile('untitled.py', 'print("Hello, Paradox Code!")\n')}
            className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            New Python File
          </button>
        </div>
      ) : (
        <div className="flex-1 flex min-h-0 min-w-0">
          {/* Primary Editor */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col">
            {activeNode.isBinary ? (
              renderBinaryNotice(activeNode)
            ) : (
              <Editor
                height="100%"
                path={activeNode.path}
                language={
                  LANGUAGES[activeNode.language ?? detectLanguageFromPath(activeNode.path)].monacoId
                }
                value={activeNode.content}
                theme={settings.theme}
                onChange={(val) => updateFileContent(activeNode.path, val ?? '')}
                onMount={handlePrimaryMount}
                options={renderMonacoOptions()}
              />
            )}
          </div>

          {/* Split Editor */}
          {splitNode && (
            <div className="flex-1 min-w-0 min-h-0 flex flex-col border-l border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between px-3 py-1 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 text-[11px]">
                <span className="font-medium truncate">Split: {splitNode.path}</span>
                <button
                  type="button"
                  aria-label="Close split pane"
                  onClick={() => setSplitFilePath(null)}
                  className="p-0.5 text-slate-400 hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
              {splitNode.isBinary ? (
                renderBinaryNotice(splitNode)
              ) : (
                <Editor
                  height="100%"
                  path={`split://${splitNode.path}`}
                  language={
                    LANGUAGES[splitNode.language ?? detectLanguageFromPath(splitNode.path)].monacoId
                  }
                  value={splitNode.content}
                  theme={settings.theme}
                  onChange={(val) => updateFileContent(splitNode.path, val ?? '')}
                  options={renderMonacoOptions()}
                />
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
