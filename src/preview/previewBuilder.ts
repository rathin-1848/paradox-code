import {resolveRelativeVfsPath} from '../filesystem/vfs';
import type {VfsNode} from '../types/ide';
import {transpileTypeScript} from '../utils/tsCompiler';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.split('\n');
  const out: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        out.push(`<pre><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
        codeLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }
    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (line.startsWith('### ')) {
      out.push(`<h3>${escapeHtml(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      out.push(`<h2>${escapeHtml(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      out.push(`<h1>${escapeHtml(line.slice(2))}</h1>`);
    } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      out.push(`<li>${escapeHtml(line.trim().slice(2))}</li>`);
    } else if (!line.trim()) {
      out.push('<br />');
    } else {
      let formatted = escapeHtml(line);
      formatted = formatted.replace(/`([^`]+)`/g, '<code>$1</code>');
      formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      formatted = formatted.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      out.push(`<p>${formatted}</p>`);
    }
  }

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; max-width: 760px; margin: 2rem auto; padding: 0 1.25rem; color: #0f172a; background: #ffffff; }
  h1, h2, h3 { margin-top: 1.5rem; margin-bottom: 0.5rem; font-weight: 700; }
  pre { background: #0f172a; color: #f8fafc; padding: 1rem; border-radius: 8px; overflow-x: auto; }
  code { font-family: monospace; background: #f1f5f9; padding: 0.15rem 0.35rem; border-radius: 4px; }
  pre code { background: transparent; padding: 0; }
  li { margin-left: 1.25rem; }
</style>
</head>
<body>${out.join('\n')}</body>
</html>`;
}

export function buildConsoleBridgeScript(sessionToken: string): string {
  return `<script>
(function() {
  var TOKEN = ${JSON.stringify(sessionToken)};
  function serialize(args) {
    return Array.prototype.slice.call(args).map(function(arg) {
      if (typeof arg === 'string') return arg;
      try { return JSON.stringify(arg, null, 2); } catch (e) { return String(arg); }
    }).join(' ');
  }
  ['log', 'info', 'warn', 'error'].forEach(function(level) {
    var orig = console[level];
    console[level] = function() {
      try {
        window.parent.postMessage({ source: 'paradox-preview', token: TOKEN, level: level, message: serialize(arguments) }, '*');
      } catch (e) {}
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(ev) {
    window.parent.postMessage({ source: 'paradox-preview', token: TOKEN, level: 'error', message: (ev.message || 'Script error') + (ev.lineno ? ' (line ' + ev.lineno + ')' : '') }, '*');
  });
  window.addEventListener('unhandledrejection', function(ev) {
    window.parent.postMessage({ source: 'paradox-preview', token: TOKEN, level: 'error', message: 'Unhandled Promise Rejection: ' + String(ev.reason) }, '*');
  });
})();
</script>`;
}

export interface PreviewBuildResult {
  html: string;
  blobUrls: string[];
  entryFile: string;
}

export function buildSandboxedPreviewHtml(
  files: Record<string, VfsNode>,
  activeFilePath: string | null,
  sessionToken: string,
  createBlobUrl?: (content: string, mimeType: string) => string
): PreviewBuildResult {
  // Determine HTML entry file
  let entryPath = 'index.html';
  if (activeFilePath && activeFilePath.toLowerCase().endsWith('.md') && files[activeFilePath]) {
    return {
      html: renderMarkdownToHtml(files[activeFilePath].content),
      blobUrls: [],
      entryFile: activeFilePath,
    };
  }
  if (activeFilePath && activeFilePath.toLowerCase().endsWith('.html') && files[activeFilePath]) {
    entryPath = activeFilePath;
  } else if (!files['index.html']) {
    const firstHtml = Object.values(files).find(
      (f) => f.type === 'file' && f.path.toLowerCase().endsWith('.html')
    );
    if (firstHtml) {
      entryPath = firstHtml.path;
    } else {
      return {
        html: `<!doctype html><html><body style="font-family:system-ui;padding:2rem;color:#334155;"><h2>No HTML entry file found</h2><p>Create an <code>index.html</code> file in your project to preview a website.</p></body></html>`,
        blobUrls: [],
        entryFile: '',
      };
    }
  }

  const entryNode = files[entryPath];
  if (!entryNode) {
    return {
      html: '<!doctype html><html><body><p>Entry file missing.</p></body></html>',
      blobUrls: [],
      entryFile: entryPath,
    };
  }

  const blobUrls: string[] = [];
  let html = entryNode.content;

  const resolveAssetData = (rawRef: string): string | null => {
    const resolved = resolveRelativeVfsPath(entryPath, rawRef);
    if (!resolved || !files[resolved] || files[resolved].type !== 'file') return null;
    const asset = files[resolved];
    if (asset.isBinary && asset.content.startsWith('data:')) {
      return asset.content;
    }
    if (createBlobUrl) {
      const url = createBlobUrl(asset.content, asset.mimeType || 'application/octet-stream');
      blobUrls.push(url);
      return url;
    }
    return `data:${asset.mimeType || 'text/plain'};charset=utf-8,${encodeURIComponent(asset.content)}`;
  };

  // Inline local CSS <link rel="stylesheet" href="...">
  html = html.replace(
    /<link\b([^>]*?)href=["']([^"']+)["']([^>]*?)>/gi,
    (full, pre, href, post) => {
      const attrs = `${pre} ${post}`;
      if (!/rel=["']?stylesheet["']?/i.test(attrs)) return full;
      const resolved = resolveRelativeVfsPath(entryPath, href);
      if (!resolved || !files[resolved]) return full;
      let css = files[resolved].content;
      css = css.replace(/url\(["']?([^"')]+)["']?\)/gi, (uFull, urlPath) => {
        const assetUrl = resolveAssetData(urlPath);
        return assetUrl ? `url("${assetUrl}")` : uFull;
      });
      return `<style data-vfs-path="${resolved}">\n${css}\n</style>`;
    }
  );

  // Inline local JS/TS <script src="..."></script>
  html = html.replace(
    /<script\b([^>]*?)src=["']([^"']+)["']([^>]*)><\/script>/gi,
    (full, _pre, src) => {
      const resolved = resolveRelativeVfsPath(entryPath, src);
      if (!resolved || !files[resolved]) return full;
      let code = files[resolved].content;
      if (resolved.toLowerCase().endsWith('.ts') || resolved.toLowerCase().endsWith('.tsx')) {
        code = transpileTypeScript(code, resolved);
      }
      // Escape </script> inside inline script safely
      const safeCode = code.replace(/<\/script>/gi, '<\\/script>');
      return `<script data-vfs-path="${resolved}">\n${safeCode}\n</script>`;
    }
  );

  // Replace local <img src="..."> and <source src="...">
  html = html.replace(
    /(<(?:img|source|video|audio)\b[^>]*?\bsrc=["'])([^"']+)(["'][^>]*>)/gi,
    (full, prefix, src, suffix) => {
      const dataOrBlob = resolveAssetData(src);
      return dataOrBlob ? `${prefix}${dataOrBlob}${suffix}` : full;
    }
  );

  const bridge = buildConsoleBridgeScript(sessionToken);
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (match) => `${match}\n${bridge}`);
  } else {
    html = `${bridge}\n${html}`;
  }

  return {html, blobUrls, entryFile: entryPath};
}
