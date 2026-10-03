/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * আয়ন পরিবেশ ও নার্নস্ট-জিএইচকে ল্যাব (Ion Environment & Nernst-GHK Lab)
 * বহিঃস্থ ও অন্তঃস্থ আয়ন ঘনত্বের সরাসরি পরিবর্তন এবং সাম্যাবস্থা বিভব পর্যবেক্ষণ।
 */

import React from 'react';
import { FlaskConical, Sparkles, RefreshCw } from 'lucide-react';
import type { PhysiologicalEnvironment } from '../biophysics/constants';
import type { MembranePermeabilities } from '../biophysics/nernstGHK';

interface IonEnvironmentLabProps {
  env: PhysiologicalEnvironment;
  nernst: {
    eK: number;
    eNa: number;
    eCl: number;
    eCa: number;
  };
  vRest: number;
  permeabilities: MembranePermeabilities;
  onSetIonConcentration: (
    ionKey: 'K' | 'Na' | 'Cl' | 'Ca',
    compartment: 'extracellular' | 'intracellular',
    value: number
  ) => void;
  onSetPreset: (presetName: 'normal' | 'hyperkalemia' | 'hypokalemia' | 'hyponatremia' | 'acidosis') => void;
  onUpdatePermeability: (pK: number, pNa: number, pCl: number) => void;
}

export const IonEnvironmentLab: React.FC<IonEnvironmentLabProps> = ({
  env,
  nernst,
  vRest,
  permeabilities,
  onSetIonConcentration,
  onSetPreset,
  onUpdatePermeability,
}) => {
  return (
    <div className="bg-slate-900/90 rounded-xl p-3 sm:p-4 border border-slate-800 text-slate-200 shadow-xl space-y-4 w-full min-w-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white">আয়ন ঘনত্ব ও নার্নস্ট সাম্যাবস্থা ল্যাব</h3>
        </div>
        <div className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
          GHK রেস্টিং পটেনশিয়াল: {vRest.toFixed(1)} mV
        </div>
      </div>

      {/* প্রি-সেট বাটন */}
      <div>
        <label className="text-xs font-medium text-slate-400 mb-1.5 block">
          শারীরবৃত্তীয় ও প্যাথলজিক্যাল অবস্থা (Presets):
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onSetPreset('normal')}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 cursor-pointer flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3 text-cyan-400" /> স্বাভাবিক (Baseline)
          </button>
          <button
            onClick={() => onSetPreset('hyperkalemia')}
            className="px-2.5 py-1 rounded bg-rose-950/60 hover:bg-rose-900/70 text-xs text-rose-300 border border-rose-800/50 cursor-pointer flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3 text-rose-400" /> হাইপারক্যালেমিয়া ([K⁺] 8mM)
          </button>
          <button
            onClick={() => onSetPreset('hypokalemia')}
            className="px-2.5 py-1 rounded bg-indigo-950/60 hover:bg-indigo-900/70 text-xs text-indigo-300 border border-indigo-800/50 cursor-pointer"
          >
            হাইপোক্যালেমিয়া ([K⁺] 2mM)
          </button>
          <button
            onClick={() => onSetPreset('hyponatremia')}
            className="px-2.5 py-1 rounded bg-amber-950/60 hover:bg-amber-900/70 text-xs text-amber-300 border border-amber-800/50 cursor-pointer"
          >
            হাইপোনেট্রিমিয়া ([Na⁺] 115mM)
          </button>
        </div>
      </div>

      {/* আয়ন কন্ট্রোল কার্ডস */}
      <div className="grid grid-cols-2 gap-3">
        {/* পটাশিয়াম (K+) */}
        <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800/80">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-400" />
              পটাশিয়াম (K⁺)
            </span>
            <span className="text-xs font-mono text-indigo-400 font-semibold">
              E_K: {nernst.eK.toFixed(1)} mV
            </span>
          </div>
          <div className="space-y-1.5 mt-2 text-xs">
            <div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>বহিঃকোষীয় [K⁺]ₒ:</span>
                <span className="font-mono text-slate-200">{env.K.extracellular} mM</span>
              </div>
              <input
                type="range"
                min="1.0"
                max="20.0"
                step="0.5"
                value={env.K.extracellular}
                onChange={(e) => onSetIonConcentration('K', 'extracellular', Number(e.target.value))}
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>অন্তঃকোষীয় [K⁺]ᵢ:</span>
                <span className="font-mono text-slate-200">{env.K.intracellular} mM</span>
              </div>
              <input
                type="range"
                min="80"
                max="180"
                step="5"
                value={env.K.intracellular}
                onChange={(e) => onSetIonConcentration('K', 'intracellular', Number(e.target.value))}
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* সোডিয়াম (Na+) */}
        <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800/80">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-rose-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              সোডিয়াম (Na⁺)
            </span>
            <span className="text-xs font-mono text-rose-400 font-semibold">
              E_Na: {nernst.eNa.toFixed(1)} mV
            </span>
          </div>
          <div className="space-y-1.5 mt-2 text-xs">
            <div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>বহিঃকোষীয় [Na⁺]ₒ:</span>
                <span className="font-mono text-slate-200">{env.Na.extracellular} mM</span>
              </div>
              <input
                type="range"
                min="80"
                max="180"
                step="2"
                value={env.Na.extracellular}
                onChange={(e) => onSetIonConcentration('Na', 'extracellular', Number(e.target.value))}
                className="w-full accent-rose-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>অন্তঃকোষীয় [Na⁺]ᵢ:</span>
                <span className="font-mono text-slate-200">{env.Na.intracellular} mM</span>
              </div>
              <input
                type="range"
                min="5"
                max="30"
                step="1"
                value={env.Na.intracellular}
                onChange={(e) => onSetIonConcentration('Na', 'intracellular', Number(e.target.value))}
                className="w-full accent-rose-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* ক্লোরাইড (Cl-) */}
        <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800/80">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              ক্লোরাইড (Cl⁻)
            </span>
            <span className="text-xs font-mono text-emerald-400 font-semibold">
              E_Cl: {nernst.eCl.toFixed(1)} mV
            </span>
          </div>
          <div className="space-y-1.5 mt-2 text-xs">
            <div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>বহিঃকোষীয় [Cl⁻]ₒ:</span>
                <span className="font-mono text-slate-200">{env.Cl.extracellular} mM</span>
              </div>
              <input
                type="range"
                min="60"
                max="140"
                step="2"
                value={env.Cl.extracellular}
                onChange={(e) => onSetIonConcentration('Cl', 'extracellular', Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>অন্তঃকোষীয় [Cl⁻]ᵢ:</span>
                <span className="font-mono text-slate-200">{env.Cl.intracellular} mM</span>
              </div>
              <input
                type="range"
                min="3"
                max="30"
                step="1"
                value={env.Cl.intracellular}
                onChange={(e) => onSetIonConcentration('Cl', 'intracellular', Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* ক্যালসিয়াম (Ca2+) */}
        <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800/80">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              ক্যালসিয়াম (Ca²⁺)
            </span>
            <span className="text-xs font-mono text-amber-400 font-semibold">
              E_Ca: {nernst.eCa.toFixed(1)} mV
            </span>
          </div>
          <div className="space-y-1.5 mt-2 text-xs">
            <div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>বহিঃকোষীয় [Ca²⁺]ₒ:</span>
                <span className="font-mono text-slate-200">{env.Ca.extracellular} mM</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5.0"
                step="0.1"
                value={env.Ca.extracellular}
                onChange={(e) => onSetIonConcentration('Ca', 'extracellular', Number(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
            <div className="text-[10px] text-slate-500 pt-1">
              [Ca²⁺]ᵢ সাইটোসলে অত্যন্ত কম (~100 nM = 0.0001 mM), যা সিন্যাপ্টিক ট্রান্সমিশনের মূল চাবিকাঠি।
            </div>
          </div>
        </div>
      </div>

      {/* পারমিয়াবিলিটি অনুপাত (Goldman Permeabilities) */}
      <div className="p-3 bg-slate-950/80 rounded-lg border border-slate-800 text-xs">
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-slate-300 font-medium">
            মেমব্রেন পারমিয়াবিলিটি অনুপাত (P_K : P_Na : P_Cl):
          </span>
          <span className="font-mono text-cyan-400">
            {permeabilities.pK.toFixed(2)} : {permeabilities.pNa.toFixed(2)} : {permeabilities.pCl.toFixed(2)}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <span className="text-[10px] text-slate-400">P_K (পটাশিয়াম): {permeabilities.pK}</span>
            <input
              type="range"
              min="0.2"
              max="2.0"
              step="0.1"
              value={permeabilities.pK}
              onChange={(e) => onUpdatePermeability(Number(e.target.value), permeabilities.pNa, permeabilities.pCl)}
              className="w-full accent-indigo-400 cursor-pointer"
            />
          </div>
          <div>
            <span className="text-[10px] text-slate-400">P_Na (সোডিয়াম): {permeabilities.pNa}</span>
            <input
              type="range"
              min="0.01"
              max="0.3"
              step="0.01"
              value={permeabilities.pNa}
              onChange={(e) => onUpdatePermeability(permeabilities.pK, Number(e.target.value), permeabilities.pCl)}
              className="w-full accent-rose-400 cursor-pointer"
            />
          </div>
          <div>
            <span className="text-[10px] text-slate-400">P_Cl (ক্লোরাইড): {permeabilities.pCl}</span>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={permeabilities.pCl}
              onChange={(e) => onUpdatePermeability(permeabilities.pK, permeabilities.pNa, Number(e.target.value))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
