/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * অর্গানিক ইন্টেলিজেন্স (OI) - সেলুলার ইঞ্জিন
 * মডিউল ১: দ্য লিপিড মেমব্রেন ও রেস্টিং পটেনশিয়াল ওয়ার্কবেঞ্চ
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { animationDelta } from './utils/animationDelta';
import {
  Brain,
  Activity,
  Zap,
  Play,
  Pause,
  RotateCcw,
  Sliders,
  CheckCircle,
  ArrowRight,
  ChevronRight,
  Cpu,
  Layers,
  Network,
  GitBranch,
  Waves,
  Server,
  MessageSquare,
  Terminal,
  BookOpen,
} from 'lucide-react';

import { CellMembrane, type MembraneState } from './biophysics/CellMembrane';
import { DEFAULT_PHYSIOLOGICAL_ENV, type PhysiologicalEnvironment } from './biophysics/constants';
import { DEFAULT_RESTING_PERMEABILITY, type MembranePermeabilities } from './biophysics/nernstGHK';

import { Oscilloscope, type DataPoint } from './components/Oscilloscope';
import { LipidBilayerVisualizer } from './components/LipidBilayerVisualizer';
import { PatchClampController } from './components/PatchClampController';
import { IonEnvironmentLab } from './components/IonEnvironmentLab';
import { VerificationConsole } from './components/VerificationConsole';
import { LiveTest100ms } from './components/LiveTest100ms';
import { ActionPotentialViewer } from './components/ActionPotentialViewer';
import { SaltatoryViewer } from './components/SaltatoryViewer';
import { SynapticViewer } from './components/SynapticViewer';
import { BrainVisualizer } from './components/BrainVisualizer';
import { DendriticViewer } from './components/DendriticViewer';
import { HippocampusViewer } from './components/HippocampusViewer';
import { BackendBrainConsole } from './components/BackendBrainConsole';
import { BrainObservabilityConsole } from './components/BrainObservabilityConsole';
import { BrainDialogue } from './components/BrainDialogue';
import { MobileDevTools } from './components/MobileDevTools';
import { DocumentLearningHub } from './components/DocumentLearningHub';
import { devLogger } from './utils/devLogger';
import { AuthGate } from './components/AuthGate';
import { TeacherLabPanel } from './components/TeacherLabPanel';

function BrainApp() {
  // সেলুলার ইঞ্জিন ইনস্ট্যান্স
  const cellRef = useRef<CellMembrane>(new CellMembrane());

  // লাইভ স্টেট
  const [state, setState] = useState<MembraneState>(() => cellRef.current.getState());
  const [env, setEnv] = useState<PhysiologicalEnvironment>(() =>
    JSON.parse(JSON.stringify(DEFAULT_PHYSIOLOGICAL_ENV))
  );
  const [permeabilities, setPermeabilities] = useState<MembranePermeabilities>({
    ...DEFAULT_RESTING_PERMEABILITY,
  });

  // সিমুলেশন কন্ট্রোল
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<number>(1); // 1x, 2x, 4x
  const [timeWindowMs, setTimeWindowMs] = useState<number>(250);

  // অসিলোস্কোপ হিস্ট্রি বাফার
  const [history, setHistory] = useState<DataPoint[]>([]);

  // পালস টাইমার স্টেট
  const pulseTimerRef = useRef<{
    active: boolean;
    remainingMs: number;
    originalCurrent: number;
  }>({
    active: false,
    remainingMs: 0,
    originalCurrent: 0,
  });

  // সক্রিয় ট্যাব (ওয়ার্কবেঞ্চ ভিউ)
  const [activeTab, setActiveTab] = useState<'visualizer' | 'dialogue' | 'learning' | 'teachers' | 'devtools' | 'dendritic' | 'hippocampus' | 'synapse' | 'saltatory' | 'actionPotential' | 'live100ms' | 'workbench' | 'verification' | 'roadmap' | 'backend' | 'observability'>('dialogue');
  const [chatPrompt, setChatPrompt] = useState<string>('');

  // সিমুলেশন স্টেপ ফাংশন
  const tickSimulation = useCallback((elapsedDeltaMs: number) => {
    const cell = cellRef.current;

    // পালস টাইমার পরিচালনা
    if (pulseTimerRef.current.active) {
      pulseTimerRef.current.remainingMs -= elapsedDeltaMs;
      if (pulseTimerRef.current.remainingMs <= 0) {
        pulseTimerRef.current.active = false;
        cell.injectCurrent(pulseTimerRef.current.originalCurrent);
      }
    }

    // কোষে নিউমেরিক্যাল ইন্টিগ্রেশন চালানো (যেমন 0.5 - 2 ms simulated)
    cell.step(elapsedDeltaMs);

    const currentState = cell.getState();
    setState(currentState);

    // হিস্ট্রিতে ডাটা পয়েন্ট যোগ
    setHistory((prev) => {
      const next = [
        ...prev,
        {
          timeMs: currentState.timeMs,
          voltageMv: currentState.membranePotentialMv,
          injectedCurrentPa: currentState.injectedCurrentPa,
        },
      ];
      // সর্বোচ্চ ১০০০ ডাটাপয়েন্ট সংরক্ষণ
      if (next.length > 1000) {
        return next.slice(next.length - 1000);
      }
      return next;
    });
  }, []);

  // অ্যানিমেশন লুপ (requestAnimationFrame)
  useEffect(() => {
    if (!isPlaying) return;

    let lastTimestamp: number | null = null;
    let animationFrameId: number;

    const loop = (currentTimestamp: number) => {
      const simDeltaMs = animationDelta(lastTimestamp, currentTimestamp, simSpeed);
      if (Number.isFinite(currentTimestamp)) lastTimestamp = currentTimestamp;
      if (simDeltaMs > 0) tickSimulation(simDeltaMs);

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, simSpeed, tickSimulation]);

  // হ্যান্ডলার: কারেন্ট ইনজেকশন
  const handleInjectCurrent = (pA: number) => {
    cellRef.current.injectCurrent(pA);
    setState(cellRef.current.getState());
  };

  // হ্যান্ডলার: নির্দিষ্ট মেয়াদের পালস স্টিমুলাস
  const handleTriggerPulse = (pA: number, durationMs: number) => {
    const cell = cellRef.current;
    pulseTimerRef.current = {
      active: true,
      remainingMs: durationMs,
      originalCurrent: cell.getInjectedCurrent(),
    };
    cell.injectCurrent(pA);
    const updatedState = cell.getState();
    setState(updatedState);
    devLogger.addLog(
      'cellular',
      'PatchClamp',
      `প্যাচ-ক্ল্যাম্প পালস প্রয়োগ: ${pA > 0 ? '+' : ''}${pA} pA (${durationMs} ms) | মেমব্রেন বিভব=${updatedState.membranePotentialMv.toFixed(2)} mV | ক্যাপাসিটিভ চার্জ=${updatedState.chargePicoCoulombs.toFixed(1)} pC`,
      { pA, durationMs, membranePotentialMv: updatedState.membranePotentialMv }
    );
  };

  // হ্যান্ডলার: সোমা সারফেস এরিয়া পরিবর্তন
  const handleUpdateSurfaceArea = (areaUm2: number) => {
    cellRef.current.setSurfaceArea(areaUm2);
    setState(cellRef.current.getState());
  };

  // হ্যান্ডলার: ক্যাপাসিট্যান্স পরিবর্তন
  const handleUpdateCapacitance = (ufPerCm2: number) => {
    cellRef.current.setSpecificCapacitance(ufPerCm2);
    setState(cellRef.current.getState());
  };

  // হ্যান্ডলার: আয়ন ঘনত্ব পরিবর্তন
  const handleSetIonConcentration = (
    ionKey: 'K' | 'Na' | 'Cl' | 'Ca',
    compartment: 'extracellular' | 'intracellular',
    value: number
  ) => {
    cellRef.current.setIonConcentration(ionKey, compartment, value);
    setEnv(cellRef.current.getConfig().environment);
    setState(cellRef.current.getState());
    devLogger.addLog(
      'cellular',
      'IonEnvironment',
      `আয়ন ঘনত্ব পরিবর্তন: [${ionKey}⁺]_${compartment} = ${value} mM`,
      { ionKey, compartment, value }
    );
  };

  // হ্যান্ডলার: পারমিয়াবিলিটি আপডেট
  const handleUpdatePermeability = (pK: number, pNa: number, pCl: number) => {
    cellRef.current.setPermeability(pK, pNa, pCl);
    setPermeabilities({ pK, pNa, pCl });
    setState(cellRef.current.getState());
  };

  // হ্যান্ডলার: প্রি-সেট প্রয়োগ
  const handleSetPreset = (preset: 'normal' | 'hyperkalemia' | 'hypokalemia' | 'hyponatremia' | 'acidosis') => {
    const cell = cellRef.current;
    if (preset === 'normal') {
      cell.setIonConcentration('K', 'extracellular', 4.0);
      cell.setIonConcentration('K', 'intracellular', 140.0);
      cell.setIonConcentration('Na', 'extracellular', 145.0);
      cell.setIonConcentration('Na', 'intracellular', 12.0);
      cell.setIonConcentration('Cl', 'extracellular', 110.0);
      cell.setPermeability(1.0, 0.04, 0.45);
    } else if (preset === 'hyperkalemia') {
      cell.setIonConcentration('K', 'extracellular', 8.5); // হাইপারক্যালেমিয়া
    } else if (preset === 'hypokalemia') {
      cell.setIonConcentration('K', 'extracellular', 2.0); // হাইপোক্যালেমিয়া
    } else if (preset === 'hyponatremia') {
      cell.setIonConcentration('Na', 'extracellular', 115.0); // হাইপোনেট্রিমিয়া
    }
    setEnv(cell.getConfig().environment);
    setPermeabilities(cell.getConfig().permeabilities);
    const updatedState = cell.getState();
    setState(updatedState);
    devLogger.addLog(
      'cellular',
      'IonEnvironment',
      `শারীরবৃত্তীয় প্রিসেট লোড: ${preset} | নতুন GHK রেস্টিং বিভব=${updatedState.restingPotentialMv.toFixed(2)} mV`,
      { preset, restingPotentialMv: updatedState.restingPotentialMv }
    );
  };

  // হ্যান্ডলার: সম্পূর্ণ রিসেট
  const handleReset = () => {
    cellRef.current.reset(true);
    pulseTimerRef.current.active = false;
    setHistory([]);
    setState(cellRef.current.getState());
    devLogger.addLog('cellular', 'CellMembrane', 'সেলুলার ওয়ার্কবেঞ্চ সম্পূর্ণ রিসেট করা হয়েছে (স্বাভাবিক রেস্টিং -৬৫ mV)।');
  };

  // মোবাইল DevTools-এর জন্য বাস্তব OI core snapshot।
  // এখানে UI-তে যে CellMembrane instance সত্যিই চলছে, সেটির live state-ই যাচাই করা হয়।
  const getDiagnosticSnapshot = useCallback(async () => {
    const liveState = cellRef.current.getState();
    const finite = (value: number) => Number.isFinite(value);

    const checks = [
      {
        name: 'CellMembrane live state',
        status: [
          liveState.membranePotentialMv,
          liveState.restingPotentialMv,
          liveState.capacitancePf,
          liveState.resistanceMohm,
          liveState.timeConstantTauMs,
          liveState.chargePicoCoulombs,
        ].every(finite) ? 'pass' as const : 'fail' as const,
        detail: 'বর্তমান লাইভ CellMembrane state-এর সব মূল numerical field finite।',
        details: {
          membranePotentialMv: liveState.membranePotentialMv,
          restingPotentialMv: liveState.restingPotentialMv,
          capacitancePf: liveState.capacitancePf,
          resistanceMohm: liveState.resistanceMohm,
          timeConstantTauMs: liveState.timeConstantTauMs,
          chargePicoCoulombs: liveState.chargePicoCoulombs,
        },
      },
      {
        name: 'GHK resting potential',
        status: finite(liveState.restingPotentialMv) ? 'pass' as const : 'fail' as const,
        detail: `GHK-derived resting potential = ${liveState.restingPotentialMv.toFixed(2)} mV`,
        details: { restingPotentialMv: liveState.restingPotentialMv },
      },
      {
        name: 'Membrane time constant',
        status: liveState.timeConstantTauMs > 0 && finite(liveState.timeConstantTauMs) ? 'pass' as const : 'fail' as const,
        detail: `τ = ${liveState.timeConstantTauMs.toFixed(3)} ms`,
        details: { timeConstantTauMs: liveState.timeConstantTauMs },
      },
      {
        name: 'Animation/simulation loop',
        status: isPlaying ? 'pass' as const : 'warn' as const,
        detail: isPlaying
          ? 'requestAnimationFrame simulation loop বর্তমানে চালু।'
          : 'Simulation loop বর্তমানে pause করা আছে; এটি user-controlled state।',
        details: { isPlaying, simSpeed, timeMs: liveState.timeMs },
      },
      {
        name: 'Ion environment',
        status: Object.values(env).every((value) => value !== undefined && value !== null) ? 'pass' as const : 'warn' as const,
        detail: 'বর্তমান physiological environment state UI থেকে readable।',
      },
      {
        name: 'Permeability configuration',
        status: [permeabilities.pK, permeabilities.pNa, permeabilities.pCl].every(finite)
          ? 'pass' as const
          : 'fail' as const,
        detail: 'K⁺/Na⁺/Cl⁻ permeability values finite কিনা যাচাই করা হয়েছে।',
        details: permeabilities,
      },
    ];

    return {
      brainName: 'OI4BD',
      brainState: { timeMs: liveState.timeMs },
      checks,
      generatedLogs: [{
        level: 'cellular' as const,
        source: 'CellMembrane',
        message: `Live membrane snapshot: V_m=${liveState.membranePotentialMv.toFixed(2)} mV, V_rest=${liveState.restingPotentialMv.toFixed(2)} mV, τ=${liveState.timeConstantTauMs.toFixed(3)} ms`,
        details: {
          membranePotentialMv: liveState.membranePotentialMv,
          restingPotentialMv: liveState.restingPotentialMv,
          timeConstantTauMs: liveState.timeConstantTauMs,
          capacitancePf: liveState.capacitancePf,
          resistanceMohm: liveState.resistanceMohm,
        },
      }],
    };
  }, [env, isPlaying, permeabilities, simSpeed]);


  // ভোল্টেজ ভিত্তিক স্ট্যাটাস কালার
  const getVoltageColorClass = (v: number) => {
    if (v > -55) return 'text-amber-400'; // থ্রেশহোল্ড অতিক্রম বা ডিপোলারাইজড
    if (v > -68) return 'text-emerald-400';
    if (v < -75) return 'text-indigo-400'; // হাইপারপোলারাইজড
    return 'text-cyan-400'; // সাধারণ রেস্টিং
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500/30 w-full overflow-x-hidden">
      {/* টপ হেডার বার */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50 px-3 sm:px-6 py-2.5 sm:py-3 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 w-full max-w-full overflow-hidden">
        {/* ব্র্যান্ডিং */}
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-cyan-900/30 border border-cyan-400/40">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                  Organic Intelligence (OI) — সেলুলার বায়োফিজিক্স
                </h1>
                <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-800 shrink-0">
                  মডিউল ১-৯ সক্রিয়
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                ফসফোলিপিড বাইলেয়ার, আয়ন চ্যানেল, সিন্যাপ্স ও ক্যানভাস ড্যাশবোর্ড
              </p>
            </div>
          </div>
        </div>

        {/* নেভিগেশন ট্যাব (মোবাইলে মসৃণ অনুভূমিক স্ক্রোলসহ) */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 overflow-x-auto max-w-full w-full xl:w-auto scrollbar-thin">
          <button
            onClick={() => setActiveTab('dialogue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'dialogue'
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white shadow-sm font-semibold'
                : 'text-cyan-400 hover:text-cyan-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            টেক্সট মেসেঞ্জার
          </button>
          <button
            onClick={() => setActiveTab('learning')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'learning'
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-sm font-semibold'
                : 'text-indigo-400 hover:text-indigo-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            পিডিএফ ও ডকুমেন্ট লার্নিং
          </button>
          <button
            onClick={() => setActiveTab('devtools')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'devtools'
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-sm font-semibold'
                : 'text-amber-400 hover:text-amber-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            মোবাইল DevTools
          </button>
          <button
            onClick={() => setActiveTab('visualizer')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'visualizer'
                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            মডিউল ৮: ব্রেন ক্যানভাস
          </button>
          <button
            onClick={() => setActiveTab('dendritic')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'dendritic'
                ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            মডিউল ১০: ডেনড্রাইট ও STDP
          </button>
          <button
            onClick={() => setActiveTab('hippocampus')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'hippocampus'
                ? 'bg-rose-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Waves className="w-3.5 h-3.5" />
            মডিউল ১২: হিপোক্যাম্পাস ও ব্রেন ওয়েভস
          </button>
          <button
            onClick={() => setActiveTab('synapse')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'synapse'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            মডিউল ৪: কেমিক্যাল সিন্যাপ্স
          </button>
          <button
            onClick={() => setActiveTab('saltatory')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'saltatory'
                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            মডিউল ৩: সল্টেটরি অ্যাক্সন
          </button>
          <button
            onClick={() => setActiveTab('actionPotential')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'actionPotential'
                ? 'bg-rose-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            মডিউল ২: স্পাইক ও এটিপি
          </button>
          <button
            onClick={() => setActiveTab('live100ms')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'live100ms'
                ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            মডিউল ১: ১০০ms মেমব্রেন
          </button>
          <button
            onClick={() => setActiveTab('workbench')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'workbench'
                ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            ওয়ার্কবেঞ্চ ও সিমুলেটর
          </button>
          <button
            onClick={() => setActiveTab('verification')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'verification'
                ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            ভ্যালিডেশন স্যুট
          </button>
          <button
            onClick={() => setActiveTab('roadmap')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'roadmap'
                ? 'bg-cyan-600 text-white shadow-sm font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            মাস্টারপ্ল্যান
          </button>
          <button
            onClick={() => setActiveTab('backend')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'backend'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-emerald-400/90 hover:text-emerald-300'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            সার্ভার ব্যাকএন্ড
          </button>
          <button
            onClick={() => setActiveTab('observability')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap ${
              activeTab === 'observability'
                ? 'bg-violet-600 text-white shadow-sm font-semibold'
                : 'text-violet-300/90 hover:text-violet-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            অবজারভেবিলিটি
          </button>
        </div>

        {/* গ্লোবাল সিমুলেশন প্লে/পজ ও স্পিড কন্ট্রোল */}
        <div className="flex items-center justify-between sm:justify-end gap-2.5 w-full xl:w-auto shrink-0 pt-1 xl:pt-0">
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className={`p-1.5 rounded text-xs font-medium transition cursor-pointer ${
                isPlaying
                  ? 'bg-amber-950/80 text-amber-300 hover:bg-amber-900'
                  : 'bg-emerald-950/80 text-emerald-300 hover:bg-emerald-900'
              }`}
              title={isPlaying ? 'সিমুলেশন থামান' : 'সিমুলেশন চালান'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={handleReset}
              className="p-1.5 rounded text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition cursor-pointer"
              title="রিসেট"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1 text-xs font-mono bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg">
            <span className="text-slate-400">গতি:</span>
            {[1, 2, 4].map((spd) => (
              <button
                key={spd}
                onClick={() => setSimSpeed(spd)}
                className={`px-1.5 py-0.5 rounded transition cursor-pointer ${
                  simSpeed === spd ? 'bg-cyan-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs font-mono text-cyan-400 bg-cyan-950/50 border border-cyan-800/40 px-2.5 py-1 rounded-lg">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>t = {state.timeMs.toFixed(1)} ms</span>
          </div>
        </div>
      </header>

      {/* প্রধান কন্টেন্ট এরিয়া */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 min-w-0 overflow-x-hidden">
        
        {/* টপ মেমব্রেন ড্যাশবোর্ড কার্ডস */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 w-full min-w-0">
          {/* ১. মেমব্রেন পটেনশিয়াল */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between shadow-lg min-w-0 overflow-hidden">
            <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider truncate">
              মেমব্রেন বিভব (V_m)
            </span>
            <div className="my-0.5 sm:my-1">
              <span className={`text-xl sm:text-2xl font-bold font-mono ${getVoltageColorClass(state.membranePotentialMv)}`}>
                {state.membranePotentialMv.toFixed(2)}
              </span>
              <span className="text-xs text-slate-500 ml-1">mV</span>
            </div>
            <span className="text-[9px] sm:text-[10px] text-slate-500 truncate">
              {state.membranePotentialMv > -55 ? '⚠️ থ্রেশহোল্ড সন্নিকট' : 'স্থির রেস্টিং অবস্থা'}
            </span>
          </div>

          {/* ২. জিএইচকে রেস্টিং বিভব */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between shadow-lg min-w-0 overflow-hidden">
            <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider truncate">
              GHK রেস্টিং (V_rest)
            </span>
            <div className="my-0.5 sm:my-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-cyan-400">
                {state.restingPotentialMv.toFixed(2)}
              </span>
              <span className="text-xs text-slate-500 ml-1">mV</span>
            </div>
            <span className="text-[9px] sm:text-[10px] text-slate-500 truncate">
              গোল্ডম্যান সমীকরণ হতে প্রাপ্ত
            </span>
          </div>

          {/* ৩. ক্যাপাসিট্যান্স */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between shadow-lg min-w-0 overflow-hidden">
            <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider truncate">
              ক্যাপাসিট্যান্স (C_m)
            </span>
            <div className="my-0.5 sm:my-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-indigo-300">
                {state.capacitancePf.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500 ml-1">pF</span>
            </div>
            <span className="text-[9px] sm:text-[10px] text-slate-500 truncate">
              লিপিড বাইলেয়ার চার্জ ধারণক্ষমতা
            </span>
          </div>

          {/* ৪. মেমব্রেন রোধ */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between shadow-lg min-w-0 overflow-hidden">
            <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider truncate">
              ইনপুট রোধ (R_m)
            </span>
            <div className="my-0.5 sm:my-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-emerald-400">
                {state.resistanceMohm.toFixed(1)}
              </span>
              <span className="text-xs text-slate-500 ml-1">MΩ</span>
            </div>
            <span className="text-[9px] sm:text-[10px] text-slate-500 truncate">
              লিক চ্যানেল পরিবাহিতার বিপরীত
            </span>
          </div>

          {/* ৫. টাইম কনস্ট্যান্ট Tau */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between shadow-lg min-w-0 overflow-hidden">
            <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider truncate">
              টাইম কনস্ট্যান্ট (τ)
            </span>
            <div className="my-0.5 sm:my-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-amber-300">
                {state.timeConstantTauMs.toFixed(2)}
              </span>
              <span className="text-xs text-slate-500 ml-1">ms</span>
            </div>
            <span className="text-[9px] sm:text-[10px] text-slate-500 truncate">
              τ = R_m × C_m ইন্টিগ্রেশন গতি
            </span>
          </div>

          {/* ৬. সঞ্চিত চার্জ Q */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 sm:p-3.5 flex flex-col justify-between shadow-lg min-w-0 overflow-hidden">
            <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider truncate">
              মেমব্রেন চার্জ (Q)
            </span>
            <div className="my-0.5 sm:my-1">
              <span className="text-xl sm:text-2xl font-bold font-mono text-rose-300">
                {state.chargePicoCoulombs.toFixed(2)}
              </span>
              <span className="text-xs text-slate-500 ml-1">pC</span>
            </div>
            <span className="text-[9px] sm:text-[10px] text-slate-500 truncate">
              Q = C × V (চার্জ সেপারেশন)
            </span>
          </div>
        </div>

        {/* ট্যাব ভিত্তিক ভিউ */}
        {activeTab === 'visualizer' && <BrainVisualizer />}

        {activeTab === 'dendritic' && <DendriticViewer />}

        {activeTab === 'hippocampus' && <HippocampusViewer />}

        {activeTab === 'synapse' && <SynapticViewer />}

        {activeTab === 'saltatory' && <SaltatoryViewer />}

        {activeTab === 'actionPotential' && <ActionPotentialViewer />}

        {activeTab === 'live100ms' && <LiveTest100ms />}

        {activeTab === 'workbench' && (
          <div className="space-y-6">
            {/* অসিলোস্কোপ সেকশন */}
            <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-800 shadow-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-sm font-semibold text-white">
                    রিয়েল-টাইম মেমব্রেন ভোল্টেজ অসিলোস্কোপ (V_m Oscilloscope)
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="text-slate-400">টাইম উইন্ডো:</span>
                  {[150, 250, 500].map((win) => (
                    <button
                      key={win}
                      onClick={() => setTimeWindowMs(win)}
                      className={`px-2 py-0.5 rounded font-mono transition cursor-pointer ${
                        timeWindowMs === win
                          ? 'bg-cyan-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {win} ms
                    </button>
                  ))}
                  <button
                    onClick={() => setHistory([])}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    ক্লিয়ার ট্রেস
                  </button>
                </div>
              </div>

              {/* অসিলোস্কোপ কম্পোনেন্ট */}
              <Oscilloscope
                data={history}
                vRest={state.restingPotentialMv}
                timeWindowMs={timeWindowMs}
                isPaused={!isPlaying}
              />
            </div>

            {/* দ্বি-কলাম গ্রিড: ফসফোলিপিড বাইলেয়ার ও প্যাচ-ক্ল্যাম্প কন্ট্রোলার */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <LipidBilayerVisualizer state={state} env={env} />
              <PatchClampController
                state={state}
                onInjectCurrent={handleInjectCurrent}
                onTriggerPulse={handleTriggerPulse}
                onUpdateSurfaceArea={handleUpdateSurfaceArea}
                onUpdateCapacitance={handleUpdateCapacitance}
                onReset={handleReset}
              />
            </div>

            {/* আয়ন কেমিক্যাল এনভায়রনমেন্ট ল্যাব */}
            <IonEnvironmentLab
              env={env}
              nernst={state.nernstPotentials}
              vRest={state.restingPotentialMv}
              permeabilities={permeabilities}
              onSetIonConcentration={handleSetIonConcentration}
              onSetPreset={handleSetPreset}
              onUpdatePermeability={handleUpdatePermeability}
            />
          </div>
        )}

        {/* লাইভ টেস্ট ভ্যালিডেশন ট্যাব */}
        {activeTab === 'verification' && (
          <div className="space-y-6">
            <VerificationConsole />

            {/* গাণিতিক ও জৈব-পদার্থবিজ্ঞানীয় ভিত্তি বিবরণী */}
            <div className="bg-slate-900/90 rounded-xl p-5 border border-slate-800 text-slate-300 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-2">
                <Brain className="w-4 h-4 text-cyan-400" />
                মডিউল ১ বায়োফিজিক্স সমীকরণ ও সেলুলার মেকানিজম
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
                <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-2">
                  <span className="font-semibold text-cyan-300 block">১. নার্নস্ট সমীকরণ (Nernst Equation):</span>
                  <p className="text-slate-400">
                    নির্দিষ্ট একক আয়নের জন্য তড়িৎ বল এবং রাসায়নিক ঘনত্বের অসমতা যখন একে অপরকে নিষ্ক্রিয় করে দেয়:
                  </p>
                  <div className="font-mono bg-slate-900 p-2 rounded text-cyan-400 text-center text-[11px]">
                    E_ion = (RT / zF) × ln([ion]_out / [ion]_in)
                  </div>
                  <p className="text-slate-400">
                    মানবদেহের ৩৭°C তাপমাত্রায় RT/F ≈ ২৬.৭২ mV। এর ফলে পটাশিয়ামের জন্য E_K = -৯৫ mV এবং সোডিয়ামের জন্য E_Na = +৬৬.৬ mV অর্জিত হয়।
                  </p>
                </div>

                <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-2">
                  <span className="font-semibold text-cyan-300 block">২. গোল্ডম্যান-হজকিন-কাটজ (GHK) সমীকরণ:</span>
                  <p className="text-slate-400">
                    কোষে একাধিক আয়ন (K⁺, Na⁺, Cl⁻) উপস্থিত থাকায় প্রত্যেকের নিজস্ব ভেদ্যতা (Permeability) অনুসারে রেস্টিং বিভব গঠিত হয়:
                  </p>
                  <div className="font-mono bg-slate-900 p-2 rounded text-cyan-400 text-center text-[11px]">
                    V_rest = (RT/F) × ln( (P_K[K]ₒ + P_Na[Na]ₒ + P_Cl[Cl]ᵢ) / (P_K[K]ᵢ + P_Na[Na]ᵢ + P_Cl[Cl]ₒ) )
                  </div>
                  <p className="text-slate-400">
                    বিশ্রামকালে পটাশিয়ামের ভেদ্যতা সর্বোচ্চ হওয়ায় V_rest পটাশিয়ামের নার্নস্ট বিভবের খুব কাছাকাছি (-৭০.৪ mV) অবস্থান করে।
                  </p>
                </div>

                <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-2">
                  <span className="font-semibold text-cyan-300 block">৩. মেমব্রেন ক্যাপাসিট্যান্স ও টাইম কনস্ট্যান্ট (τ):</span>
                  <p className="text-slate-400">
                    ফসফোলিপিড বাইলেয়ার একটি অন্তরক (Dielectric) হিসেবে কাজ করে যার ক্যাপাসিট্যান্স c_m ≈ ১.০ μF/cm²।
                  </p>
                  <div className="font-mono bg-slate-900 p-2 rounded text-cyan-400 text-center text-[11px]">
                    C_m × (dV/dt) = - I_leak + I_inj | τ_m = R_m × C_m
                  </div>
                  <p className="text-slate-400">
                    টাইম কনস্ট্যান্ট τ নির্ধারণ করে মেমব্রেন কতটা দ্রুত ইনজেক্টেড কারেন্টে সাড়া দেবে এবং ডেনড্রাইটিক ইনপুটগুলো সময়ের সাথে কীভাবে যুক্ত (Temporal Summation) হবে।
                  </p>
                </div>

                <div className="p-3 bg-slate-950/70 rounded-lg border border-slate-800 space-y-2">
                  <span className="font-semibold text-cyan-300 block">৪. ডিজিটাল ওয়েটওয়্যারের স্বনির্ভরতা:</span>
                  <p className="text-slate-400">
                    এই মডিউলে কোনো বাহ্যিক ডাটাবেস বা কৃত্রিম ট্রিকস নেই। কোষের মেমব্রেন ভোল্টেজ সম্পূর্ণ নিজস্ব ডিফারেনশিয়াল স্টেট ভেক্টর এবং রানগে-কুট্টা (RK4) ইন্টিগ্রেশনের মাধ্যমে প্রতিটি মিলিসেকেন্ডে জীবন্তভাবে বিকশিত হচ্ছে।
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* মাস্টারপ্ল্যান ও সম্পূর্ণ ১২টি মডিউলের সেলুলার আর্কিটেকচার রোডম্যাপ */}
        {activeTab === 'roadmap' && (
          <div className="bg-slate-900/90 rounded-2xl p-4 sm:p-6 border border-slate-800 space-y-6 shadow-xl">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-400" />
                অর্গানিক ইন্টেলিজেন্স (OI) — সেলুলার রোডম্যাপ ও সম্পূর্ণ আর্কিটেকচার
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                মানব মস্তিষ্কের ১২টি বায়োলজিক্যাল মডিউল ও জৈব মেমরি ইঞ্জিন — সমস্ত স্তর সম্পন্ন ও জীবন্ত কোডে সংযুক্ত
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* মডিউল ১ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 1: The Lipid Membrane & Resting Potential</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">লিপিড বাইলেয়ার, নার্নস্ট রিভার্সাল ও GHK রেস্টিং বিভব (-৭০.৪ mV)।</p>
                </div>
              </div>

              {/* মডিউল ২ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 2: Gated Channels & Mitochondrial ATP</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">Naᵥ/Kᵥ হজকিন-হাক্সলি গেটিং ভেরিয়েবলস ও Na+/K+ ATPase এটিপি পাম্প।</p>
                </div>
              </div>

              {/* মডিউল ৩ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 3: Saltatory Conduction & Myelin</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">র‍্যানভিয়ারের পর্বে (Nodes of Ranvier) দ্রুত লাফিয়ে সিগন্যাল সঞ্চালন (~০.৮ ms ডিলে)।</p>
                </div>
              </div>

              {/* মডিউল ৪ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 4: Chemical Synapse & Quantal Vesicles</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">২০nm ক্লেফট, Caᵥ চ্যানেল, ভেসিকল পুল ও AMPA/GABA রিসেপ্টর কারেন্ট।</p>
                </div>
              </div>

              {/* মডিউল ৫ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 5: Glial Network & Waste Clearance</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">অ্যাস্ট্রোসাইট Kir4.1 K⁺ বাফারিং, মাইক্রোগ্লিয়াল প্রুনিং ও গ্লিম্ফ্যাটিক বর্জ্য ফ্লাশ।</p>
                </div>
              </div>

              {/* মডিউল ৬ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 6: Hebbian Plasticity & Homeostatic Scaling</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">NMDA Ca²⁺ ইনফ্লাক্স, LTP/LTD মেমরি সঞ্চয়ন এবং তুরিজিয়ানো ওয়েট স্কেলিং।</p>
                </div>
              </div>

              {/* মডিউল ৭ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 7: Closed-Loop Cortical Circuit & ANLS</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">অ্যাস্ট্রোসাইট-নিউরন ল্যাকটেট এনার্জি শাটল ও সম্পূর্ণ স্বাবলম্বী মেটাবলিজম।</p>
                </div>
              </div>

              {/* মডিউল ৮ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 8: Interactive Brain Canvas & Oscilloscope</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">রিয়েল-টাইম ২D নিউরাল ক্যানভাস ও মাল্টি-চ্যানেল লাইভ মেমব্রেন ভোল্টেজ ট্রেসিং।</p>
                </div>
              </div>

              {/* মডিউল ৯ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 9: Neuromodulators & PNN Memory Locking</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">ডোপামিন/সেরোটোনিন/অ্যাসিটাইলকোলিন, রেট্রোগ্রেড eCB ও পেরিনিউরোনাল নেট (PNN)।</p>
                </div>
              </div>

              {/* মডিউল ১০ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 10: Multi-Compartment Dendrite & STDP</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">৪-কম্পার্টমেন্ট ক্যাবল মডেল, ব্যাক-প্রোপাগেটিং bAP ও Bi &amp; Poo (1998) STDP।</p>
                </div>
              </div>

              {/* মডিউল ১১ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 11: Neural Oscillations & 40Hz Gamma</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">PING মেকানিজম (৪০ Hz Gamma), ৬ Hz থিটা পেসমেকার ও স্লিপ শার্প-ওয়েভ রিপল।</p>
                </div>
              </div>

              {/* মডিউল ১২ */}
              <div className="p-3.5 rounded-xl border border-emerald-800/60 bg-emerald-950/20 flex items-start gap-3">
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300">Module 12: Hippocampus Tri-Synaptic Loop</h4>
                    <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-emerald-900/60 text-emerald-300">সম্পন্ন</span>
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">EC $\to$ DG $\to$ CA3 $\to$ CA1 পাথওয়ে, DG প্যাটার্ন সেপারেশন ও CA3 রিকারেন্ট মেমরি রিকল।</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mb-4"><button className="rounded-lg border border-emerald-700 bg-emerald-950 px-4 py-2 text-emerald-200" onClick={()=>setActiveTab('teachers')}>Local AI Teacher Lab</button></div>
        {activeTab === 'teachers' && <TeacherLabPanel />}
        {/* সার্ভার ব্যাকএন্ড অর্গানিক ব্রেন কনসোল */}
        {activeTab === 'backend' && <BackendBrainConsole />}
        {activeTab === 'observability' && <BrainObservabilityConsole />}

        {/* ডকুমেন্ট ও পিডিএফ জ্ঞান আত্তীকরণ হাব */}
        {activeTab === 'learning' && (
          <DocumentLearningHub
            onNavigateToChat={(prompt) => {
              if (prompt) setChatPrompt(prompt);
              setActiveTab('dialogue');
            }}
          />
        )}

        {/* টেক্সট মেসেঞ্জার ভার্নিক ও ব্রোকা ল্যাঙ্গুয়েজ চ্যাট */}
        {activeTab === 'dialogue' && (
          <BrainDialogue
            initialPrompt={chatPrompt}
            onOpenLearningHub={() => setActiveTab('learning')}
          />
        )}

        {/* মোবাইল DevTools ও সিস্টেম ইন্সপেক্টর ট্যাব ভিউ */}
        {activeTab === 'devtools' && (
          <MobileDevTools
            isEmbeddedTab={true}
            diagnosticProvider={getDiagnosticSnapshot}
          />
        )}
      </main>

      {/* মোবাইল স্ক্রিনের জন্য ফ্লোটিং DevTools বাটন ও কুইক মোডাল */}
      {activeTab !== 'devtools' && (
        <MobileDevTools
          isEmbeddedTab={false}
          diagnosticProvider={getDiagnosticSnapshot}
        />
      )}

      {/* ফুটার */}
      <footer className="border-t border-slate-800/80 bg-slate-900/50 py-3 px-6 text-center text-xs text-slate-500 flex flex-wrap justify-between items-center gap-2">
        <span className="font-mono text-[11px] text-cyan-400 font-semibold">
          Organic Intelligence Core Engine v3.0.0 | All 12 Biological Modules Active
        </span>
        <span className="text-slate-400">
          ডাটাবেসবিহীন খাঁটি সেলুলার বায়োফিজিক্স ও নিউরোফিজিওলজি প্ল্যাটফর্ম
        </span>
      </footer>
    </div>
  );
}


export default function App() {
  return <AuthGate><BrainApp /></AuthGate>;
}
