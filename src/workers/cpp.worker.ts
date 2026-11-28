import JSCPP from 'JSCPP';

interface CppWorkerRequest {
  code: string;
  stdin: string;
  maxTimeoutMs?: number;
}

self.onmessage = (event: MessageEvent<CppWorkerRequest>) => {
  const {code, stdin, maxTimeoutMs = 5000} = event.data;
  const start = performance.now();
  let buffer = '';

  const flushLine = (force = false) => {
    if (!buffer) return;
    const lines = buffer.split('\n');
    if (force) {
      for (const l of lines) {
        if (l.length > 0) {
          self.postMessage({type: 'output', stream: 'stdout', text: l});
        }
      }
      buffer = '';
    } else if (lines.length > 1) {
      for (let i = 0; i < lines.length - 1; i++) {
        self.postMessage({type: 'output', stream: 'stdout', text: lines[i]});
      }
      buffer = lines[lines.length - 1];
    }
  };

  try {
    const exitCode = JSCPP.run(code, stdin || '', {
      maxTimeout: maxTimeoutMs,
      unsigned_overflow: 'warn',
      stdio: {
        write: (str: string) => {
          buffer += str;
          flushLine(false);
        },
      },
    });
    flushLine(true);
    const durationMs = Math.round(performance.now() - start);
    self.postMessage({
      type: 'done',
      exitCode: typeof exitCode === 'number' ? exitCode : 0,
      durationMs,
    });
  } catch (err) {
    flushLine(true);
    const durationMs = Math.round(performance.now() - start);
    const msg = err instanceof Error ? err.message : String(err);
    const lineMatch = msg.match(/line\s+(\d+)/i);
    self.postMessage({
      type: 'error',
      message: msg,
      line: lineMatch ? Number(lineMatch[1]) : undefined,
      durationMs,
    });
  }
};
