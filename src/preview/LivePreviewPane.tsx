import React, {useEffect, useMemo, useState} from 'react';
import {
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  Smartphone,
  Tablet,
  Trash2,
  X,
} from 'lucide-react';
import {buildSandboxedPreviewHtml} from './previewBuilder';
import {useIdeStore} from '../stores/useIdeStore';
import type {ViewportPreset} from '../types/ide';

export const LivePreviewPane: React.FC = () => {
  const activeProject = useIdeStore((s) => s.activeProject);
  const previewRefreshNonce = useIdeStore((s) => s.previewRefreshNonce);
  const triggerPreviewRefresh = useIdeStore((s) => s.triggerPreviewRefresh);
  const previewConsole = useIdeStore((s) => s.previewConsole);
  const appendPreviewConsole = useIdeStore((s) => s.appendPreviewConsole);
  const clearPreviewConsole = useIdeStore((s) => s.clearPreviewConsole);
  const setRightPane = useIdeStore((s) => s.setRightPane);

  const [viewport, setViewport] = useState<ViewportPreset>('desktop');
  const [customWidth, setCustomWidth] = useState(800);
  const [customHeight, setCustomHeight] = useState(600);
  const [zoom, setZoom] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);
  const [showConsole, setShowConsole] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const sessionToken = useMemo(
    () => `preview_${Math.random().toString(36).slice(2, 10)}`,
    []
  );

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      const data = ev.data;
      if (
        data &&
        typeof data === 'object' &&
        data.source === 'paradox-preview' &&
        data.token === sessionToken
      ) {
        appendPreviewConsole({
          level: data.level || 'log',
          message: String(data.message ?? ''),
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [sessionToken, appendPreviewConsole]);

  const built = useMemo(() => {
    if (!activeProject) return {html: '', blobUrls: [], entryFile: ''};
    return buildSandboxedPreviewHtml(
      activeProject.files,
      activeProject.activeTab,
      sessionToken,
      (content, mime) => URL.createObjectURL(new Blob([content], {type: mime}))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeProject?.id,
    activeProject?.activeTab,
    autoRefresh ? activeProject?.files : null,
    previewRefreshNonce,
    sessionToken,
  ]);

  useEffect(() => {
    return () => {
      for (const url of built.blobUrls) {
        URL.revokeObjectURL(url);
      }
    };
  }, [built.blobUrls]);

  if (!activeProject) return null;

  const frameStyle: React.CSSProperties =
    viewport === 'desktop'
      ? {width: '100%', height: '100%'}
      : viewport === 'tablet'
        ? {width: '768px', height: '100%'}
        : viewport === 'mobile'
          ? {width: '390px', height: '100%'}
          : {width: `${customWidth}px`, height: `${customHeight}px`};

  return (
    <div
      className={`${
        fullscreen
          ? 'fixed inset-0 z-40'
          : 'w-[42%] min-w-[320px] max-w-[680px] border-l border-slate-200 dark:border-slate-800'
      } flex flex-col bg-white dark:bg-slate-900`}
    >
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
            Live Preview {built.entryFile ? `· ${built.entryFile}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Desktop Viewport"
            aria-label="Desktop Viewport"
            onClick={() => setViewport('desktop')}
            className={`p-1 rounded ${
              viewport === 'desktop' ? 'bg-violet-600 text-white' : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Tablet Viewport (768px)"
            aria-label="Tablet Viewport"
            onClick={() => setViewport('tablet')}
            className={`p-1 rounded ${
              viewport === 'tablet' ? 'bg-violet-600 text-white' : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Mobile Viewport (390px)"
            aria-label="Mobile Viewport"
            onClick={() => setViewport('mobile')}
            className={`p-1 rounded ${
              viewport === 'mobile' ? 'bg-violet-600 text-white' : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewport('custom')}
            className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${
              viewport === 'custom' ? 'bg-violet-600 text-white' : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            Custom
          </button>

          <select
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Preview zoom"
            className="ml-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-1 py-0.5 text-[11px]"
          >
            {[50, 75, 100, 125, 150].map((z) => (
              <option key={z} value={z}>
                {z}%
              </option>
            ))}
          </select>

          <label className="ml-1 inline-flex items-center gap-1 text-[11px] text-slate-500 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-violet-600"
            />
            Auto
          </label>

          <button
            type="button"
            title="Refresh Preview"
            aria-label="Refresh Preview"
            onClick={() => triggerPreviewRefresh()}
            className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
            aria-label={fullscreen ? 'Exit Fullscreen Preview' : 'Fullscreen Preview'}
            onClick={() => setFullscreen((f) => !f)}
            className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            {fullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            title="Close Preview"
            aria-label="Close Live Preview"
            onClick={() => {
              setFullscreen(false);
              setRightPane('none');
            }}
            className="p-1 rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {viewport === 'custom' && (
        <div className="flex items-center gap-2 px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 text-[11px] bg-slate-50 dark:bg-slate-900">
          <span>W:</span>
          <input
            type="number"
            min={240}
            max={1920}
            value={customWidth}
            onChange={(e) => setCustomWidth(Number(e.target.value) || 390)}
            className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 py-0.5"
          />
          <span>H:</span>
          <input
            type="number"
            min={240}
            max={1440}
            value={customHeight}
            onChange={(e) => setCustomHeight(Number(e.target.value) || 600)}
            className="w-16 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 py-0.5"
          />
        </div>
      )}

      {/* Sandboxed Iframe Stage */}
      <div className="flex-1 min-h-0 overflow-auto bg-slate-200 dark:bg-slate-950 flex justify-center p-2">
        <div
          style={{
            ...frameStyle,
            transform: zoom !== 100 ? `scale(${zoom / 100})` : undefined,
            transformOrigin: 'top center',
          }}
          className="bg-white shadow-md rounded overflow-hidden border border-slate-300 dark:border-slate-800 shrink-0"
        >
          <iframe
            key={`${previewRefreshNonce}-${built.entryFile}`}
            title="Paradox Sandboxed Live Preview"
            sandbox="allow-scripts"
            srcDoc={built.html}
            className="w-full h-full border-0 bg-white"
          />
        </div>
      </div>

      {/* Sandboxed Console Output Drawer */}
      <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <div className="flex items-center justify-between px-3 py-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setShowConsole((s) => !s)}
            className="font-semibold text-slate-700 dark:text-slate-300"
          >
            Preview Console ({previewConsole.length})
          </button>
          <button
            type="button"
            aria-label="Clear preview console"
            onClick={clearPreviewConsole}
            className="p-0.5 text-slate-400 hover:text-slate-200"
          >
            <Trash2 className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
        {showConsole && (
          <div className="max-h-32 overflow-y-auto px-3 pb-2 space-y-1 font-mono text-[11px]">
            {previewConsole.length === 0 ? (
              <p className="text-slate-400">Console output from preview appears here.</p>
            ) : (
              previewConsole.map((entry) => (
                <div
                  key={entry.id}
                  className={
                    entry.level === 'error'
                      ? 'text-red-500'
                      : entry.level === 'warn'
                        ? 'text-amber-500'
                        : 'text-slate-700 dark:text-slate-300'
                  }
                >
                  [{entry.level}] {entry.message}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
