import React from 'react';
import type { BrainDialogueResponse } from '../biophysics/LinguisticCortex';

/** Never substitute a rule/template's legacy ATP=100 for a person-model snapshot. */
export function chatModelAtp(trace: unknown): number | null {
  if (!trace || typeof trace !== 'object') return null;
  const value = trace as { schema?: unknown; snapshot?: { available?: unknown; atpPercentage?: unknown } };
  const atp = value.snapshot?.atpPercentage;
  return value.schema === 'oi.chat-trace.v1' && value.snapshot?.available === true &&
    typeof atp === 'number' && Number.isFinite(atp) && atp >= 0 && atp <= 100 ? atp : null;
}

export function ChatTelemetryBadges({ telemetry, tone, modelAtp }: {
  telemetry: BrainDialogueResponse['activatedBrainState']; tone?: string; modelAtp: number | null;
}) {
  return <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-[10px] font-mono text-slate-400">
    <span>মেজাজের লেবেল: {tone}</span>
    <span>প্রতিক্রিয়ার মডেল dopamine: {Number.isFinite(telemetry.dopamineUm) ? telemetry.dopamineUm.toFixed(2) : 'অনুপলব্ধ'} μM</span>
    <span className="text-amber-400">মডেল ATP: {modelAtp === null ? 'অনুপলব্ধ' : modelAtp.toFixed(4) + '%'}</span>
    <span>সফটওয়্যার মডেলের মান; মানব অনুভূতি/শরীরের পরিমাপ নয়।</span>
  </div>;
}
