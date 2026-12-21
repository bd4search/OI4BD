/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * সল্টেটরি কন্ডাকশন ও মায়েলিনেশন ভিউয়ার (Saltatory Conduction & Myelination Viewer)
 * অ্যাক্সন হিলক হতে টার্মিনাল পর্যন্ত ৫টি র‍্যানভিয়ার পর্বে স্পাইক সঞ্চালন, অ্যানিমেটেড জাম্পিং ও মোবাইল সেন্ট্রাল লগিং।
 */

import React, { useState, useEffect, useRef } from 'react';
import { FastForward, Zap, ShieldCheck, RefreshCw, Terminal, Layers, ArrowRight, Sparkles } from 'lucide-react';
import { runCorticalConductionSimulation, type SaltatoryComparisonReport } from '../biophysics/testRunnerSaltatory';
import { devLogger } from '../utils/devLogger';
import { formatDiagnosticMetric as metric } from '../utils/diagnosticFormatting';

export const SaltatoryViewer: React.FC = () => {
  const [pulseAmp, setPulseAmp] = useState<number>(0.2);
  const [pulseDur, setPulseDur] = useState<number>(1.5);
  const [report, setReport] = useState<SaltatoryComparisonReport>(() =>
    runCorticalConductionSimulation(0.2, 1.5)
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeNodeIndex, setActiveNodeIndex] = useState<number>(-1);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);

  const animTimerRef = useRef<number | null>(null);

  const handleRun = (customAmp?: number, customDur?: number) => {
    const amp = customAmp !== undefined ? customAmp : pulseAmp;
    const dur = customDur !== undefined ? customDur : pulseDur;
    if (customAmp !== undefined) setPulseAmp(customAmp);
    if (customDur !== undefined) setPulseDur(customDur);

    setIsRunning(true);
    setRunError(null);
    setActiveNodeIndex(0);
    setActionToast(`সল্টেটরি জাম্পিং শুরু (স্টিমুলাস: ${amp} nA)...`);

    // বায়োফিজিক্যাল ক্যালকুলেশন
    let res: SaltatoryComparisonReport;
    try { res = runCorticalConductionSimulation(amp, dur); }
    catch (error) {
      setIsRunning(false); setActiveNodeIndex(-1);
      const message = error instanceof Error ? error.message : String(error);
      setRunError(message); setActionToast(`পরীক্ষা হয়নি: ${message}`);
      devLogger.addLog('error', 'SaltatoryAxon', 'নতুন পরীক্ষা হয়নি; পুরোনো ফল retained', { error: message, pulseAmp: amp, pulseDur: dur });
      return;
    }
    setReport(res);
    setActiveNodeIndex(res.myelinatedNodes[0].passedSpike ? 0 : -1);

    // সেন্ট্রাল মোবাইল লগিং
    devLogger.addLog(
      'circuit',
      'SaltatoryAxon',
      `সল্টেটরি অ্যাক্সন পরীক্ষা: ইনপুট=${amp} nA (${dur} ms) | টার্মিনাল=${res.myelinatedNodes.at(-1)!.peakVoltageMv.toFixed(1)} mV | ল্যাটেন্সি=${metric(res.timeDelayMyelinatedMs, 2, ' ms')} | গতির অনুপাত=${metric(res.speedupRatio, 2, 'x')} | সঞ্চালন=${res.passedSaltatoryConduction ? 'সফল' : 'ব্যর্থ'}`,
      {
        pulseAmp: amp,
        pulseDur: dur,
        speedupRatio: res.speedupRatio,
        terminalPeakMv: res.myelinatedNodes.at(-1)!.peakVoltageMv,
        profile: res.profile,
        model: res.model,
        latencyMs: res.timeDelayMyelinatedMs,
        passedSaltatoryConduction: res.passedSaltatoryConduction,
      }
    );

    // নোড-টু-নোড জাম্পিং অ্যানিমেশন
    if (animTimerRef.current) clearInterval(animTimerRef.current);
    let step = 0;
    animTimerRef.current = window.setInterval(() => {
      step++;
      if (step < res.myelinatedNodes.length) {
        setActiveNodeIndex(res.myelinatedNodes[step].passedSpike ? step : -1);
      } else {
        if (animTimerRef.current) clearInterval(animTimerRef.current);
        setIsRunning(false);
        setActiveNodeIndex(-1);
        setActionToast(
          res.passedSaltatoryConduction
            ? `সঞ্চালন পাওয়া গেছে; গতির অনুপাত: ${metric(res.speedupRatio, 2, 'x')}`
            : '⚠ সঞ্চালন ব্যর্থ: টার্মিনালে স্পাইক পৌঁছায়নি। গতি অনুমান করা হয়নি।'
        );
        setTimeout(() => setActionToast(null), 3500);
      }
    }, 60);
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
              ২১ নোডের cortical-geometry HH hybrid; মানব অ্যাক্সনের anatomical validation নয়
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* দ্রুত প্রিসেট বাটন */}
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px] mr-1">পালস:</span>
            <button
              onClick={() => handleRun(0.2, 1.5)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 0.2 ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-indigo-300'
              }`}
            >
              পরীক্ষা (০.২nA)
            </button>
            <button
              onClick={() => handleRun(0.3, 2.0)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 0.3 ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-indigo-300'
              }`}
            >
              বেশি (০.৩nA)
            </button>
            <button
              onClick={() => handleRun(0.05, 1.0)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 0.05 ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-indigo-300'
              }`}
            >
              কম (০.০৫nA)
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <input
              type="number"
              step="0.01"
              min="0"
              max="0.5"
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
      {runError && <p role="alert" className="text-xs text-amber-300">এই অনুরোধের নতুন ফল নেই; নিচে আগের পরীক্ষার ফল দেখানো হচ্ছে।</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl border border-indigo-800/60 bg-indigo-950/40 text-indigo-300">
          <div className="flex items-center gap-2 text-xs font-bold">
            <FastForward className="w-4 h-4 text-indigo-400" />
            সল্টেটরি ত্বরণ (Speedup)
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-indigo-400">
            {metric(speedupRatio, 2, 'x')}
          </div>
          <div className="text-[10px] text-slate-400">মায়েলিনহীন অ্যাক্সনের তুলনায়</div>
          <div className="text-[10px] text-amber-300">{report.passedVelocityAcceleration ? '২x gate পাশ' : '২x gate পাশ হয়নি'}</div>
        </div>

        <div className="p-3 rounded-xl border border-emerald-800/60 bg-emerald-950/40 text-emerald-300">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Zap className="w-4 h-4 text-emerald-400" />
            টার্মিনাল স্পাইক (Node {myelinatedNodes.length - 1})
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-emerald-400">
            {myelinatedNodes.at(-1)!.peakVoltageMv.toFixed(1)} mV
          </div>
          <div className="text-[10px] text-slate-400">{report.passedSaltatoryConduction ? 'সব নোডে স্পাইক পাওয়া গেছে' : 'সঞ্চালন যাচাই ব্যর্থ'}</div>
        </div>

        <div className="p-3 rounded-xl border border-cyan-800/60 bg-cyan-950/40 text-cyan-300">
          <div className="flex items-center gap-2 text-xs font-bold">
            <Layers className="w-4 h-4 text-cyan-400" />
            মায়েলিনেটেড ল্যাটেন্সি (Δt)
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-cyan-400">
            {metric(timeDelayMyelinatedMs, 2, ' ms')}
          </div>
          <div className="text-[10px] text-slate-400">নোড ০ হতে নোড {myelinatedNodes.length - 1} পর্যন্ত বিলম্ব</div>
        </div>

        <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/60 text-slate-300">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            অলিগোডেনড্রোসাইট মায়েলিন
          </div>
          <div className="text-sm font-mono font-bold mt-1 text-amber-400">
            ৫০x কম ক্যাপাসিট্যান্স
          </div>
          <div className="text-[10px] text-slate-400">C_m ক্ষেত্রফল থেকে; leak conductance ৬০x কম</div>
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
            মাপার দূরত্ব: {myelinatedNodes.at(-1)!.positionMicrons - myelinatedNodes[0].positionMicrons} μm | মোট cable: {report.model.physicalLengthMicrons} μm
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
          <span className="text-[11px]">{myelinatedNodes.length}টি নোড / ২৫ ms ট্র্যাকিং</span>
        </div>
        <pre className="text-slate-300 overflow-x-auto whitespace-pre leading-relaxed max-h-56 overflow-y-auto">
          {report.logOutput}
        </pre>
      </div>
    </div>
  );
};
