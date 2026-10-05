/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Mobile DevTools Logger — সম্পূর্ণ মস্তিষ্কের সমস্ত প্রসেস, নেটওয়ার্ক ও এরর লগিং ইঞ্জিন
 * মোবাইল ব্যবহারকারীদের সহজে ডিবাগিং ও ১-ক্লিকে কপি করার জন্য।
 */

export type LogLevel =
  | 'info'
  | 'success'
  | 'warn'
  | 'error'
  | 'bio-process'
  | 'network'
  | 'cellular'
  | 'synapse'
  | 'circuit'
  | 'plasticity'
  | 'memory';

export interface LogEntry {
  id: string;
  timestamp: string;
  timeMs: number;
  level: LogLevel;
  source: string;
  message: string;
  details?: unknown;
}

type LogListener = (logs: LogEntry[]) => void;

class DevLoggerService {
  private logs: LogEntry[] = [];
  private maxLogs: number = 300;
  private listeners: Set<LogListener> = new Set();
  private originalConsoleError: typeof console.error;
  private originalConsoleWarn: typeof console.warn;
  private originalConsoleLog: typeof console.log;
  private originalConsoleInfo: typeof console.info;

  constructor() {
    this.originalConsoleError = console.error.bind(console);
    this.originalConsoleWarn = console.warn.bind(console);
    this.originalConsoleLog = console.log.bind(console);
    this.originalConsoleInfo = console.info.bind(console);
    this.interceptConsole();
    this.addLog('info', 'ClientUI', 'Mobile DevTools ইন-অ্যাপ ইন্সপেক্টর সক্রিয় হয়েছে।');
  }

  private safeStringify(value: unknown): string {
    if (typeof value === 'string') return value;
    if (value instanceof Error) return value.stack || value.message || String(value);
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  private formatConsoleArgs(args: unknown[]): string {
    return args.map((a) => this.safeStringify(a)).join(' ');
  }

  private interceptConsole(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        this.addLog('error', 'ClientUI', `Uncaught Error: ${event.message}`, {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack || null,
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        const reason = event.reason instanceof Error
          ? { message: event.reason.message, stack: event.reason.stack || null }
          : event.reason;
        this.addLog('error', 'ClientUI', 'Unhandled Promise Rejection', reason);
      });
    }

    console.error = (...args: unknown[]) => {
      this.originalConsoleError(...args);
      this.addLog('error', 'ClientUI', this.formatConsoleArgs(args));
    };

    console.warn = (...args: unknown[]) => {
      this.originalConsoleWarn(...args);
      this.addLog('warn', 'ClientUI', this.formatConsoleArgs(args));
    };

    console.log = (...args: unknown[]) => {
      this.originalConsoleLog(...args);
      this.addLog('info', 'Console', this.formatConsoleArgs(args));
    };

    console.info = (...args: unknown[]) => {
      this.originalConsoleInfo(...args);
      this.addLog('info', 'Console', this.formatConsoleArgs(args));
    };
  }

  public addLog(
    level: LogLevel,
    source: LogEntry['source'],
    message: string,
    details?: unknown
  ): void {
    const entry: LogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      timeMs: Date.now(),
      level,
      source,
      message,
      details,
    };

    this.logs.unshift(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.pop();
    }

    this.notify();
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  public clearLogs(): void {
    this.logs = [];
    this.addLog('info', 'ClientUI', 'লগ মেমরি পরিষ্কার করা হয়েছে।');
    this.notify();
  }

  public subscribe(listener: LogListener): () => void {
    this.listeners.add(listener);
    listener([...this.logs]);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    const current = [...this.logs];
    this.listeners.forEach((listener) => {
      try {
        listener(current);
      } catch (err) {
        this.originalConsoleError('Logger listener error', err);
      }
    });
  }

  public exportLogsAsText(): string {
    const header = `=== ORGANIC INTELLIGENCE (OI) MOBILE DEVTOOLS LOG EXPORT ===\\nExport Time: ${new Date().toISOString()}\\nTotal Entries: ${this.logs.length}\\n==========================================================\\n\\n`;
    const entries = this.logs
      .map(
        (l) =>
          `[${l.timestamp}] [${l.level.toUpperCase()}] [${l.source}] ${l.message} ${
            l.details ? '\\n  DETAILS: ' + this.safeStringify(l.details) : ''
          }`
      )
      .join('\\n\\n');
    return header + entries;
  }}

export const devLogger = new DevLoggerService();
