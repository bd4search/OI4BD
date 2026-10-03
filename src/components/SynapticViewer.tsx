/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * কেমিক্যাল সিন্যাপ্স ও নিউরোকেমিস্ট্রি ভিউয়ার (Chemical Synapse & Neurochemistry Viewer)
 * ২০nm সিন্যাপ্টিক ক্লেফট, Ca²⁺ ইনফ্লাক্স, ভেসিকল ফিউশন অ্যানিমেশন ও মোবাইল সেন্ট্রাল লগিং।
 */

import React, { useState, useEffect, useRef } from 'react';
import { Network, Zap, Sparkles, RefreshCw, Terminal, Layers, ArrowDown } from 'lucide-react';
import { runSynapseSimulation, type SynapseReport } from '../biophysics/testRunnerSynapse';
import { devLogger } from '../utils/devLogger';

export const SynapticViewer: React.FC = () => {
  const [report, setReport] = useState<SynapseReport>(() => runSynapseSimulation(0.05));
  const [synapseMode, setSynapseMode] = useState<'Glutamate' | 'GABA'>('Glutamate');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [cleftMolecules, setCleftMolecules] = useState<boolean>(true);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const animTimerRef = useRef<number | null>(null);

  const handleRerun = (mode?: 'Glutamate' | 'GABA') => {
    const selectedMode = mode || synapseMode;
    if (mode) setSynapseMode(mode);

    setIsRunning(true);
    setCleftMolecules(false);
    setActionToast(`সিন্যাপ্টিক ট্রান্সমিশন শুরু (${selectedMode === 'Glutamate' ? 'গ্লুটামেট EPSP' : 'GABA IPSP'})...`);

    // বায়োলজিক্যাল ক্যালকুলেশন
    const updated = runSynapseSimulation(0.05);
    setReport(updated);

    // সেন্ট্রাল মোবাইল লগিং
    devLogger.addLog(
      'synapse',
      'SynapticJunction',
      `কেমিক্যাল সিন্যাপ্স ট্রান্সমিশন: মোড=${selectedMode} | প্রি-সিন্যাপ্টিক=${updated.excitatoryPeakPreMv.toFixed(1)} mV | Ca²⁺ ইনফ্লাক্স=${updated.excitatoryPeakCaUm.toFixed(1)} μM | ক্লেফট ট্রান্সমিটার=${updated.excitatoryPeakGlutamateMm.toFixed(3)} mM | পোস্ট-সিন্যাপ্টিক=${selectedMode === 'Glutamate' ? `EPSP ${updated.excitatoryMaxEpspMv.toFixed(2)} mV` : `IPSP ${updated.inhibitoryMinIpspMv.toFixed(2)} mV`} | অবশিষ্ট RRP=${updated.finalRrpVesicles}/৩০`,
      {
        mode: selectedMode,
        peakPreMv: updated.excitatoryPeakPreMv,
        peakCaUm: updated.excitatoryPeakCaUm,
        maxEpspMv: updated.excitatoryMaxEpspMv,
        minIpspMv: updated.inhibitoryMinIpspMv,
        finalRrp: updated.finalRrpVesicles,
      }
    );

    // ভেসিকল নিঃসরণ অ্যানিমেশন
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
    animTimerRef.current = window.setTimeout(() => {
      setCleftMolecules(true);
      setIsRunning(false);
      setActionToast(
        selectedMode === 'Glutamate'
          ? `✓ গ্লুটামেট নিঃসরণ সম্পন্ন! পোস্ট-সিন্যাপ্টিক EPSP: ${updated.excitatoryMaxEpspMv.toFixed(2)} mV (Ca²⁺: ${updated.excitatoryPeakCaUm.toFixed(1)} μM)`
          : `✓ GABA নিঃসরণ সম্পন্ন! পোস্ট-সিন্যাপ্টিক IPSP: ${updated.inhibitoryMinIpspMv.toFixed(2)} mV (Cl⁻ ইনফ্লাক্স)`
      );
      setTimeout(() => setActionToast(null), 3500);
    }, 400);
  };

  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearTimeout(animTimerRef.current);
    };
  }, []);

  const {
    excitatoryPeakPreMv,
    excitatoryPeakCaUm,
    excitatoryPeakGlutamateMm,
    excitatoryMaxEpspMv,
    inhibitoryMinIpspMv,
    finalRrpVesicles,
  } = report;

  return (
    <div className="bg-slate-900/90 rounded-2xl p-3 sm:p-5 border border-slate-800 text-slate-200 shadow-xl space-y-4 sm:space-y-5 w-full min-w-0 overflow-hidden">
      {/* হেডার */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-700/60 flex items-center justify-center text-emerald-400 shrink-0">
            <Network className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              মডিউল ৪: কেমিক্যাল সিন্যাপ্স ও নিউরোট্রান্সমিটার ইঞ্জিন (20nm Synaptic Cleft)
            </h3>
            <p className="text-xs text-slate-400">
              ভোল্টেজ-গেটেড Ca²⁺ ইনফ্লাক্স, কোয়ান্টাল ভেসিকল রিলিজ (গ্লুটামেট/GABA) ও পোস্ট-সিন্যাপ্টিক বিভব (EPSP/IPSP)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleRerun('Glutamate')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              synapseMode === 'Glutamate'
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            গ্লুটামেট (EPSP)
          </button>
          <button
            onClick={() => handleRerun('GABA')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              synapseMode === 'GABA'
                ? 'bg-indigo-600 text-white shadow'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            GABA (IPSP)
          </button>
          <button
            onClick={() => handleRerun()}
            disabled={isRunning}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-cyan-300 text-xs font-semibold border border-cyan-800 bg-cyan-950/60 hover:bg-cyan-900/80 transition cursor-pointer ${
              isRunning ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            {isRunning ? 'নিঃসরণ চলছে...' : 'পুনরায় চালান'}
          </button>
        </div>
      </div>

      {/* লাইভ টোস্ট অ্যালার্ট */}
      {actionToast && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-emerald-200 text-xs font-medium animate-pulse">
          <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* প্রধান বায়োকেমিক্যাল মেট্রিক কার্ডস */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl border border-rose-800/60 bg-rose-950/40 text-rose-300">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Zap className="w-4 h-4 text-rose-400" />
            প্রি-সিন্যাপ্টিক স্পাইক
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-rose-400">
            {excitatoryPeakPreMv.toFixed(1)} mV
          </div>
          <div className="text-[10px] text-slate-400">টার্মিনালে অ্যাকশন পটেনশিয়াল</div>
        </div>

        <div className="p-3 rounded-xl border border-amber-800/60 bg-amber-950/40 text-amber-300">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Ca²⁺ মাইক্রোডোমেইন
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-amber-400">
            {excitatoryPeakCaUm.toFixed(1)} μM
          </div>
          <div className="text-[10px] text-slate-400">Caᵥ চ্যানেল দ্বারা ইনফ্লাক্স</div>
        </div>

        <div className="p-3 rounded-xl border border-emerald-800/60 bg-emerald-950/40 text-emerald-300">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Network className="w-4 h-4 text-emerald-400" />
            {synapseMode === 'Glutamate' ? 'পোস্ট-সিন্যাপ্টিক EPSP' : 'পোস্ট-সিন্যাপ্টিক IPSP'}
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-emerald-400">
            {synapseMode === 'Glutamate' ? `+${excitatoryMaxEpspMv.toFixed(2)} mV` : `${inhibitoryMinIpspMv.toFixed(2)} mV`}
          </div>
          <div className="text-[10px] text-slate-400">
            {synapseMode === 'Glutamate' ? 'AMPA রিসেপ্টর ডিপোলারাইজেশন' : 'GABA-A রিসেপ্টর হাইপারপোলারাইজেশন'}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-indigo-800/60 bg-indigo-950/40 text-indigo-300">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <Layers className="w-4 h-4 text-indigo-400" />
            ভেসিকল পুল (RRP)
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-indigo-400">
            {finalRrpVesicles} / ৩০
          </div>
          <div className="text-[10px] text-slate-400">বার্স্টের পর অবশিষ্ট ভেসিকল</div>
        </div>
      </div>

      {/* ২০nm সিন্যাপ্টিক ক্লেফট স্কিম্যাটিক ডায়াগ্রাম */}
      <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-slate-300">
            ২০ ন্যানোমিটার সিন্যাপ্টিক ক্লেফট শারীরিক গঠন (Synaptic Cleft Architecture):
          </span>
          <span className="text-[11px] font-mono text-cyan-400">
            ক্লেফট ট্রান্সমিটার পিক: {excitatoryPeakGlutamateMm.toFixed(3)} mM
          </span>
        </div>

        <div className="relative p-4 rounded-xl bg-slate-900 border border-slate-800 flex flex-col gap-3 select-none">
          {/* প্রি-সিন্যাপ্টিক টার্মিনাল */}
          <div className="p-3 rounded-lg bg-gradient-to-r from-rose-950/60 to-slate-900 border border-rose-800/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded bg-rose-900/60 text-rose-300 font-mono text-xs font-bold">
                প্রি-সিন্যাপ্টিক অ্যাক্সন টার্মিনাল
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Caᵥ চ্যানেল সক্রিয় | Ca²⁺: {excitatoryPeakCaUm.toFixed(1)} μM
              </span>
            </div>
            {/* ডক করা ভেসিকল আইকন */}
            <div className="flex items-center gap-1.5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={`dock-v-${i}`}
                  className="w-4 h-4 rounded-full bg-emerald-400/90 shadow-md shadow-emerald-900 flex items-center justify-center text-[8px] font-bold text-slate-950"
                >
                  •
                </div>
              ))}
              <span className="text-[10px] text-slate-400 ml-1">RRP ভেসিকল</span>
            </div>
          </div>

          {/* ২০nm সিন্যাপ্টিক ক্লেফট মধ্যবর্তী স্থান */}
          <div className="h-16 rounded-md bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 border border-dashed border-cyan-800/60 flex flex-col items-center justify-center relative overflow-hidden">
            <span className="text-[10px] font-mono text-cyan-400 tracking-wider">
              ২০ ন্যানোমিটার সিন্যাপ্টিক ক্লেফট (Synaptic Cleft) — রিআপটেক ক্লিয়ারেন্স: ১.২ ms
            </span>
            <div className="flex items-center gap-3 mt-1">
              <ArrowDown className="w-3.5 h-3.5 text-emerald-400 animate-bounce" />
              <span className="text-xs font-mono font-bold text-emerald-400">
                {synapseMode === 'Glutamate' ? 'গ্লুটামেট অণু ব্যাপন (AMPA বাইন্ডিং)' : 'GABA অণু ব্যাপন (Cl⁻ ইনফ্লাক্স)'}
              </span>
              <ArrowDown className="w-3.5 h-3.5 text-emerald-400 animate-bounce" />
            </div>

            {/* অণু ব্যাপন কণা অ্যানিমেশন */}
            {cleftMolecules && (
              <div className="flex items-center gap-2 mt-1">
                {Array.from({ length: 12 }).map((_, i) => (
                  <span
                    key={`mol-${i}`}
                    className={`w-1.5 h-1.5 rounded-full animate-ping ${
                      synapseMode === 'Glutamate' ? 'bg-emerald-400' : 'bg-indigo-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* পোস্ট-সিন্যাপ্টিক ডেনড্রাইটিক স্পাইন */}
          <div className="p-3 rounded-lg bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-800/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded bg-emerald-900/60 text-emerald-300 font-mono text-xs font-bold">
                পোস্ট-সিন্যাপ্টিক ডেনড্রাইটিক স্পাইন
              </span>
              <span className="text-xs text-slate-400 font-mono">
                {synapseMode === 'Glutamate'
                  ? `AMPA ওপেনিং ফ্র্যাকশন | EPSP পিক: ${excitatoryMaxEpspMv.toFixed(2)} mV`
                  : `GABA-A ওপেনিং | IPSP মিনিমাম: ${inhibitoryMinIpspMv.toFixed(2)} mV`}
              </span>
            </div>
            <div className="px-2.5 py-1 rounded bg-slate-950 border border-slate-700 text-xs font-mono font-bold text-cyan-300">
              V_post = {synapseMode === 'Glutamate' ? `+${excitatoryMaxEpspMv.toFixed(1)}` : inhibitoryMinIpspMv.toFixed(1)} mV
            </div>
          </div>
        </div>
      </div>

      {/* ক্রোনোলজিক্যাল টার্মিনাল লগ */}
      <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-xs">
        <div className="flex items-center justify-between text-slate-400 mb-2 border-b border-slate-800 pb-1.5">
          <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
            <Terminal className="w-3.5 h-3.5" /> সিন্যাপ্টিক বায়োকেমিস্ট্রি ও ভেসিকল ডায়নামিক্স লগ
          </span>
          <span className="text-[11px]">৬০ ms ট্র্যাকিং</span>
        </div>
        <pre className="text-slate-300 overflow-x-auto whitespace-pre leading-relaxed max-h-56 overflow-y-auto">
          {report.logOutput}
        </pre>
      </div>
    </div>
  );
};
