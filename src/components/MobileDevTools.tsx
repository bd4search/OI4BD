/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Mobile DevTools & System Inspector — মোবাইল ও টাচ ডিভাইসের জন্য ইন-অ্যাপ কনসোল ও ডিবাগার
 * ব্যবহারকারী মোবাইলে কোনো F12 ডেভেলপার টুল ছাড়া সমস্ত বায়ো-প্রসেস ও এরর দেখতে ও ১-ক্লিকে কপি করতে পারবেন।
 */

import React, { useState, useEffect } from 'react';
import {
  Terminal,
  Copy,
  Check,
  Trash2,
  AlertCircle,
  AlertTriangle,
  Activity,
  Network,
  X,
  RefreshCw,
  HeartPulse,
  Zap,
  ShieldCheck,
  Brain,
  Sparkles,
  Download,
} from 'lucide-react';
import { devLogger, type LogEntry, type LogLevel } from '../utils/devLogger';
import {AudioInputPanel} from './AudioInputPanel';
import {LanguageLearningReview} from './LanguageLearningReview';
import {AudioLanguageReview} from './AudioLanguageReview';

interface DiagnosticCheck {
  name: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  details?: unknown;
}

export interface DiagnosticSnapshot {
  brainName?: string | null;
  learnedUserIdentity?: string | null;
  brainState?: {
    timeMs?: number;
  };
  checks?: DiagnosticCheck[];
  generatedLogs?: Array<{
    level?: LogLevel;
    source?: string;
    message: string;
    details?: unknown;
  }>;
}

interface DiagnosticData {
  systemHealthy: boolean;
  anomalies: Array<{ module: string; severity: 'low' | 'medium' | 'high'; issue: string; resolution: string }>;
  brainName: string | null;
  learnedUserIdentity: string | null;
  brainState: {
    timeMs: number;
  };
  checks: DiagnosticCheck[];
  runtime: {
    hostHealth: unknown;
    hostWake: unknown;
    authStatus: unknown;
  };
}

interface MobileDevToolsProps {
  isEmbeddedTab?: boolean;
  diagnosticProvider?: () => Promise<DiagnosticSnapshot>;
}

export const MobileDevTools: React.FC<MobileDevToolsProps> = ({ isEmbeddedTab = false, diagnosticProvider }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState<'all' | 'error' | 'bio-process' | 'network' | 'warn' | 'oi-brain'>('all');
  const [isOpen, setIsOpen] = useState<boolean>(isEmbeddedTab);
  const [copied, setCopied] = useState<boolean>(false);
  const [manualReport, setManualReport] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // অটো ডায়াগনস্টিক স্টেট
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [diagnosticData, setDiagnosticData] = useState<DiagnosticData | null>(null);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = devLogger.subscribe((newLogs) => {
      setLogs(newLogs);
    });
    return unsubscribe;
  }, []);

  // ১-ক্লিকে সম্পূর্ণ OI ব্রেন কনসোল লগ ও হেলথ ডায়াগনস্টিক স্ক্যান
  const fetchJson = async (path: string) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(path, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
        signal: controller.signal,
      });
      const text = await response.text();
      let data: unknown = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = { raw: text.slice(0, 1000) };
      }
      return {
        ok: response.ok,
        status: response.status,
        data,
        error: response.ok ? null : `HTTP ${response.status}`,
      };
    } catch (error) {
      return {
        ok: false,
        status: 0,
        data: null,
        error: error instanceof Error ? error.message : String(error),
      };
    } finally {
      window.clearTimeout(timer);
    }
  };

  const buildExportReport = () => {
    return devLogger.exportShareReport(diagnosticData);
  };

  const handleDownloadReport = () => {
    const url = URL.createObjectURL(new Blob([buildExportReport()], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url;
    link.download = 'organic-brain-test-report.json'; document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleRunFullDiagnostics = async () => {
    setIsScanning(true);
    setScanMessage('নিজস্ব server, login, person snapshot ও browser workbench পরীক্ষা হচ্ছে...');

    try {
      const [hostHealth, hostWake, authStatus, localSnapshotResult] = await Promise.all([
        fetchJson('/api/brain/runtime-contract'),
        fetchJson('/api/brain/test-diagnostics'),
        fetchJson('/api/auth/me'),
        diagnosticProvider
          ? diagnosticProvider().catch((error): DiagnosticSnapshot => ({
              checks: [{
                name: 'OI core diagnostic provider',
                status: 'fail',
                detail: error instanceof Error ? error.message : String(error),
              }],
              generatedLogs: [],
            }))
          : Promise.resolve<DiagnosticSnapshot>({
              checks: [{
                name: 'OI core diagnostic provider',
                status: 'warn',
                detail: 'App-level OI core diagnostic provider সংযুক্ত নেই।',
              }],
              generatedLogs: [],
            }),
      ]);
      const localSnapshot: DiagnosticSnapshot = localSnapshotResult;
      devLogger.recordTestEvent({ kind: 'runtime-snapshot', httpStatus: hostWake.status,
        snapshot: (hostWake.data as any)?.snapshot });
      devLogger.recordTestEvent({ kind: 'workbench-snapshot',
        workbench: localSnapshot.generatedLogs?.find(entry => entry.source === 'CellMembrane')?.details });

      const checks: DiagnosticCheck[] = [
        {
          name: 'নিজস্ব backend contract',
          status: hostHealth.ok ? 'pass' : 'fail',
          detail: hostHealth.ok
            ? 'নিজস্ব server runtime contract পাওয়া গেছে।'
            : `Backend contract ব্যর্থ: ${hostHealth.error || 'অজানা ত্রুটি'}`,
          details: hostHealth.data,
        },
        {
          name: 'Person-scoped read-only snapshot',
          status: hostWake.ok ? ((hostWake.data as any)?.snapshot?.available ? 'pass' : 'warn') : 'fail',
          detail: hostWake.ok
            ? 'Snapshot endpoint সফল; unavailable হলে chat-এর পরে আবার দেখুন। এটি simulation চালায় না।'
            : `Snapshot ব্যর্থ: ${hostWake.error || 'অজানা ত্রুটি'}`,
          details: hostWake.data,
        },
        {
          name: 'Authentication runtime',
          status: authStatus.ok && (authStatus.data as any)?.authenticated ? 'pass' : 'warn',
          detail: authStatus.ok
            ? 'নিজস্ব server-এর login অবস্থা পাওয়া গেছে।'
            : `Authentication health ব্যর্থ: ${authStatus.error || 'অজানা ত্রুটি'}`,
          details: authStatus.data,
        },
        ...(localSnapshot.checks || []),
      ];

      for (const check of checks) {
        devLogger.addLog(
          check.status === 'pass' ? 'success' : check.status === 'warn' ? 'warn' : 'error',
          'Diagnostics',
          `[${check.status.toUpperCase()}] ${check.name}: ${check.detail}`,
          check.details
        );
      }

      for (const gLog of localSnapshot.generatedLogs || []) {
        devLogger.addLog(
          gLog.level || 'bio-process',
          gLog.source || 'OrganicBrain',
          gLog.message,
          gLog.details
        );
      }

      const anomalies = checks
        .filter((check) => check.status !== 'pass')
        .map((check) => ({
          module: check.name,
          severity: check.status === 'fail' ? 'high' as const : 'medium' as const,
          issue: check.detail,
          resolution: check.status === 'fail'
            ? 'লগ ও বিস্তারিত ফলাফল দেখে সংশ্লিষ্ট মডিউল ঠিক করতে হবে।'
            : 'এটি সতর্কতা; পরবর্তী লাইভ টেস্টে পুনরায় যাচাই করুন।',
        }));

      const data: DiagnosticData = {
        systemHealthy: checks.every((check) => check.status === 'pass'),
        anomalies,
        brainName: localSnapshot.brainName || 'OI4BD',
        learnedUserIdentity: localSnapshot.learnedUserIdentity || null,
        brainState: {
          timeMs: Number(localSnapshot.brainState?.timeMs || 0),
        },
        checks,
        runtime: {
          hostHealth: hostHealth.data,
          hostWake: hostWake.data,
          authStatus: authStatus.data,
        },
      };

      setDiagnosticData(data);

      if (data.systemHealthy) {
        devLogger.addLog(
          'success',
          'OrganicBrain',
          '✓ সব সংযুক্ত OI runtime diagnostic check পাস করেছে।'
        );
        setScanMessage('✓ সংযুক্ত runtime check পাস। এখন “নিরাপদ report কপি” চাপুন এবং রিপোর্টটি দিন।');
      } else {
        devLogger.addLog(
          'warn',
          'OrganicBrain',
          `⚠️ Diagnostic সম্পন্ন: ${anomalies.length}টি check pass করেনি।`
        );
        setScanMessage(`⚠️ Diagnostic সম্পন্ন: ${anomalies.length}টি check-এ সমস্যা/সতর্কতা আছে। “নিরাপদ report কপি” চাপুন।`);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      devLogger.addLog(
        'error',
        'DiagnosticAPI',
        `ডায়াগনস্টিক স্ক্যান ব্যর্থ হয়েছে: ${errMsg}`,
        { error: errMsg, stack: err instanceof Error ? err.stack : null }
      );
      setScanMessage('❌ ডায়াগনস্টিক স্ক্যান ব্যর্থ হয়েছে; নিচের ERROR লগ দেখুন।');
    } finally {
      setIsScanning(false);
      setTimeout(() => setScanMessage(null), 8000);
    }
  };

  const handleCopyAll = async () => {
    const fullText = buildExportReport();
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = fullText;
      document.body.appendChild(textarea);
      textarea.select();
      let successful = false;
      try { successful = document.execCommand('copy'); } catch { /* Manual fallback below. */ }
      document.body.removeChild(textarea);
      setCopied(successful);
      if (!successful) setManualReport(fullText);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleClear = () => {
    devLogger.clearLogs();
    setDiagnosticData(null);
    setManualReport(null);
  };

  const filteredLogs = logs.filter((log) => {
    if (filter === 'error' && log.level !== 'error') return false;
    if (filter === 'bio-process' && log.level !== 'bio-process') return false;
    if (filter === 'network' && log.level !== 'network') return false;
    if (filter === 'warn' && log.level !== 'warn') return false;
    if (filter === 'oi-brain') {
      const src = log.source.toLowerCase();
      if (!src.includes('organicbrain') && !src.includes('linguisticcortex') && !src.includes('health') && !src.includes('anomaly')) {
        return false;
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        log.message.toLowerCase().includes(q) ||
        log.source.toLowerCase().includes(q) ||
        log.level.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const errorCount = logs.filter((l) => l.level === 'error').length;
  const bioCount = logs.filter((l) => l.level === 'bio-process').length;
  const netCount = logs.filter((l) => l.level === 'network').length;
  const warnCount = logs.filter((l) => l.level === 'warn').length;
  const oiCount = logs.filter((l) => {
    const s = l.source.toLowerCase();
    return s.includes('organicbrain') || s.includes('linguisticcortex') || s.includes('health') || s.includes('anomaly');
  }).length;

  const getLevelBadge = (level: LogLevel) => {
    switch (level) {
      case 'error':
        return (
          <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-800/80 font-mono text-[9px] flex items-center gap-1">
            <AlertCircle className="w-2.5 h-2.5" /> ERROR
          </span>
        );
      case 'warn':
        return (
          <span className="px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800/80 font-mono text-[9px] flex items-center gap-1">
            <AlertTriangle className="w-2.5 h-2.5" /> WARN
          </span>
        );
      case 'bio-process':
        return (
          <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/80 font-mono text-[9px] flex items-center gap-1">
            <Activity className="w-2.5 h-2.5" /> BIO
          </span>
        );
      case 'network':
        return (
          <span className="px-1.5 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800/80 font-mono text-[9px] flex items-center gap-1">
            <Network className="w-2.5 h-2.5" /> API
          </span>
        );
      case 'success':
        return (
          <span className="px-1.5 py-0.5 rounded bg-green-950 text-green-300 border border-green-800/80 font-mono text-[9px] flex items-center gap-1">
            <Check className="w-2.5 h-2.5" /> OK
          </span>
        );
      case 'cellular':
        return (
          <span className="px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/80 font-mono text-[9px] flex items-center gap-1">
            <Zap className="w-2.5 h-2.5" /> CELL
          </span>
        );
      case 'memory':
        return (
          <span className="px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800/80 font-mono text-[9px] flex items-center gap-1">
            <Brain className="w-2.5 h-2.5" /> MEMORY
          </span>
        );
      default:
        return (
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 font-mono text-[9px]">
            INFO
          </span>
        );
    }
  };

  // যদি এমবেডেড ট্যাব না হয়, তবে ফ্লোটিং বাটন রেন্ডার করা
  const floatingButton = !isEmbeddedTab && (
    <button
      onClick={() => setIsOpen(!isOpen)}
      className="fixed bottom-4 right-4 z-50 bg-slate-900/95 hover:bg-slate-800 text-slate-100 p-2.5 sm:px-3 sm:py-2 rounded-full border border-amber-500/50 shadow-2xl flex items-center gap-2 backdrop-blur-md cursor-pointer transition active:scale-95"
      title="মোবাইল DevTools খুলুন"
    >
      <Terminal className="w-4 h-4 text-amber-400 animate-pulse" />
      <span className="text-xs font-mono font-semibold hidden sm:inline">DevTools</span>
      {errorCount > 0 ? (
        <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white font-mono text-[10px] font-bold animate-bounce">
          {errorCount}
        </span>
      ) : (
        <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-amber-300 font-mono text-[10px]">
          {logs.length}
        </span>
      )}
    </button>
  );

  if (!isOpen && !isEmbeddedTab) {
    return floatingButton;
  }

  const content = (
    <div className="flex flex-col h-full bg-slate-950 text-slate-200 text-xs font-sans rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
      {/* হেডার */}
      <div className="bg-slate-900/90 border-b border-slate-800 p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-950 border border-amber-700/60 flex items-center justify-center text-amber-400 shrink-0">
            <Terminal className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-xs sm:text-sm">
                মোবাইল DevTools ও সম্পূর্ণ OI ব্রেন কনসোল
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-800/80 font-mono flex items-center gap-1">
                <HeartPulse className="w-3 h-3 text-emerald-400 animate-pulse" /> লাইভ
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              ১-ক্লিকে সম্পূর্ণ অর্গানিক মস্তিষ্কের কনসোল লগ ও স্বাস্থ্য স্ক্যান
            </p>
          </div>
        </div>

        {/* অ্যাকশন বাটনসমূহ */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
          <button
            onClick={handleCopyAll}
            className={`px-3 py-1.5 rounded-xl font-medium text-xs transition flex items-center gap-1.5 cursor-pointer shadow-md active:scale-95 ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Report কপি হয়েছে!' : 'নিরাপদ report কপি'}</span>
          </button>
          <button onClick={handleDownloadReport} className="px-2 py-1.5 rounded-xl bg-slate-800 text-white flex items-center gap-1" title="JSON test report download">
            <Download className="w-3.5 h-3.5" /> JSON
          </button>
          <button onClick={() => setManualReport(buildExportReport())} className="px-2 py-1.5 rounded-xl bg-slate-800 text-white">Report দেখুন</button>

          <button
            onClick={handleClear}
            className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-rose-400 border border-slate-800 transition cursor-pointer"
            title="লগ ক্লিয়ার করুন"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {!isEmbeddedTab && (
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer"
              title="বন্ধ করুন"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ১-ক্লিকে সম্পূর্ণ OI ব্রেন কনসোল ও হেলথ ডায়াগনস্টিক বাটন সেকশন */}
      <p className="px-3 py-2 text-[10px] text-slate-400">Report-এ সর্বশেষ ১০০ test event থাকে; chat/PDF-এর লেখা ও পুরোনো free-text log বাদ। Refresh-এর আগে কপি করুন। Browser demo ও server snapshot এক নয়; এটি মানব মস্তিষ্ক হওয়ার প্রমাণ নয়।</p>
      {manualReport !== null && <textarea aria-label="নিরাপদ test report, long-press করে কপি করুন" readOnly value={manualReport} onFocus={event => event.currentTarget.select()} rows={8} className="m-3 p-2 bg-slate-900 text-slate-200 font-mono text-[10px]" />}
      <details className="p-3 text-xs"><summary>অডিও debugging — সর্বশেষ ১০টি ফল</summary>
        <p>কোষ, timing ও capability-এর সীমিত model রিপোর্ট। পরিচয়, transcript, filename ও acoustic vector বাদ। Refresh-এর আগে নিরাপদ report কপি করুন।</p>
        <textarea aria-label="অডিও DevConsole রিপোর্ট" readOnly rows={8} className="w-full bg-slate-950 font-mono" value={JSON.stringify(devLogger.getAudioDiagnostics(),null,2)} onFocus={e=>e.currentTarget.select()}/>
      </details>
      <details className="p-3 text-xs"><summary>অডিও নমুনা শেখানো / পরীক্ষাগার</summary><AudioInputPanel/></details>
      <details className="p-3 text-xs"><summary>ভাষার learning debugging</summary><LanguageLearningReview/></details>
      <details className="p-3 text-xs"><summary>শোনা অডিওর নিশ্চিত পাঠ শেখানো</summary><AudioLanguageReview/></details>
      <div className="p-3 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 border-b border-slate-800 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={handleRunFullDiagnostics}
            disabled={isScanning}
            className={`flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-95 border ${
              isScanning
                ? 'bg-amber-950/80 border-amber-800 text-amber-300 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 hover:from-amber-500 hover:to-rose-500 text-white border-amber-400/30'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
            <span>
              {isScanning
                ? 'OI ব্রেন স্ক্যান চলছে...'
                : '⚡ ১-ক্লিকে সম্পূর্ণ OI ব্রেন কনসোল লগ ও হেলথ ডায়াগনস্টিক স্ক্যান চালান'}
            </span>
          </button>
        </div>

        {scanMessage && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-950/60 border border-amber-700/60 text-amber-200 text-[11px] animate-pulse">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{scanMessage}</span>
          </div>
        )}

        {/* যদি ডায়াগনস্টিক ডেটা থাকে, তবে ভিজ্যুয়াল হেলথ ড্যাশবোর্ড কার্ড */}
        {diagnosticData && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 text-xs space-y-2 mt-1">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className={`w-4 h-4 ${
                    diagnosticData.systemHealthy ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                />
                <span className="font-bold text-white">
                  OI ব্রেন স্ট্যাটাস:{' '}
                  {diagnosticData.systemHealthy ? (
                    <span className="text-emerald-400">🟢 সব যাচাইকৃত runtime check পাস</span>
                  ) : (
                    <span className="text-amber-400">🟡 {diagnosticData.anomalies.length}টি check-এ সমস্যা/সতর্কতা</span>
                  )}
                </span>
              </div>
              <div className="font-mono text-[10px] text-slate-400">
                নির্ধারিত নাম: <span className="text-cyan-300 font-bold">"{diagnosticData.brainName || 'Abu Hurayra'}"</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px]">
              {diagnosticData.checks.map((check, index) => (
                <div
                  key={index}
                  className="p-2 rounded-lg bg-slate-900 border border-slate-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-300 font-semibold">{check.name}</span>
                    <span className={
                      check.status === 'pass'
                        ? 'text-emerald-400 font-bold'
                        : check.status === 'warn'
                        ? 'text-amber-300 font-bold'
                        : 'text-rose-400 font-bold'
                    }>
                      {check.status === 'pass' ? 'PASS' : check.status === 'warn' ? 'WARN' : 'FAIL'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-1 break-words">
                    {check.detail}
                  </div>
                </div>
              ))}
            </div>

            {/* কোনো অসঙ্গতি থাকলে সতর্কতা লিস্ট */}
            {diagnosticData.anomalies.length > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-800/60 space-y-1.5">
                <div className="text-amber-300 font-bold text-[11px] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> চিহ্নিত শারীরবৃত্তীয় সমস্যাসমূহ:
                </div>
                {diagnosticData.anomalies.map((an, i) => (
                  <div key={i} className="text-[10px] text-slate-300 pl-4 border-l-2 border-amber-500">
                    <span className="font-semibold text-amber-200">[{an.module}]</span>: {an.issue}{' '}
                    <span className="text-cyan-400">({an.resolution})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ফিল্টার ও সার্চ বার */}
      <div className="bg-slate-900/50 p-2.5 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none max-w-full">
          <button
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer shrink-0 ${
              filter === 'all'
                ? 'bg-amber-600 text-white font-semibold'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            সকল ({logs.length})
          </button>
          <button
            onClick={() => setFilter('oi-brain')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer shrink-0 flex items-center gap-1 ${
              filter === 'oi-brain'
                ? 'bg-purple-600 text-white font-semibold'
                : 'bg-slate-900 text-purple-300 hover:text-purple-200 border border-slate-800'
            }`}
          >
            <Brain className="w-3 h-3" /> OI ব্রেন ({oiCount})
          </button>
          <button
            onClick={() => setFilter('error')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer shrink-0 flex items-center gap-1 ${
              filter === 'error'
                ? 'bg-rose-600 text-white font-semibold'
                : 'bg-slate-900 text-rose-400 hover:text-rose-200 border border-slate-800'
            }`}
          >
            <AlertCircle className="w-3 h-3" /> এরর ({errorCount})
          </button>
          <button
            onClick={() => setFilter('bio-process')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer shrink-0 flex items-center gap-1 ${
              filter === 'bio-process'
                ? 'bg-emerald-600 text-white font-semibold'
                : 'bg-slate-900 text-emerald-400 hover:text-emerald-200 border border-slate-800'
            }`}
          >
            <Activity className="w-3 h-3" /> বায়ো ({bioCount})
          </button>
          <button
            onClick={() => setFilter('network')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer shrink-0 flex items-center gap-1 ${
              filter === 'network'
                ? 'bg-sky-600 text-white font-semibold'
                : 'bg-slate-900 text-sky-400 hover:text-sky-200 border border-slate-800'
            }`}
          >
            <Network className="w-3 h-3" /> API ({netCount})
          </button>
          <button
            onClick={() => setFilter('warn')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer shrink-0 flex items-center gap-1 ${
              filter === 'warn'
                ? 'bg-amber-600 text-white font-semibold'
                : 'bg-slate-900 text-amber-400 hover:text-amber-200 border border-slate-800'
            }`}
          >
            <AlertTriangle className="w-3 h-3" /> সতর্কতা ({warnCount})
          </button>
        </div>

        <div className="w-full sm:w-48">
          <input
            type="text"
            placeholder="লগ খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* লগ তালিকা */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5 font-mono text-[11px] max-h-[500px] min-h-[300px]">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Terminal className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p>কোনো লগ এন্ট্রি পাওয়া যায়নি।</p>
            <p className="text-[10px] text-slate-600 mt-1">
              উপরের "⚡ ১-ক্লিকে সম্পূর্ণ OI ব্রেন কনসোল লগ" বাটনে চাপ দিয়ে পুরো মস্তিষ্কের অবস্থা স্ক্যান করুন।
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => {
            const isExpanded = expandedLogId === log.id;
            return (
              <div
                key={log.id}
                onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                className={`p-2 rounded-xl border transition cursor-pointer ${
                  log.level === 'error'
                    ? 'bg-rose-950/20 border-rose-900/40 hover:bg-rose-950/30'
                    : log.level === 'warn'
                    ? 'bg-amber-950/20 border-amber-900/40 hover:bg-amber-950/30'
                    : log.level === 'bio-process'
                    ? 'bg-emerald-950/15 border-emerald-900/30 hover:bg-emerald-950/25'
                    : log.level === 'network'
                    ? 'bg-sky-950/15 border-sky-900/30 hover:bg-sky-950/25'
                    : log.level === 'memory'
                    ? 'bg-purple-950/20 border-purple-900/40 hover:bg-purple-950/30'
                    : 'bg-slate-900/40 border-slate-800/80 hover:bg-slate-900/70'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-slate-500 text-[10px]">{log.timestamp}</span>
                    {getLevelBadge(log.level)}
                    <span className="text-amber-400 text-[10px] font-semibold">[{log.source}]</span>
                  </div>
                </div>

                <div className="mt-1 text-slate-200 break-words whitespace-pre-wrap leading-relaxed">
                  {log.message}
                </div>

                {Boolean(log.details) && (
                  <div className="mt-1.5 pt-1.5 border-t border-slate-800/80">
                    {isExpanded ? (
                      <pre className="text-[10px] text-slate-400 bg-slate-950 p-2 rounded-lg overflow-x-auto">
                        {typeof log.details === 'object'
                          ? JSON.stringify(log.details, null, 2)
                          : String(log.details)}
                      </pre>
                    ) : (
                      <span className="text-[9px] text-cyan-400 underline">বিস্তারিত দেখুন (+)...</span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ফুটার টিপ */}
      <div className="bg-slate-900/80 p-2 border-t border-slate-800/80 text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-1">
        <span>💡 টিপ: কোনো সমস্যা দেখা দিলে "১-ক্লিকে সব কপি" চেপে সরাসরি আমাকে পাঠিয়ে দিন।</span>
        <button
          onClick={handleRunFullDiagnostics}
          className="text-amber-400 hover:text-amber-300 underline cursor-pointer"
        >
          পুনরায় ব্রেন স্ক্যান
        </button>
      </div>
    </div>
  );

  if (isEmbeddedTab) {
    return content;
  }

  // ফ্লোটিং মোডাল উইন্ডো (Mobile Drawer / Modal)
  return (
    <>
      {floatingButton}
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center animate-fade-in">
        <div className="w-full max-w-3xl h-[85vh]">{content}</div>
      </div>
    </>
  );
};
