import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Database,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';

type SupervisorSnapshot = {
  supervisor?: {
    status?: string;
    mode?: string;
    consecutiveFailures?: number;
    totalRecoveryAttempts?: number;
    totalRecoveries?: number;
    automaticRecoveryEligible?: boolean;
    lastRecoveryOutcome?: string | null;
  };
  heartbeat?: {
    successfulSteps?: number;
    totalFailures?: number;
    consecutiveFailures?: number;
    lastSuccessAt?: string | null;
  };
  recovery?: {
    backend?: string;
    schemaVersion?: number;
    recovered?: boolean;
    replayedEvents?: number;
    lastSequence?: number;
    snapshotCount?: number;
    journalCorruptionCount?: number;
  };
  execution?: {
    executions?: number;
    journalEntries?: number;
    lastError?: string | null;
    lastExecutionAt?: string | null;
  };
};

function display(value: unknown, fallback = '—'): string {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

function formatTimestamp(value: string | null | undefined): string {
  if (!value) return 'কখনও নয়';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function BrainObservabilityConsole() {
  const [snapshot, setSnapshot] = useState<SupervisorSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);
  const [message, setMessage] = useState('লাইভ operational status লোড হচ্ছে…');
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/brain/supervisor-status', {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error('Status endpoint unavailable');
      const data = (await response.json()) as SupervisorSnapshot & { success?: boolean };
      setSnapshot(data);
      setError(null);
      setMessage('সর্বশেষ local status পাওয়া গেছে');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status refresh failed');
      setMessage('Status পাওয়া যায়নি');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const requestRecovery = async () => {
    setRecovering(true);
    try {
      const response = await fetch('/api/brain/supervisor/recover', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      });
      const data = (await response.json()) as {
        result?: { message?: string; outcome?: string };
        error?: string;
      };
      if (!response.ok && response.status !== 409) {
        throw new Error(data.error || 'Recovery request failed');
      }
      setMessage(data.result?.message || `Recovery: ${display(data.result?.outcome)}`);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Recovery request failed');
    } finally {
      setRecovering(false);
    }
  };

  const supervisor = snapshot?.supervisor;
  const heartbeat = snapshot?.heartbeat;
  const recovery = snapshot?.recovery;
  const execution = snapshot?.execution;
  const healthy = supervisor?.status === 'healthy';

  return (
    <section className="space-y-4">
      <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-sm font-semibold text-white">Brain Observability Console</h2>
              <p className="text-[11px] text-slate-400">Local heartbeat, persistence ও supervisor health</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-[11px] px-2 py-1 rounded-lg border ${healthy
              ? 'text-emerald-300 border-emerald-800 bg-emerald-950/40'
              : 'text-amber-300 border-amber-800 bg-amber-950/40'}`}>
              {display(supervisor?.status, loading ? 'loading' : 'unknown')}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="p-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white hover:border-cyan-700"
              title="Refresh status"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {error && <p className="mt-3 text-xs text-rose-300">{error}</p>}
        {!error && <p className="mt-3 text-xs text-slate-400">{message}</p>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/70">
            <div className="flex items-center gap-2 text-[10px] uppercase text-slate-400">
              <Activity className="w-3.5 h-3.5 text-cyan-400" /> Heartbeat
            </div>
            <p className="mt-1 text-lg font-mono text-cyan-300">{display(heartbeat?.successfulSteps, '0')}</p>
            <p className="text-[10px] text-slate-500">successful steps</p>
          </div>
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/70">
            <div className="flex items-center gap-2 text-[10px] uppercase text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Supervisor
            </div>
            <p className="mt-1 text-lg font-mono text-emerald-300">{display(supervisor?.totalRecoveries, '0')}</p>
            <p className="text-[10px] text-slate-500">successful recoveries</p>
          </div>
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/70">
            <div className="flex items-center gap-2 text-[10px] uppercase text-slate-400">
              <Database className="w-3.5 h-3.5 text-violet-400" /> Persistence
            </div>
            <p className="mt-1 text-lg font-mono text-violet-300">{display(recovery?.lastSequence, '0')}</p>
            <p className="text-[10px] text-slate-500">last local sequence</p>
          </div>
          <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/70">
            <div className="flex items-center gap-2 text-[10px] uppercase text-slate-400">
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" /> Gateway
            </div>
            <p className="mt-1 text-lg font-mono text-amber-300">{display(execution?.executions, '0')}</p>
            <p className="text-[10px] text-slate-500">executed safe actions</p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3 mt-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 space-y-1.5">
            <p className="text-slate-300 font-semibold">Runtime</p>
            <p className="text-slate-400">Mode: <span className="text-cyan-300">{display(supervisor?.mode)}</span></p>
            <p className="text-slate-400">Consecutive failures: <span className="text-white">{display(heartbeat?.consecutiveFailures, '0')}</span></p>
            <p className="text-slate-400">Last success: <span className="text-white">{formatTimestamp(heartbeat?.lastSuccessAt)}</span></p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3 space-y-1.5">
            <p className="text-slate-300 font-semibold">Persistence</p>
            <p className="text-slate-400">Backend: <span className="text-violet-300">{display(recovery?.backend)}</span></p>
            <p className="text-slate-400">Recovered: <span className="text-white">{display(recovery?.recovered)}</span></p>
            <p className="text-slate-400">Journal corruption: <span className="text-white">{display(recovery?.journalCorruptionCount, '0')}</span></p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-800">
          <p className="text-[11px] text-slate-500">Supervisor recovery শুধু সর্বশেষ local snapshot restore করে।</p>
          <button
            type="button"
            disabled={recovering}
            onClick={() => void requestRecovery()}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-semibold"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${recovering ? 'animate-spin' : ''}`} />
            {recovering ? 'Recovery চলছে…' : 'Local recovery চালান'}
          </button>
        </div>
      </div>
    </section>
  );
}
