/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ফসফোলিপিড বাইলেয়ার ও আয়ন চ্যানেল ভিজ্যুয়ালাইজার (Lipid Bilayer Visualizer)
 * মেমব্রেন পটেনশিয়াল, সারফেস চার্জ এবং লিক আয়ন ফ্লাক্স প্রদর্শন।
 */

import React from 'react';
import type { MembraneState } from '../biophysics/CellMembrane';
import type { PhysiologicalEnvironment } from '../biophysics/constants';

interface LipidBilayerVisualizerProps {
  state: MembraneState;
  env: PhysiologicalEnvironment;
}

export const LipidBilayerVisualizer: React.FC<LipidBilayerVisualizerProps> = ({ state, env }) => {
  const { membranePotentialMv, nernstPotentials, ionicCurrents } = state;

  // ভেতরের মেমব্রেন ঋণাত্মক কি না (সাধারণত -70 mV তে ঋণাত্মক)
  const isInsideNegative = membranePotentialMv < 0;
  const absVm = Math.abs(membranePotentialMv);

  // চার্জের তীব্রতা স্কেলিং
  const chargeOpacity = Math.min(1, Math.max(0.2, absVm / 90));

  // ড্রাইভিং ফোর্স: V_m - E_ion
  const driveK = membranePotentialMv - nernstPotentials.eK;   // যেমন -70 - (-95) = +25 mV (বাইরে বের হওয়ার চাপ)
  const driveNa = membranePotentialMv - nernstPotentials.eNa; // যেমন -70 - (+66) = -136 mV (ভেতরে ঢোকার তীব্র চাপ)
  const driveCl = membranePotentialMv - nernstPotentials.eCl; // যেমন -70 - (-64) = -6 mV (সামান্য ফ্লাক্স)

  return (
    <div className="w-full min-w-0 overflow-hidden bg-slate-900/90 rounded-xl p-3 sm:p-4 border border-slate-800 text-slate-200 shadow-xl">
      <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <h3 className="text-sm font-semibold text-white tracking-wide">
            ফসফোলিপিড বাইলেয়ার ও তড়িৎ-রাসায়নিক গ্রেডিয়েন্ট
          </h3>
        </div>
        <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/50">
          বাইলেন্থ ক্যাপাসিট্যান্স: {state.capacitancePf.toFixed(1)} pF
        </span>
      </div>

      {/* প্রধান মেমব্রেন ডায়াগ্রাম */}
      <div className="relative w-full h-56 bg-slate-950 rounded-lg overflow-hidden border border-slate-800/80 flex flex-col justify-between p-3 select-none">
        
        {/* বহিঃকোষীয় স্থান (Extracellular Fluid / ECF) */}
        <div className="flex-1 flex flex-col justify-between pb-1">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-emerald-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
              বহিঃকোষীয় তরল (ECF - Extracellular Fluid)
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              [Na⁺]₀: {env.Na.extracellular}mM | [K⁺]₀: {env.K.extracellular}mM | [Cl⁻]₀: {env.Cl.extracellular}mM
            </span>
          </div>

          {/* বহিঃস্থ সারফেস চার্জ স্তর (+ বা -) */}
          <div className="flex justify-around items-center py-1">
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={`ecf-charge-${i}`}
                style={{ opacity: chargeOpacity }}
                className={`text-xs font-bold font-mono px-1 rounded ${
                  isInsideNegative ? 'text-rose-400 bg-rose-950/40' : 'text-blue-400 bg-blue-950/40'
                }`}
              >
                {isInsideNegative ? '+' : '-'}
              </span>
            ))}
          </div>
        </div>

        {/* লিপিড বাইলেয়ার ও প্রোটিন চ্যানেল এলাকা */}
        <div className="relative h-16 w-full my-1">
          {/* ফসফোলিপিড হেড উপরের স্তর (Hydrophilic heads) */}
          <div className="absolute top-0 left-0 right-0 h-3 flex justify-between px-1">
            {Array.from({ length: 36 }).map((_, i) => (
              <div key={`head-top-${i}`} className="w-2 h-2 rounded-full bg-amber-400/80 shadow-sm" />
            ))}
          </div>

          {/* হাইড্রোফোবিক ফ্যাটি অ্যাসিড টেইল (Hydrophobic tails / Dielectric core) */}
          <div className="absolute top-2.5 bottom-2.5 left-0 right-0 bg-gradient-to-b from-amber-900/30 via-slate-900 to-amber-900/30 flex items-center justify-center">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">
              লিপিড কোর (ডাই-ইলেকট্রিক ইনসুলেটর: ১.০ μF/cm²)
            </span>
          </div>

          {/* লিপিড হেড নিচের স্তর */}
          <div className="absolute bottom-0 left-0 right-0 h-3 flex justify-between px-1">
            {Array.from({ length: 36 }).map((_, i) => (
              <div key={`head-bottom-${i}`} className="w-2 h-2 rounded-full bg-amber-400/80 shadow-sm" />
            ))}
          </div>

          {/* চ্যানেল ১: K+ লিক চ্যানেল */}
          <div className="absolute top-0 bottom-0 left-[20%] w-10 bg-indigo-600/90 rounded border border-indigo-400 flex flex-col items-center justify-center z-10 shadow-lg">
            <span className="text-[10px] font-bold text-white leading-none">K⁺</span>
            <span className="text-[8px] text-indigo-200">লিক</span>
            <span className="text-[10px] text-indigo-200 font-mono">
              {driveK > 0 ? '↑' : '↓'}
            </span>
          </div>

          {/* চ্যানেল ২: Na+ লিক চ্যানেল */}
          <div className="absolute top-0 bottom-0 left-[50%] w-10 bg-rose-600/90 rounded border border-rose-400 flex flex-col items-center justify-center z-10 shadow-lg">
            <span className="text-[10px] font-bold text-white leading-none">Na⁺</span>
            <span className="text-[8px] text-rose-200">লিক</span>
            <span className="text-[10px] text-rose-200 font-mono">
              {driveNa < 0 ? '↓' : '↑'}
            </span>
          </div>

          {/* চ্যানেল ৩: Cl- লিক চ্যানেল */}
          <div className="absolute top-0 bottom-0 left-[80%] w-10 bg-emerald-600/90 rounded border border-emerald-400 flex flex-col items-center justify-center z-10 shadow-lg">
            <span className="text-[10px] font-bold text-white leading-none">Cl⁻</span>
            <span className="text-[8px] text-emerald-200">লিক</span>
            <span className="text-[10px] text-emerald-200 font-mono">
              {driveCl < 0 ? '↓' : '↑'}
            </span>
          </div>
        </div>

        {/* অন্তঃকোষীয় স্থান (Intracellular Cytosol / ICF) */}
        <div className="flex-1 flex flex-col justify-between pt-1">
          {/* ভেতরের মেমব্রেন চার্জ স্তর (- বা +) */}
          <div className="flex justify-around items-center py-1">
            {Array.from({ length: 14 }).map((_, i) => (
              <span
                key={`icf-charge-${i}`}
                style={{ opacity: chargeOpacity }}
                className={`text-xs font-bold font-mono px-1 rounded ${
                  isInsideNegative ? 'text-blue-400 bg-blue-950/40' : 'text-rose-400 bg-rose-950/40'
                }`}
              >
                {isInsideNegative ? '-' : '+'}
              </span>
            ))}
          </div>

          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-cyan-400 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 inline-block" />
              অন্তঃকোষীয় সাইটোসল (ICF - Cytoplasm)
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              [Na⁺]ᵢ: {env.Na.intracellular}mM | [K⁺]ᵢ: {env.K.intracellular}mM | [Cl⁻]ᵢ: {env.Cl.intracellular}mM
            </span>
          </div>
        </div>
      </div>

      {/* আয়ন ড্রাইভ বল ও রিয়েলটাইম ফ্লাক্স মিটার */}
      <div className="grid grid-cols-3 gap-2 mt-3 pt-2 border-t border-slate-800 text-xs">
        <div className="p-2 rounded bg-indigo-950/40 border border-indigo-900/60">
          <div className="flex justify-between text-indigo-300 font-semibold mb-1">
            <span>K⁺ গতিশক্তি</span>
            <span className="font-mono">{driveK.toFixed(1)} mV</span>
          </div>
          <div className="text-[11px] text-slate-400 flex justify-between">
            <span>লিক কারেন্ট:</span>
            <span className="font-mono text-indigo-300">{ionicCurrents.kCurrentPa.toFixed(2)} pA</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            {driveK > 0 ? 'তড়িৎ-রাসায়নিক বল বাইরে ঠেলছে' : 'ভেতরে টানছে'}
          </div>
        </div>

        <div className="p-2 rounded bg-rose-950/40 border border-rose-900/60">
          <div className="flex justify-between text-rose-300 font-semibold mb-1">
            <span>Na⁺ গতিশক্তি</span>
            <span className="font-mono">{driveNa.toFixed(1)} mV</span>
          </div>
          <div className="text-[11px] text-slate-400 flex justify-between">
            <span>লিক কারেন্ট:</span>
            <span className="font-mono text-rose-300">{ionicCurrents.naCurrentPa.toFixed(2)} pA</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            {driveNa < 0 ? 'তীব্র বল কোষে প্রবেশ করাচ্ছে' : 'বাইরে ঠেলছে'}
          </div>
        </div>

        <div className="p-2 rounded bg-emerald-950/40 border border-emerald-900/60">
          <div className="flex justify-between text-emerald-300 font-semibold mb-1">
            <span>Cl⁻ গতিশক্তি</span>
            <span className="font-mono">{driveCl.toFixed(1)} mV</span>
          </div>
          <div className="text-[11px] text-slate-400 flex justify-between">
            <span>লিক কারেন্ট:</span>
            <span className="font-mono text-emerald-300">{ionicCurrents.clCurrentPa.toFixed(2)} pA</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-1">
            {Math.abs(driveCl) < 10 ? 'সাম্যাবস্থার কাছাকাছি' : 'ইনহিবিটরি ফ্লাক্স'}
          </div>
        </div>
      </div>
    </div>
  );
};
