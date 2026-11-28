declare module 'JSCPP' {
  export interface JSCPPConfig {
    stdio?: {
      write?: (str: string) => void;
      drain?: () => string;
    };
    unsigned_overflow?: 'error' | 'warn' | 'ignore';
    maxTimeout?: number;
    debug?: boolean;
  }

  export interface JSCPPDebugger {
    continue: () => boolean | number;
    next: () => boolean | number;
    nextLine: () => number;
    variable: (name?: string) => unknown;
    src: string;
  }

  const JSCPP: {
    run: (code: string, input: string, config?: JSCPPConfig) => number | JSCPPDebugger;
  };

  export default JSCPP;
}
