/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Mobile DevTools Logger — সম্পূর্ণ মস্তিষ্কের সমস্ত প্রসেস, নেটওয়ার্ক ও এরর লগিং ইঞ্জিন
 * মোবাইল ব্যবহারকারীদের সহজে ডিবাগিং ও ১-ক্লিকে কপি করার জন্য।
 */

import { diagnosticErrorCategory, safeTestEvent, type SafeTestEvent } from './testDiagnostics';
import {safeAudioDebugReport} from './audioDebugReport';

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

export class DevLoggerService {
  private logs: LogEntry[] = [];
  private maxLogs: number = 300;
  private testEvents: SafeTestEvent[] = [];
  private droppedTestEvents = 0;
  private droppedLogs = 0;
  private audioDiagnostics:ReturnType<typeof safeAudioDebugReport>[]=[];
  private droppedAudioDiagnostics=0;
  private listeners: Set<LogListener> = new Set();
  private originalConsoleError: typeof console.error;
  private originalConsoleWarn: typeof console.warn;
  private originalConsoleLog: typeof console.log;
  private originalConsoleInfo: typeof console.info;

  constructor(captureConsole = true) {
    this.originalConsoleError = console.error.bind(console);
    this.originalConsoleWarn = console.warn.bind(console);
    this.originalConsoleLog = console.log.bind(console);
    this.originalConsoleInfo = console.info.bind(console);
    if (captureConsole) this.interceptConsole();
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
        this.recordTestEvent({ kind: 'client-error', errorCategory: diagnosticErrorCategory(event.message), line: event.lineno, column: event.colno });
        this.addLog('error', 'ClientUI', `Uncaught Error: ${event.message}`, {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack || null,
        });
      });

      window.addEventListener('unhandledrejection', (event) => {
        this.recordTestEvent({ kind: 'client-error', errorCategory: diagnosticErrorCategory(event.reason) });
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
      this.droppedLogs++;
    }

    this.notify();
  }

  public getLogs(): LogEntry[] {
    return [...this.logs];
  }

  public clearLogs(): void {
    this.logs = [];
    this.testEvents = []; this.droppedTestEvents = 0; this.droppedLogs = 0;
    this.audioDiagnostics=[];this.droppedAudioDiagnostics=0;
    this.addLog('info', 'ClientUI', 'লগ মেমরি পরিষ্কার করা হয়েছে।');
    this.notify();
  }

  public recordTestEvent(input: unknown): void {
    const event = safeTestEvent(input);
    this.testEvents.push(event);
    if (this.testEvents.length > 100) { this.testEvents.shift(); this.droppedTestEvents++; }
    this.addLog(event.kind === 'chat-failed' || event.kind === 'client-error' ? 'error' : 'info', 'OrganicBrainTest', event.kind, event);
  }
  public recordAudioDiagnostic(input:unknown):void{
    const report=safeAudioDebugReport(input);this.audioDiagnostics.push(report);
    if(this.audioDiagnostics.length>10){this.audioDiagnostics.shift();this.droppedAudioDiagnostics++;}
    this.addLog('info','AudioInput','অডিও প্রক্রিয়াকরণের diagnostic',report);
  }
  public getAudioDiagnostics(){return structuredClone(this.audioDiagnostics);}

  /** Deliberately excludes legacy free-text messages/details, which can contain personal content. */
  public exportShareReport(scan?: { checks?: Array<{ status: string }> } | null): string {
    const scriptPath = typeof document !== 'undefined' ? document.querySelector<HTMLScriptElement>('script[type="module"][src]')?.src ?? '' : '';
    const asset = scriptPath.split('/').pop()?.split(/[?#]/)[0] ?? '';
    return JSON.stringify({ schema: 'oi.mobile-test-report.v1', exportedAt: new Date().toISOString(),
      clientBuild: /^index-[a-zA-Z0-9_-]{4,16}\.js$/.test(asset) ? asset : null,
      scope: 'bounded-manual-test-diagnostics-not-all-neural-events-or-human-validation',
      privacy: 'chat-text-document-text-identities-credentials-and-legacy-free-text-excluded',
      logSummary: { retained: this.logs.length, dropped: this.droppedLogs,
        errors: this.logs.filter(x => x.level === 'error').length, warnings: this.logs.filter(x => x.level === 'warn').length },
      testBuffer: { retained: this.testEvents.length, dropped: this.droppedTestEvents, capacity: 100,
        order: 'oldest-to-newest', lifetime: 'this-page-only-clear-or-reload-removes-events' },
      scan: scan ? { pass: scan.checks?.filter(x => x.status === 'pass').length ?? 0,
        warn: scan.checks?.filter(x => x.status === 'warn').length ?? 0,
        fail: scan.checks?.filter(x => x.status === 'fail').length ?? 0,
        scope: 'runtime-and-browser-workbench-checks-not-human-validation' } : null,
      events: this.testEvents.map(safeTestEvent),audioDiagnostics:this.getAudioDiagnostics(),
      audioDiagnosticBuffer:{retained:this.audioDiagnostics.length,dropped:this.droppedAudioDiagnostics,capacity:10,lifetime:'this-page-only'},humanEquivalenceValidated: false,
    }, null, 2);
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
