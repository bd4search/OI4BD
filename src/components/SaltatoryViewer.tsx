/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * সল্টেটরি কন্ডাকশন ও মায়েলিনেশন ভিউয়ার (Saltatory Conduction & Myelination Viewer)
 * অ্যাক্সন হিলক হতে টার্মিনাল পর্যন্ত ৫টি র‍্যানভিয়ার পর্বে স্পাইক সঞ্চালন, অ্যানিমেটেড জাম্পিং ও মোবাইল সেন্ট্রাল লগিং।
 */

import React, { useState, useEffect, useRef } from 'react';
import { FastForward, Zap, ShieldCheck, RefreshCw, Terminal, Layers, ArrowRight, Sparkles } from 'lucide-react';
import { runSaltatoryConductionSimulation, type SaltatoryComparisonReport } from '../biophysics/testRunnerSaltatory';
import { devLogger } from '../utils/devLogger';

export const SaltatoryViewer: React.FC = () => {
  const [pulseAmp, setPulseAmp] = useState<number>(15.0);
  const [pulseDur, setPulseDur] = useState<number>(1.5);
  const [report, setReport] = useState<SaltatoryComparisonReport>(() =>
    runSaltatoryConductionSimulation(15.0, 1.5)
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeNodeIndex, setActiveNodeIndex] = useState<number>(-1);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const animTimerRef = useRef<number | null>(null);

  const handleRun = (customAmp?: number, customDur?: number) => {
    const amp = customAmp !== undefined ? customAmp : pulseAmp;
    const dur = customDur !== undefined ? customDur : pulseDur;
    if (customAmp !== undefined) setPulseAmp(customAmp);
    if (customDur !== undefined) setPulseDur(customDur);

    setIsRunning(true);
    setActiveNodeIndex(0);
    setActionToast(`সল্টেটরি জাম্পিং শুরু (স্টিমুলাস: ${amp} nA)...`);

    // বায়োফিজিক্যাল ক্যালকুলেশন
    const res = runSaltatoryConductionSimulation(amp, dur);
    setReport(res);

    // সেন্ট্রাল মোবাইল লগিং
    devLogger.addLog(
      'circuit',
      'SaltatoryAxon',
      `সল্টেটরি অ্যাক্সন স্পাইক সঞ্চালন: হিলক ইনপুট=${amp} nA (${dur} ms) | টার্মিনাল স্পাইক=${res.myelinatedNodes[4].peakVoltageMv.toFixed(1)} mV | ল্যাটেন্সি=${res.timeDelayMyelinatedMs.toFixed(2)} ms | সল্টেটরি ত্বরণ=${res.speedupRatio.toFixed(1)}x গুণ দ্রুত | অক্ষত=${res.passedSaltatoryConduction ? 'হ্যাঁ' : 'না'}`,
      {
        pulseAmp: amp,
        pulseDur: dur,
        speedupRatio: res.speedupRatio,
        terminalPeakMv: res.myelinatedNodes[4].peakVoltageMv,
        latencyMs: res.timeDelayMyelinatedMs,
        passedSaltatoryConduction: res.passedSaltatoryConduction,
      }
    );

    // নোড-টু-নোড জাম্পিং অ্যানিমেশন
    if (animTimerRef.current) clearInterval(animTimerRef.current);
    let step = 0;
    animTimerRef.current = window.setInterval(() => {
      step++;
      if (step <= 4) {
        setActiveNodeIndex(step);
      } else {
        if (animTimerRef.current) clearInterval(animTimerRef.current);
        setIsRunning(false);
        setActiveNodeIndex(-1);
        setActionToast(
          `✓ সল্টেটরি সঞ্চালন সম্পন্ন! গতি: ${res.speedupRatio.toFixed(1)}x দ্রুত (টার্মিনাল নোড ৪ বিভব: ${res.myelinatedNodes[4].peakVoltageMv.toFixed(1)} mV)`
        );
        setTimeout(() => setActionToast(null), 3500);
      }
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (animTimerRef.current) clearInterval(animTimerRef.current);
    };
  }, []);

  const { myelinatedNodes, speedupRatio, timeDelayMyelinatedMs } = report;

  return (
    <div className="bg-slate-900/90 rounded-2xl p-3 sm:p-5 border border-slate-800 text-slate-200 shadow-xl space-y-4 sm:space-y-5 w-full min-w-0 overflow-hidden">
      {/* হেডার */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-950 border border-indigo-700/60 flex items-center justify-center text-indigo-400 shrink-0">
            <FastForward className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              মডিউল ৩: সল্টেটরি কন্ডাকশন ও মায়েলিনেশন ইঞ্জিন (Saltatory Conduction Engine)
            </h3>
            <p className="text-xs text-slate-400">
              অ্যাক্সন হিলক হতে ৫টি Node of Ranvier-এ স্পাইক লাফিয়ে সঞ্চালন ও অলিগোডেনড্রোসাইট ইনসুলেশন
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* দ্রুত প্রিসেট বাটন */}
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px] mr-1">পালস:</span>
            <button
              onClick={() => handleRun(15, 1.5)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 15 ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-indigo-300'
              }`}
            >
              স্বাভাবিক (১৫nA)
            </button>
            <button
              onClick={() => handleRun(22, 2.0)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 22 ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-indigo-300'
              }`}
            >
              তীব্র (২২nA)
            </button>
            <button
              onClick={() => handleRun(8, 1.0)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 8 ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-indigo-300'
              }`}
            >
              দুর্বল (৮nA)
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <input
              type="number"
              step="1"
              min="5"
              max="30"
              value={pulseAmp}
              onChange={(e) => setPulseAmp(Number(e.target.value))}
              className="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-indigo-300 font-mono text-xs"
            />
            <span className="text-slate-400 text-[11px]">nA</span>
          </div>

          <button
            onClick={() => handleRun()}
            disabled={isRunning}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold shadow transition cursor-pointer ${
              isRunning
                ? 'bg-indigo-900 text-indigo-200 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 active:scale-95'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            {isRunning ? 'সঞ্চালন চলছে...' : 'সল্টেটরি জাম্প চালান'}
          </button>
        </div>
      </div>

      {/* লাইভ টোস্ট অ্যালার্ট */}
      {actionToast && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-indigo-950/80 border border-indigo-700/60 text-indigo-200 text-xs font-medium animate-pulse">
          <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* প্রধান মেট্রিক কার্ডস */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl border border-indigo-800/60 bg-indigo-950/40 text-indigo-300">
          <div className="flex items-center gap-2 text-xs font-bold">
            <FastForward className="w-4 h-4 text-indigo-400" />
            সল্টেটরি ত্বরণ (Speedup)
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-indigo-400">
            {speedupRatio.toFixed(1)}x গুণ দ্রুত
          </div>
          <div className="text-[10px] text-slate-400">মায়েলিনহীন অ্যাক্সনের তুলনায়</div>
        </div>

        <div className="p-3 rounded-xl border border-emerald-800/60 bg-emerald-950/40 text-emerald-300">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Zap className="w-4 h-4 text-emerald-400" />
            টার্মিনাল স্পাইক (Node 4)
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-emerald-400">
            {myelinatedNodes[4].peakVoltageMv.toFixed(1)} mV
          </div>
          <div className="text-[10px] text-slate-400">সম্পূর্ণ অক্ষত স্পাইক রিজেনারেশন</div>
        </div>

        <div className="p-3 rounded-xl border border-cyan-800/60 bg-cyan-950/40 text-cyan-300">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Layers className="w-4 h-4 text-cyan-400" />
            মায়েলিনেটেড ল্যাটেন্সি (Δt)
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-cyan-400">
            {timeDelayMyelinatedMs.toFixed(2)} ms
          </div>
          <div className="text-[10px] text-slate-400">নোড ০ হতে নোড ৪ পর্যন্ত বিলম্ব</div>
        </div>

        <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-300">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            অলিগোডেনড্রোসাইট মায়েলিন
          </div>
          <div className="text-sm font-mono font-bold mt-1 text-amber-400">
            ৫০x কম ক্যাপাসিট্যান্স
          </div>
          <div className="text-[10px] text-slate-400">C_m = ০.০২ nF, R_m ৬০x বৃদ্ধি</div>
        </div>
      </div>

      {/* অ্যাক্সন ট্র‍্যাক্ট ভিজ্যুয়াল স্কিম্যাটিক */}
      <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            অ্যাক্সন ট্র‍্যাক্ট শারীরিক নকশা ও র‍্যানভিয়ারের পর্ব (Node of Ranvier):
          </span>
          <span className="text-[11px] font-mono text-cyan-400">
            দৈর্ঘ্য: ৬০০ μm | ৫টি সক্রিয় নোড
          </span>
        </div>

        {/* ফিজিক্যাল স্কিম্যাটিক বার ও লাইভ অ্যানিমেটেড জাম্পিং */}
        <div className="relative py-4 px-2 bg-slate-900/80 rounded-lg border border-slate-800/80 flex items-center justify-between overflow-x-auto">
          {myelinatedNodes.map((node, idx) => {
            const isCurrentlyActive = activeNodeIndex === idx;
            return (
              <React.Fragment key={`schematic-node-${idx}`}>
                {/* নোড অব র‍্যানভিয়ার */}
                <div className="flex flex-col items-center z-10 shrink-0">
                  <div
                    className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                      isCurrentlyActive
                        ? 'bg-amber-400 border-white shadow-xl shadow-amber-400/80 scale-125'
                        : 'bg-rose-600 border-rose-300 shadow-lg shadow-rose-900/50'
                    }`}
                  >
                    <Zap
                      className={`w-4 h-4 ${
                        isCurrentlyActive ? 'text-slate-950 animate-bounce' : 'text-white'
                      }`}
                    />
                  </div>
                  <span className={`text-[10px] font-bold mt-1 ${isCurrentlyActive ? 'text-amber-300' : 'text-slate-200'}`}>
                    Node {idx}
                  </span>
                  <span className="text-[9px] font-mono text-rose-300">
                    {node.peakVoltageMv.toFixed(0)}mV
                  </span>
                  <span className="text-[8px] font-mono text-slate-400">
                    {node.peakTimeMs ? `${node.peakTimeMs.toFixed(1)}ms` : '-'}
                  </span>
                </div>

                {/* মায়েলিনেটেড ইন্টারনোড (যদি শেষ নোড না হয়) */}
                {idx < myelinatedNodes.length - 1 && (
                  <div className="flex-1 mx-2 relative flex flex-col items-center min-w-[70px]">
                    <div className="w-full h-5 rounded-md bg-gradient-to-r from-amber-500/80 via-amber-400/90 to-amber-500/80 border border-amber-300 shadow-md flex items-center justify-center">
                      <span className="text-[8px] font-bold text-slate-950 uppercase tracking-widest truncate px-1">
                        মায়েলিন ইনসুলেশন
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 text-[9px] text-cyan-400 font-mono mt-0.5">
                      <span>লাফিয়ে সঞ্চালন</span>
                      <ArrowRight className="w-2.5 h-2.5" />
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* ক্রোনোলজিক্যাল টার্মিনাল লগ */}
      <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-xs">
        <div className="flex items-center justify-between text-slate-400 mb-2 border-b border-slate-800 pb-1.5">
          <span className="flex items-center gap-1.5 text-indigo-400 font-semibold">
            <Terminal className="w-3.5 h-3.5" /> সল্টেটরি কন্ডাকশন ও বেগ বিশ্লেষণ লগ (Node-to-node Trace)
          </span>
          <span className="text-[11px]">৫টি নোড / ২৫ ms ট্র্যাকিং</span>
        </div>
        <pre className="text-slate-300 overflow-x-auto whitespace-pre leading-relaxed max-h-56 overflow-y-auto">
          {report.logOutput}
        </pre>
      </div>
    </div>
  );
};
