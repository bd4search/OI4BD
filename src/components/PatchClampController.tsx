/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * প্যাচ-ক্ল্যাম্প ইলেক্ট্রোফিজিওলজি কন্ট্রোলার (Patch-Clamp Pipette Controller)
 * নিউরনের মেমব্রেনে কারেন্ট ইনজেকশন, পালস টেস্ট এবং ক্যাপাসিট্যান্স অ্যাডজাস্টমেন্ট।
 */

import React, { useState } from 'react';
import { Zap, Play, RotateCcw, Activity } from 'lucide-react';
import type { MembraneState } from '../biophysics/CellMembrane';

interface PatchClampControllerProps {
  state: MembraneState;
  onInjectCurrent: (pA: number) => void;
  onTriggerPulse: (pA: number, durationMs: number) => void;
  onUpdateSurfaceArea: (areaUm2: number) => void;
  onUpdateCapacitance: (ufPerCm2: number) => void;
  onReset: () => void;
}

export const PatchClampController: React.FC<PatchClampControllerProps> = ({
  state,
  onInjectCurrent,
  onTriggerPulse,
  onUpdateSurfaceArea,
  onUpdateCapacitance,
  onReset,
}) => {
  const [pulseAmp, setPulseAmp] = useState<number>(30);
  const [pulseDur, setPulseDur] = useState<number>(40);
  const [areaSlider, setAreaSlider] = useState<number>(1200);
  const [capSlider, setCapSlider] = useState<number>(1.0);

  return (
    <div className="bg-slate-900/90 rounded-xl p-3 sm:p-4 border border-slate-800 text-slate-200 shadow-xl space-y-4 w-full min-w-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          <h3 className="text-sm font-semibold text-white">প্যাচ-ক্ল্যাম্প ইলেক্ট্রোড ও স্টিমুলেটর</h3>
        </div>
        <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/40">
          ইনজেকশন: {state.injectedCurrentPa.toFixed(1)} pA
        </span>
      </div>

      {/* কুইক পালস ইনজেকশন বাটন */}
      <div>
        <label className="text-xs font-medium text-slate-400 mb-2 block">
          কুইক স্টিমুলাস পালস (Depolarizing / Hyperpolarizing Pulses):
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            onClick={() => onTriggerPulse(25, 40)}
            className="px-2 py-1.5 rounded bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-700/60 text-emerald-300 text-xs font-mono font-medium transition cursor-pointer flex items-center justify-center gap-1"
          >
            <Play className="w-3 h-3" /> +25 pA (40ms)
          </button>
          <button
            onClick={() => onTriggerPulse(50, 60)}
            className="px-2 py-1.5 rounded bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-700/60 text-emerald-300 text-xs font-mono font-medium transition cursor-pointer flex items-center justify-center gap-1"
          >
            <Play className="w-3 h-3" /> +50 pA (60ms)
          </button>
          <button
            onClick={() => onTriggerPulse(-25, 40)}
            className="px-2 py-1.5 rounded bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-700/60 text-indigo-300 text-xs font-mono font-medium transition cursor-pointer flex items-center justify-center gap-1"
          >
            <Play className="w-3 h-3" /> -25 pA (হাইপার)
          </button>
          <button
            onClick={() => onTriggerPulse(-50, 60)}
            className="px-2 py-1.5 rounded bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-700/60 text-indigo-300 text-xs font-mono font-medium transition cursor-pointer flex items-center justify-center gap-1"
          >
            <Play className="w-3 h-3" /> -50 pA (হাইপার)
          </button>
        </div>
      </div>

      {/* কাস্টম পালস কনফিগ */}
      <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800/80 space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-300 font-medium">কাস্টম স্টিমুলাস অ্যাম্প্লিটিউড:</span>
          <span className="font-mono text-cyan-400">{pulseAmp} pA ({pulseDur} ms)</span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="range"
            min="-100"
            max="100"
            step="5"
            value={pulseAmp}
            onChange={(e) => setPulseAmp(Number(e.target.value))}
            className="flex-1 accent-cyan-400 cursor-pointer"
          />
          <button
            onClick={() => onTriggerPulse(pulseAmp, pulseDur)}
            className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-medium transition cursor-pointer"
          >
            পালস প্রয়োগ
          </button>
        </div>

        {/* কন্টিনিউয়াস কারেন্ট ক্ল্যাম্প স্লাইডার */}
        <div className="pt-2 border-t border-slate-800/80">
          <div className="flex justify-between items-center text-xs mb-1">
            <span className="text-slate-400">ধারাবাহিক ডিসি কারেন্ট (DC Clamp):</span>
            <span className="font-mono text-amber-400">{state.injectedCurrentPa.toFixed(0)} pA</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="-60"
              max="60"
              step="2"
              value={state.injectedCurrentPa}
              onChange={(e) => onInjectCurrent(Number(e.target.value))}
              className="flex-1 accent-amber-400 cursor-pointer"
            />
            <button
              onClick={() => onInjectCurrent(0)}
              className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] rounded transition"
            >
              শূন্য (0)
            </button>
          </div>
        </div>
      </div>

      {/* ফিজিক্যাল মেমব্রেন ডায়মেনশন */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400">সোমা সারফেস এরিয়া:</span>
            <span className="font-mono text-slate-200">{areaSlider} μm²</span>
          </div>
          <input
            type="range"
            min="400"
            max="4000"
            step="100"
            value={areaSlider}
            onChange={(e) => {
              const val = Number(e.target.value);
              setAreaSlider(val);
              onUpdateSurfaceArea(val);
            }}
            className="w-full accent-indigo-400 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-slate-400">লিপিড ক্যাপাসিট্যান্স:</span>
            <span className="font-mono text-slate-200">{capSlider.toFixed(2)} μF/cm²</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="2.0"
            step="0.1"
            value={capSlider}
            onChange={(e) => {
              const val = Number(e.target.value);
              setCapSlider(val);
              onUpdateCapacitance(val);
            }}
            className="w-full accent-indigo-400 cursor-pointer"
          />
        </div>
      </div>

      {/* মেমব্রেন টাইম কনস্ট্যান্ট ও ওহমিক রিডআউট */}
      <div className="flex items-center justify-between p-2.5 bg-slate-950/80 rounded-lg border border-slate-800 text-xs">
        <div className="flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-300">টাইম কনস্ট্যান্ট (τ = R_m × C_m):</span>
        </div>
        <span className="font-mono text-cyan-300 font-bold">
          {state.timeConstantTauMs.toFixed(2)} ms
        </span>
        <button
          onClick={onReset}
          className="flex items-center gap-1 px-2 py-1 rounded bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 text-[11px] transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> রিস্টোর V_rest
        </button>
      </div>
    </div>
  );
};
