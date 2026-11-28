function serializeArg(arg: unknown): string {
  if (typeof arg === 'string') return arg;
  if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
  try {
    return JSON.stringify(arg, null, 2);
  } catch {
    return String(arg);
  }
}

self.onmessage = async (event: MessageEvent<{code: string; filename: string}>) => {
  const {code, filename} = event.data;
  const start = performance.now();

  const sendLog = (stream: 'stdout' | 'stderr' | 'info', args: unknown[]) => {
    self.postMessage({
      type: 'output',
      stream,
      text: args.map(serializeArg).join(' '),
    });
  };

  const sandboxConsole = {
    log: (...args: unknown[]) => sendLog('stdout', args),
    info: (...args: unknown[]) => sendLog('info', args),
    warn: (...args: unknown[]) => sendLog('stderr', ['[warn]', ...args]),
    error: (...args: unknown[]) => sendLog('stderr', args),
  };

  try {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
      ...args: string[]
    ) => (...vals: unknown[]) => Promise<unknown>;

    const runner = new AsyncFunction('console', `"use strict";\n${code}\n//# sourceURL=${filename}`);
    const returnValue = await runner(sandboxConsole);
    if (returnValue !== undefined) {
      sendLog('info', [`=> ${serializeArg(returnValue)}`]);
    }
    const durationMs = Math.round(performance.now() - start);
    self.postMessage({type: 'done', durationMs});
  } catch (err) {
    const durationMs = Math.round(performance.now() - start);
    const error = err instanceof Error ? err : new Error(String(err));
    const lineMatch = error.stack?.match(/:(\d+):(\d+)/);
    const line = lineMatch ? Number(lineMatch[1]) : undefined;
    self.postMessage({
      type: 'error',
      message: `${error.name}: ${error.message}`,
      stack: error.stack || error.message,
      line,
      durationMs,
    });
  }
};
