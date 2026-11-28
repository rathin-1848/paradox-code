import React, {useEffect, useRef, useState} from 'react';
import {Terminal as XTerm} from '@xterm/xterm';
import {FitAddon} from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import {Copy, Plus, Trash2, X} from 'lucide-react';
import {formatCodeWithPrettier} from '../analyzers/formatter';
import {normalizeVfsPath} from '../filesystem/vfs';
import {loadTerminalHistoryFromDb, saveTerminalHistoryToDb} from '../storage/indexedDb';
import {useIdeStore} from '../stores/useIdeStore';
import {IDE_THEMES} from '../themes/themes';
import {detectLanguageFromPath} from '../utils/languageUtils';

interface TerminalSession {
  id: string;
  label: string;
  cwd: string;
}

export const VirtualTerminal: React.FC = () => {
  const settings = useIdeStore((s) => s.settings);
  const activeProject = useIdeStore((s) => s.activeProject);
  const runFile = useIdeStore((s) => s.runFile);
  const createFile = useIdeStore((s) => s.createFile);
  const createFolder = useIdeStore((s) => s.createFolder);
  const deleteNode = useIdeStore((s) => s.deleteNode);
  const updateFileContent = useIdeStore((s) => s.updateFileContent);
  const isRunning = useIdeStore((s) => s.isRunning);
  const addToast = useIdeStore((s) => s.addToast);

  const [sessions, setSessions] = useState<TerminalSession[]>([
    {id: 'term-1', label: 'vfs-shell 1', cwd: ''},
  ]);
  const [activeSessionId, setActiveSessionId] = useState('term-1');

  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const cwdMapRef = useRef<Record<string, string>>({'term-1': ''});
  const historyRef = useRef<string[]>([]);
  const historyIdxRef = useRef<number>(-1);
  const lineBufferRef = useRef<string>('');
  const transcriptRef = useRef<string[]>([]);

  const resolveInCwd = (cwd: string, target: string): string => {
    if (!target || target === '.') return cwd;
    if (target.startsWith('/')) return normalizeVfsPath(target.slice(1));
    if (target === '..') {
      const parts = cwd.split('/').filter(Boolean);
      parts.pop();
      return parts.join('/');
    }
    return normalizeVfsPath(cwd ? `${cwd}/${target}` : target);
  };

  const writeLine = (term: XTerm, text: string) => {
    transcriptRef.current.push(text);
    if (transcriptRef.current.length > 500) transcriptRef.current.shift();
    term.writeln(text);
  };

  const printPrompt = (term: XTerm, sessionId: string) => {
    const cwd = cwdMapRef.current[sessionId] || '';
    const displayCwd = cwd ? `/${cwd}` : '/';
    term.write(`\r\n\x1b[35mparadox\x1b[0m:\x1b[36m${displayCwd}\x1b[0m$ `);
  };

  const executeCommand = async (term: XTerm, sessionId: string, rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) {
      printPrompt(term, sessionId);
      return;
    }

    historyRef.current.push(trimmed);
    historyIdxRef.current = historyRef.current.length;
    void saveTerminalHistoryToDb(historyRef.current);

    const parts = trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
    const cmd = (parts[0] ?? '').toLowerCase();
    const args = parts.slice(1).map((a) => a.replace(/^["']|["']$/g, ''));

    const state = useIdeStore.getState();
    const proj = state.activeProject;
    const cwd = cwdMapRef.current[sessionId] || '';

    const writeln = (msg: string) => writeLine(term, msg);

    try {
      switch (cmd) {
        case 'help':
          writeln('Paradox Virtual Terminal — Sandboxed VFS Commands:');
          writeln('  ls [path]        List files & folders in project VFS');
          writeln('  pwd              Show current virtual directory');
          writeln('  cd <dir>         Change virtual directory');
          writeln('  mkdir <dir>      Create a virtual folder');
          writeln('  touch <file>     Create an empty virtual file');
          writeln('  cat <file>       Print virtual file contents');
          writeln('  echo <text>      Print text (supports > file redirection)');
          writeln('  rm <path>        Delete a virtual file or folder');
          writeln('  python <file>    Execute a Python file via Pyodide');
          writeln('  run <file>       Execute JS, TS, Python, C, or C++ file');
          writeln('  format <file>    Format supported file with Prettier');
          writeln('  clear            Clear terminal screen');
          break;
        case 'clear':
          term.clear();
          transcriptRef.current = [];
          break;
        case 'whoami':
          writeln('paradox-user (sandboxed browser VFS — no host OS access)');
          break;
        case 'date':
          writeln(new Date().toString());
          break;
        case 'pwd':
          writeln(cwd ? `/${cwd}` : '/');
          break;
        case 'cd': {
          const target = args[0] ?? '';
          if (!target || target === '/') {
            cwdMapRef.current[sessionId] = '';
          } else {
            const next = resolveInCwd(cwd, target);
            if (!next) {
              cwdMapRef.current[sessionId] = '';
            } else if (proj?.files[next]?.type === 'folder') {
              cwdMapRef.current[sessionId] = next;
            } else {
              writeln(`cd: no such directory: ${target}`);
            }
          }
          break;
        }
        case 'ls': {
          if (!proj) break;
          const targetDir = args[0] ? resolveInCwd(cwd, args[0]) : cwd;
          const prefix = targetDir ? `${targetDir}/` : '';
          const children = Object.values(proj.files)
            .filter((n) => {
              if (!n.path.startsWith(prefix)) return false;
              const rest = n.path.slice(prefix.length);
              return rest.length > 0 && !rest.includes('/');
            })
            .sort((a, b) => a.name.localeCompare(b.name));
          if (children.length === 0) {
            writeln('(empty)');
          } else {
            writeln(
              children
                .map((c) => (c.type === 'folder' ? `\x1b[34m${c.name}/\x1b[0m` : c.name))
                .join('   ')
            );
          }
          break;
        }
        case 'mkdir': {
          if (!args[0]) {
            writeln('mkdir: missing operand');
          } else {
            const p = resolveInCwd(cwd, args[0]);
            createFolder(p);
            writeln(`Created folder /${p}`);
          }
          break;
        }
        case 'touch': {
          if (!args[0]) {
            writeln('touch: missing file operand');
          } else {
            const p = resolveInCwd(cwd, args[0]);
            createFile(p, '');
            writeln(`Created file /${p}`);
          }
          break;
        }
        case 'cat': {
          if (!args[0] || !proj) {
            writeln('cat: missing file operand');
          } else {
            const p = resolveInCwd(cwd, args[0]);
            const node = proj.files[p];
            if (!node || node.type !== 'file') {
              writeln(`cat: ${args[0]}: No such file`);
            } else if (node.isBinary) {
              writeln(`[binary file: ${node.mimeType}]`);
            } else {
              node.content.split('\n').forEach((line) => writeln(line));
            }
          }
          break;
        }
        case 'rm': {
          if (!args[0] || !proj) {
            writeln('rm: missing operand');
          } else {
            const p = resolveInCwd(cwd, args[0]);
            if (!proj.files[p]) {
              writeln(`rm: cannot remove '${args[0]}': No such file or directory`);
            } else {
              deleteNode(p);
              writeln(`Removed /${p}`);
            }
          }
          break;
        }
        case 'echo': {
          const gtIdx = args.indexOf('>');
          if (gtIdx !== -1 && args[gtIdx + 1]) {
            const text = args.slice(0, gtIdx).join(' ');
            const p = resolveInCwd(cwd, args[gtIdx + 1]);
            createFile(p, `${text}\n`);
            writeln(`Wrote to /${p}`);
          } else {
            writeln(args.join(' '));
          }
          break;
        }
        case 'python':
        case 'run': {
          if (!args[0] || !proj) {
            writeln(`${cmd}: specify a file path`);
          } else {
            const p = resolveInCwd(cwd, args[0]);
            if (!proj.files[p]) {
              writeln(`${cmd}: file not found: ${args[0]}`);
            } else {
              writeln(`Executing /${p} (see Output panel for full stream)...`);
              void runFile(p);
            }
          }
          break;
        }
        case 'format': {
          if (!args[0] || !proj) {
            writeln('format: specify a file path');
          } else {
            const p = resolveInCwd(cwd, args[0]);
            const node = proj.files[p];
            if (!node || node.type !== 'file') {
              writeln(`format: file not found: ${args[0]}`);
            } else {
              const lang = node.language ?? detectLanguageFromPath(node.path);
              const res = await formatCodeWithPrettier(node.content, lang, settings.tabSize);
              if (!res.supported) {
                writeln(`format: Prettier does not support ${lang}`);
              } else {
                updateFileContent(node.path, res.formatted);
                writeln(`Formatted /${p}`);
              }
            }
          }
          break;
        }
        default:
          writeln(`paradox-vfs: command not found: ${cmd}. Type "help" for available commands.`);
      }
    } catch (err) {
      writeln(`Error: ${err instanceof Error ? err.message : String(err)}`);
    }

    printPrompt(term, sessionId);
  };

  useEffect(() => {
    void loadTerminalHistoryFromDb().then((hist) => {
      historyRef.current = hist;
      historyIdxRef.current = hist.length;
    });
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    const ideTheme = IDE_THEMES[settings.theme] ?? IDE_THEMES['paradox-dark'];
    const bg =
      settings.terminalTheme === 'light'
        ? '#F8FAFC'
        : settings.terminalTheme === 'matrix'
          ? '#051408'
          : settings.terminalTheme === 'dark'
            ? '#0B1120'
            : ideTheme.colors.terminalBg;
    const fg =
      settings.terminalTheme === 'light'
        ? '#0F172A'
        : settings.terminalTheme === 'matrix'
          ? '#4ADE80'
          : settings.terminalTheme === 'dark'
            ? '#E2E8F0'
            : ideTheme.colors.terminalFg;

    const term = new XTerm({
      fontFamily: settings.fontFamily,
      fontSize: settings.terminalFontSize,
      cursorBlink: true,
      theme: {
        background: bg,
        foreground: fg,
        cursor: '#22D3EE',
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);
    fitAddon.fit();

    termRef.current = term;
    fitRef.current = fitAddon;

    term.writeln('\x1b[1;35mParadox Virtual Terminal\x1b[0m (Browser Sandbox · VFS only, not host OS shell)');
    term.writeln('Type \x1b[36mhelp\x1b[0m for workspace commands.');
    printPrompt(term, activeSessionId);

    const disp = term.onData((data) => {
      const code = data.charCodeAt(0);
      if (data === '\r') {
        const currentLine = lineBufferRef.current;
        lineBufferRef.current = '';
        term.write('\r\n');
        void executeCommand(term, activeSessionId, currentLine);
      } else if (code === 127 || data === '\b') {
        if (lineBufferRef.current.length > 0) {
          lineBufferRef.current = lineBufferRef.current.slice(0, -1);
          term.write('\b \b');
        }
      } else if (data === '\x1b[A') {
        // Up arrow history
        if (historyIdxRef.current > 0) {
          historyIdxRef.current--;
          const cmdStr = historyRef.current[historyIdxRef.current] ?? '';
          while (lineBufferRef.current.length > 0) {
            lineBufferRef.current = lineBufferRef.current.slice(0, -1);
            term.write('\b \b');
          }
          lineBufferRef.current = cmdStr;
          term.write(cmdStr);
        }
      } else if (data === '\x1b[B') {
        // Down arrow history
        while (lineBufferRef.current.length > 0) {
          lineBufferRef.current = lineBufferRef.current.slice(0, -1);
          term.write('\b \b');
        }
        if (historyIdxRef.current < historyRef.current.length - 1) {
          historyIdxRef.current++;
          const cmdStr = historyRef.current[historyIdxRef.current] ?? '';
          lineBufferRef.current = cmdStr;
          term.write(cmdStr);
        } else {
          historyIdxRef.current = historyRef.current.length;
        }
      } else if (code >= 32) {
        lineBufferRef.current += data;
        term.write(data);
      }
    });

    const resizeObs = new ResizeObserver(() => {
      try {
        fitAddon.fit();
      } catch {
        // Ignore hidden resize
      }
    });
    resizeObs.observe(containerRef.current);

    return () => {
      disp.dispose();
      resizeObs.disconnect();
      term.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSessionId, settings.theme, settings.terminalTheme, settings.terminalFontSize]);

  if (!activeProject) return null;

  const addSession = () => {
    const id = `term-${Date.now().toString().slice(-4)}`;
    cwdMapRef.current[id] = '';
    setSessions((s) => [...s, {id, label: `vfs-shell ${s.length + 1}`, cwd: ''}]);
    setActiveSessionId(id);
  };

  const closeSession = (id: string) => {
    if (sessions.length <= 1) return;
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next);
    if (activeSessionId === id) setActiveSessionId(next[0].id);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex items-center justify-between px-3 py-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-[11px]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {sessions.map((s) => (
            <div
              key={s.id}
              className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 ${
                s.id === activeSessionId
                  ? 'bg-violet-600/20 text-violet-600 dark:text-violet-300 font-semibold'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <button type="button" onClick={() => setActiveSessionId(s.id)}>
                {s.label}
              </button>
              {sessions.length > 1 && (
                <button
                  type="button"
                  aria-label={`Close ${s.label}`}
                  onClick={() => closeSession(s.id)}
                  className="hover:text-red-500"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            title="New Terminal Session"
            aria-label="New Terminal Session"
            onClick={addSession}
            className="p-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-slate-500">
          <span>{isRunning ? 'Worker Running' : 'VFS Sandbox Ready'}</span>
          <button
            type="button"
            title="Copy Terminal Output"
            aria-label="Copy Terminal Output"
            onClick={() => {
              void navigator.clipboard?.writeText(transcriptRef.current.join('\n'));
              addToast({type: 'info', title: 'Copied terminal output'});
            }}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Clear Terminal"
            aria-label="Clear Terminal"
            onClick={() => {
              termRef.current?.clear();
              transcriptRef.current = [];
            }}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div ref={containerRef} className="flex-1 min-h-0 p-1 overflow-hidden" />
    </div>
  );
};
