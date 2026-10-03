/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 10 Viewer: DendriticViewer — ডেনড্রাইটিক ক্যাবল ফিজিক্স, bAP ও STDP ভিজ্যুয়ালাইজার
 * 
 * লাইভ ফিচারস:
 *   ১. পিরামিডাল নিউরনের ৪-কম্পার্টমেন্ট ক্যাবল মডেল (Soma -> Basal -> Apical Trunk -> Apical Tuft)।
 *   ২. ব্যাক-প্রোপাগেটিং অ্যাকশন পটেনশিয়াল (bAP) বিপরীত সঞ্চালন মনিটর।
 *   ৩. Spike-Timing Dependent Plasticity (STDP) অ্যাসিমেট্রিক কার্ভ (Bi & Poo 1998)।
 *   ৪. ডেনড্রাইটিক ক্যালসিয়াম স্পাইক ও NMDA আনব্লক ফ্যাক্টর।
 */

import React, { useState, useEffect, useRef } from 'react';
import { GitBranch, Zap, Sparkles, Activity, Play, RotateCcw, ArrowRight } from 'lucide-react';
import { DendriticArbor, type ArborState } from '../biophysics/DendriticArbor';
import { PlasticityEngine } from '../biophysics/PlasticityEngine';
import { devLogger } from '../utils/devLogger';

export const DendriticViewer: React.FC = () => {
  const arborRef = useRef<DendriticArbor>(new DendriticArbor());
  const plasticityRef = useRef<PlasticityEngine>(new PlasticityEngine());

  const [arborState, setArborState] = useState<ArborState>(arborRef.current.getState());
  const [synWeight, setSynWeight] = useState<number>(1.0);
  const [stdpDeltaT, setStdpDeltaT] = useState<number>(15.0); // ms
  const [lastStdpResult, setLastStdpResult] = useState<{ dW: number; event: string }>({ dW: 0, event: 'Neutral' });
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [actionToast, setActionToast] = useState<string | null>(null);

  // লাইভ ভোল্টেজ ট্রেস হিস্ট্রি
  const historyRef = useRef<{ soma: number; trunk: number; tuft: number }[]>([]);

  useEffect(() => {
    let animId: number;

    const loop = () => {
      if (isSimulating) {
        // ০.১ ms টাইম স্টেপ
        const state = arborRef.current.step(0.1);
        setArborState({ ...state });

        historyRef.current.push({
          soma: state.somaVoltageMv,
          trunk: state.trunkVoltageMv,
          tuft: state.tuftVoltageMv,
        });
        if (historyRef.current.length > 150) {
          historyRef.current.shift();
        }
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isSimulating]);

  // সোমাতে স্পাইক ইনজেকশন (bAP পরীক্ষা)
  const triggerSomaSpike = () => {
    setActionToast('⚡ সোমাতে স্পাইক ইনজেক্ট করা হয়েছে -> bAP ট্রাঙ্ক বরাবর বিপরীতমুখী সঞ্চালিত হচ্ছে!');
    devLogger.addLog('cellular', 'DendriticCable', 'সোমাতে অ্যাকশন পটেনশিয়াল ইনজেকশন (+35 mV)। ব্যাক-প্রোপাগেশন (bAP) সক্রিয়।', {
      somaVoltage: +35.0,
      trunkVoltage: arborRef.current.getState().trunkVoltageMv,
    });
    let stepCount = 0;
    const interval = setInterval(() => {
      arborRef.current.step(0.1, +35.0);
      stepCount++;
      if (stepCount > 15) {
        clearInterval(interval);
      }
    }, 10);
    setTimeout(() => setActionToast(null), 3500);
  };

  // এপিক্যাল টাফটে সরাসরি সিন্যাপ্টিক ইনপুট
  const triggerTuftSynapse = () => {
    arborRef.current.step(0.5, undefined, 0, 45.0);
    setActionToast('🌿 এপিক্যাল টাফট ডেনড্রাইটে গ্লুটামেটার্জিক EPSP (+45 mV) উদ্দীপনা প্রযুক্ত!');
    devLogger.addLog('synapse', 'DendriticTuft', 'এপিক্যাল টাফটে সরাসরি সিন্যাপ্টিক ইনপুট প্রয়োগ (+45 mV)।', {
      tuftVoltage: arborRef.current.getState().tuftVoltageMv,
    });
    setTimeout(() => setActionToast(null), 3500);
  };

  // উভয় একসাথে (Coincidence Detection -> Dendritic Ca2+ Spike)
  const triggerCoincidence = () => {
    setActionToast('✨ কোইন্সিডেন্স ডিটেকশন! সোমা bAP ও টাফট EPSP যুগপত মিলিত হয়ে ডেনড্রাইটিক Ca²⁺ স্পাইক তৈরি করেছে!');
    devLogger.addLog('plasticity', 'CoincidenceDetection', 'কোইন্সিডেন্স শনাক্ত: সোমা bAP + এপিক্যাল টাফট EPSP যুগপত মিলিত। ডেনড্রাইটিক ক্যালসিয়াম স্পাইক ট্রিগারড।', {
      event: 'Dendritic Calcium Spike',
    });
    triggerSomaSpike();
    setTimeout(() => {
      arborRef.current.step(0.5, undefined, 0, 60.0);
    }, 20);
    setTimeout(() => setActionToast(null), 4000);
  };

  // STDP টেস্ট রান
  const runStdpTest = (deltaT: number) => {
    setStdpDeltaT(deltaT);
    const dW = plasticityRef.current.applySTDP(deltaT, 1.0);
    const weight = plasticityRef.current.getWeight();
    setSynWeight(weight);
    const event = deltaT > 0 ? 'LTP (স্মৃতি শক্তিশালী)' : 'LTD (স্মৃতি হ্রাস)';
    setLastStdpResult({ dW, event });
    setActionToast(`🧠 STDP প্রয়োগ (Δt = ${deltaT} ms): ${event} | সিন্যাপ্টিক ওজন w = ${weight.toFixed(3)}x`);
    devLogger.addLog('plasticity', 'STDP_Plasticity', `STDP প্রয়োগ (Δt = ${deltaT} ms): ${event} | dW = ${dW.toFixed(4)} | নতুন ওজন = ${weight.toFixed(3)}x`, {
      deltaT,
      dW,
      weight,
      event,
    });
    setTimeout(() => setActionToast(null), 3500);
  };

  const handleReset = () => {
    arborRef.current.reset();
    plasticityRef.current.reset();
    setSynWeight(1.0);
    setLastStdpResult({ dW: 0, event: 'Neutral' });
    historyRef.current = [];
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl p-3 sm:p-5 border border-slate-800 text-slate-200 shadow-xl space-y-4 sm:space-y-5 w-full min-w-0 overflow-hidden">
      {/* হেডার */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3 w-full min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-700/60 flex items-center justify-center text-cyan-400 shrink-0">
            <GitBranch className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              মডিউল ১০: ডেনড্রাইটিক ক্যাবল ফিজিক্স ও মিলি-সেকেন্ড STDP
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              মাল্টি-কম্পার্টমেন্ট ক্যাবল মডেল, ব্যাক-প্রোপাগেটিং bAP ও Bi &amp; Poo অ্যাসিমেট্রিক হেবিয়ান প্লাস্টিসিটি
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsSimulating(!isSimulating)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              isSimulating ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            {isSimulating ? 'পজ' : 'চালান'}
          </button>
          <button
            onClick={handleReset}
            className="p-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-700 transition cursor-pointer"
            title="রিসেট"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* লাইভ অ্যাকশন টোস্ট অ্যালার্ট */}
      {actionToast && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-cyan-950/80 border border-cyan-700/60 text-cyan-200 text-xs font-medium animate-pulse">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* প্রধান ৪-কম্পার্টমেন্ট ভোল্টেজ কার্ডস */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 w-full min-w-0">
        {/* ১. সোমা */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-rose-800/40 text-rose-300 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>১. সোমা (Soma Hillock)</span>
            <Zap className="w-3.5 h-3.5 text-rose-400" />
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-rose-400">
            {arborState.somaVoltageMv.toFixed(1)} mV
          </div>
          <div className="text-[10px] text-slate-400 truncate">
            {arborState.somaVoltageMv > 0 ? '⚡ অ্যাকশন পটেনশিয়াল' : 'রেস্টিং সোমা'}
          </div>
        </div>

        {/* ২. ব্যাসাল ডেনড্রাইট */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-indigo-800/40 text-indigo-300 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>২. ব্যাসাল ডেনড্রাইট</span>
            <GitBranch className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-indigo-400">
            {arborState.basalVoltageMv.toFixed(1)} mV
          </div>
          <div className="text-[10px] text-slate-400 truncate">প্রক্সিমাল ইনপুট গ্রাহক</div>
        </div>

        {/* ৩. এপিক্যাল ট্রাঙ্ক */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-cyan-800/40 text-cyan-300 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>৩. এপিক্যাল ট্রাঙ্ক (bAP)</span>
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-cyan-400">
            {arborState.trunkVoltageMv.toFixed(1)} mV
          </div>
          <div className="text-[10px] text-slate-400 truncate">
            bAP তীব্রতা: {(arborState.bapIntensity * 100).toFixed(0)}%
          </div>
        </div>

        {/* ৪. এপিক্যাল টাফট */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-amber-800/40 text-amber-300 min-w-0 overflow-hidden">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>৪. দূরবর্তী টাফট (Tuft)</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="text-xl font-mono font-bold mt-1 text-amber-400">
            {arborState.tuftVoltageMv.toFixed(1)} mV
          </div>
          <div className="text-[10px] text-slate-400 truncate">
            [Ca²⁺]: {arborState.tuftCalciumUm.toFixed(2)} μM {arborState.dendriticSpikeTriggered ? '🔥 Ca²⁺ Spike' : ''}
          </div>
        </div>
      </div>

      {/* মাঝখানের গ্রিড: ডেনড্রাইটিক ক্যাবল অসিলেশন ও STDP কন্ট্রোলার */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full min-w-0">
        {/* ডেনড্রাইটিক bAP মাল্টি-কম্পার্টমেন্ট গ্রাফ */}
        <div className="bg-slate-950 rounded-xl p-3.5 border border-slate-800 space-y-2.5 min-w-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              মাল্টি-কম্পার্টমেন্ট ক্যাবল ভোল্টেজ প্রোপাগেশন:
            </span>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className="text-rose-400">● সোমা</span>
              <span className="text-cyan-400">● ট্রাঙ্ক</span>
              <span className="text-amber-400">● টাফট</span>
            </div>
          </div>

          <div className="h-36 bg-slate-900/90 rounded-lg border border-slate-800 p-1 relative overflow-hidden">
            <svg className="w-full h-full">
              <line x1="0" y1="65%" x2="100%" y2="65%" stroke="#334155" strokeDasharray="3 3" />
              {/* সোমা ট্রেস (লাল) */}
              <polyline
                fill="none"
                stroke="#f43f5e"
                strokeWidth="1.8"
                points={historyRef.current
                  .map((pt, idx) => {
                    const x = (idx / 150) * 350;
                    const y = 130 - ((pt.soma - (-75)) / 115) * 130;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {/* ট্রাঙ্ক ট্রেস (সায়ান) */}
              <polyline
                fill="none"
                stroke="#06b6d4"
                strokeWidth="1.5"
                points={historyRef.current
                  .map((pt, idx) => {
                    const x = (idx / 150) * 350;
                    const y = 130 - ((pt.trunk - (-75)) / 115) * 130;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {/* টাফট ট্রেস (হলুদ) */}
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.5"
                points={historyRef.current
                  .map((pt, idx) => {
                    const x = (idx / 150) * 350;
                    const y = 130 - ((pt.tuft - (-75)) / 115) * 130;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            </svg>
          </div>

          {/* স্টিমুলেশন টেস্ট বোতাম */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              onClick={triggerSomaSpike}
              className="py-1.5 px-2 rounded-lg bg-rose-950/80 hover:bg-rose-900/90 border border-rose-700/60 text-rose-300 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
            >
              <Zap className="w-3 h-3" /> সোমা স্পাইক (bAP)
            </button>
            <button
              onClick={triggerTuftSynapse}
              className="py-1.5 px-2 rounded-lg bg-cyan-950/80 hover:bg-cyan-900/90 border border-cyan-700/60 text-cyan-300 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
            >
              <GitBranch className="w-3 h-3" /> টাফট সিন্যাপ্স
            </button>
            <button
              onClick={triggerCoincidence}
              className="py-1.5 px-2 rounded-lg bg-amber-950/80 hover:bg-amber-900/90 border border-amber-700/60 text-amber-300 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
            >
              <Sparkles className="w-3 h-3" /> কোইন্সিডেন্স (Ca²⁺)
            </button>
          </div>
        </div>

        {/* STDP মিলি-সেকেন্ড প্লাস্টিসিটি পরীক্ষাগার (Bi & Poo 1998) */}
        <div className="bg-slate-950 rounded-xl p-3.5 border border-slate-800 space-y-3 min-w-0 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              স্পাইক-টাইমিং ডিপেন্ডেন্ট প্লাস্টিসিটি (STDP):
            </span>
            <span className="text-xs font-mono font-bold text-amber-300">
              ওজন w: {synWeight.toFixed(3)}x
            </span>
          </div>

          <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800/80 space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-slate-400">স্পাইক টাইমিং ব্যবধান (Δt = t_post - t_pre):</span>
              <span className={`font-mono font-bold ${stdpDeltaT > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {stdpDeltaT > 0 ? `+${stdpDeltaT.toFixed(0)} ms (কজাল)` : `${stdpDeltaT.toFixed(0)} ms (অ-কজাল)`}
              </span>
            </div>

            <input
              type="range"
              min="-50"
              max="50"
              step="1"
              value={stdpDeltaT}
              onChange={(e) => runStdpTest(parseFloat(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />

            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>-৫০ ms (LTD অবক্ষয়)</span>
              <span>০ ms</span>
              <span>+৫০ ms (LTP সুদৃঢ়করণ)</span>
            </div>
          </div>

          {/* কুইক STDP বাটন */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => runStdpTest(+10)}
              className="py-1.5 rounded bg-emerald-950/80 hover:bg-emerald-900/90 border border-emerald-700/60 text-emerald-300 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
            >
              <ArrowRight className="w-3 h-3" /> Pre $\to$ Post (+১০ms LTP)
            </button>
            <button
              onClick={() => runStdpTest(-10)}
              className="py-1.5 rounded bg-rose-950/80 hover:bg-rose-900/90 border border-rose-700/60 text-rose-300 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1"
            >
              <ArrowRight className="w-3 h-3" /> Post $\to$ Pre (-১০ms LTD)
            </button>
          </div>

          <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-900 border border-slate-800">
            <span className="text-slate-400">সর্বশেষ প্লাস্টিসিটি ইভেন্ট:</span>
            <span className={`font-semibold font-mono ${lastStdpResult.dW > 0 ? 'text-emerald-400' : lastStdpResult.dW < 0 ? 'text-rose-400' : 'text-slate-400'}`}>
              {lastStdpResult.event} ({lastStdpResult.dW > 0 ? `+${lastStdpResult.dW.toFixed(3)}` : lastStdpResult.dW.toFixed(3)})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
