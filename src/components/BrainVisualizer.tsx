/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 8 & 9: BrainVisualizer — রিয়েল-টাইম এইচটিএমএল৫ ক্যানভাস, গ্লিয়াল নেটওয়ার্ক ও বায়োকেমিক্যাল ড্যাশবোর্ড
 * 
 * লাইভ ভিজ্যুয়াল আর্কিটেকচার:
 *   - HTML5 <canvas> + requestAnimationFrame ভিত্তিক মসৃণ 60 FPS রেন্ডারিং
 *   - নিউরোনাল সোমা, অ্যাক্সন পাথ ও অ্যাকশন পটেনশিয়াল ট্রাভেলিং পালস
 *   - জৈবিক অ্যাস্ট্রোসাইটিক অ্যান্ড-ফিট ও মাইক্রোগ্লিয়ার রামাইফাইড শাখা সরাসরি ক্যানভাসে চিত্রায়ন
 *   - পেরিনিউরোনাল নেটস (PNNs) মেমরি কনসোলিডেশন গোল্ডেন হেক্সাগোনাল রিং
 *   - সম্পূর্ণ ইন্টারেক্টিভ স্লাইডার প্যানেল: K⁺ স্তর, এটিপি খরচ হার, গ্লুটামেট ক্লিয়ারেন্স
 *   - নিউরোমডুলেটর নিয়ন্ত্রণ: ডোপামিন রিওয়ার্ড, অ্যাসিটাইলকোলিন অ্যাটেনশন ও সেরোটোনিন/NE
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Brain,
  Zap,
  Activity,
  Play,
  Pause,
  Moon,
  Sun,
  Flame,
  Sliders,
  Sparkles,
  ShieldCheck,
  Droplets,
  HeartPulse,
} from 'lucide-react';
import { NeuralCircuit } from '../biophysics/NeuralCircuit';
import { GlymphaticEngine } from '../biophysics/GlymphaticEngine';

interface NodePosition {
  id: string;
  label: string;
  x: number;
  y: number;
  type: 'Excitatory' | 'Inhibitory';
}

interface PulseParticle {
  sourceId: string;
  targetId: string;
  progress: number; // 0 to 1
  speed: number;
  color: string;
}

export const BrainVisualizer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const circuitRef = useRef<NeuralCircuit>(new NeuralCircuit());
  const glymphaticRef = useRef<GlymphaticEngine>(new GlymphaticEngine());

  // সিমুলেশন কন্ট্রোল
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [selectedNeuron, setSelectedNeuron] = useState<string>('A1');
  const [isSleeping, setIsSleeping] = useState<boolean>(false);

  // প্যারামিটার স্লাইডার স্টেট
  const [extracellularK, setExtracellularK] = useState<number>(3.5);
  const [atpRateMultiplier, setAtpRateMultiplier] = useState<number>(1.0);
  const [clearanceRateMultiplier, setClearanceRateMultiplier] = useState<number>(1.0);

  // নিউরোমডুলেটর স্টেট
  const [dopamineLevel, setDopamineLevel] = useState<number>(0.05);
  const [acetylcholineLevel, setAcetylcholineLevel] = useState<number>(0.08);
  const [serotoninLevel, setSerotoninLevel] = useState<number>(0.10);
  const [norepinephrineLevel, setNorepinephrineLevel] = useState<number>(0.05);

  // লাইভ রিডআউট স্টেট
  const [neuronVoltages, setNeuronVoltages] = useState<Record<string, number>>({});
  const [neuronAtpLevels, setNeuronAtpLevels] = useState<Record<string, number>>({});
  const [synapticWeights, setSynapticWeights] = useState<Record<string, number>>({});
  const [wasteLevel, setWasteLevel] = useState<number>(25.0);
  const [csfPressure, setCsfPressure] = useState<number>(12.0);

  // অসিলোস্কোপ বাফার
  const voltageHistoryRef = useRef<{ time: number; v: number }[]>([]);
  const particlesRef = useRef<PulseParticle[]>([]);

  // সক্রিয় স্টিমুলেশন কিউ
  const activeStimulusRef = useRef<{ [neuronId: string]: number }>({});

  // নিউরন নোডের ২D স্থানিক অবস্থান
  const nodePositions: NodePosition[] = [
    { id: 'A1', label: 'Sensory A1', x: 120, y: 120, type: 'Excitatory' },
    { id: 'A2', label: 'Sensory A2', x: 120, y: 260, type: 'Excitatory' },
    { id: 'B1', label: 'Associative B1', x: 420, y: 120, type: 'Excitatory' },
    { id: 'B2', label: 'Associative B2', x: 420, y: 260, type: 'Excitatory' },
    { id: 'Inh1', label: 'Feedback Inh1', x: 270, y: 65, type: 'Inhibitory' },
    { id: 'Inh2', label: 'Feedback Inh2', x: 270, y: 315, type: 'Inhibitory' },
  ];

  // গ্লিয়াল সেল ২D অবস্থান (ক্যানভাসে সরাসরি চিত্রায়নের জন্য)
  const gliaPositions = [
    { type: 'Astrocyte', x: 200, y: 190, label: 'Astrocyte 1' },
    { type: 'Astrocyte', x: 340, y: 190, label: 'Astrocyte 2' },
    { type: 'Microglia', x: 270, y: 190, label: 'Microglia (Patrol)' },
  ];

  // সার্কিট ইনিশিয়ালাইজেশন
  useEffect(() => {
    const circuit = circuitRef.current;
    circuit.reset();

    nodePositions.forEach((n) => {
      circuit.addNeuron(n.id, n.type === 'Excitatory');
    });

    // ক্লাস্টার A -> ক্লাস্টার B
    circuit.connect('A1', 'B1', 'Excitatory', 0.45);
    circuit.connect('A1', 'B2', 'Excitatory', 0.45);
    circuit.connect('A2', 'B1', 'Excitatory', 0.45);
    circuit.connect('A2', 'B2', 'Excitatory', 0.45);

    // রিকারেন্ট ফিডব্যাক লুপ B -> A
    circuit.connect('B1', 'A1', 'Excitatory', 0.45);
    circuit.connect('B2', 'A2', 'Excitatory', 0.45);

    // ইন্ট্রা-ক্লাস্টার
    circuit.connect('A1', 'A2', 'Excitatory', 0.8);
    circuit.connect('A2', 'A1', 'Excitatory', 0.8);
    circuit.connect('B1', 'B2', 'Excitatory', 0.8);
    circuit.connect('B2', 'B1', 'Excitatory', 0.8);

    // ইনহিবিটরি ইন্টারনিউরন
    circuit.connect('A1', 'Inh1', 'Excitatory', 0.4);
    circuit.connect('B1', 'Inh2', 'Excitatory', 0.4);
    circuit.connect('Inh1', 'A1', 'Inhibitory', 1.0);
    circuit.connect('Inh2', 'B1', 'Inhibitory', 1.0);

    glymphaticRef.current.reset();
    glymphaticRef.current.depositMetabolicWaste(32.0);
  }, []);

  const getVoltageColor = (voltage: number): string => {
    if (voltage <= -65) return '#38bdf8'; // sky-400 (বিশ্রাম)
    if (voltage < -45) return '#a3e635';  // lime-400 (সাব-থ্রেশহোল্ড)
    if (voltage < 0) return '#fbbf24';    // amber-400 (ডিপোলারাইজেশন)
    return '#f43f5e';                     // rose-500 (অ্যাকশন পটেনশিয়াল স্পাইক)
  };

  const triggerStimulus = (neuronId: string, durationMs: number = 8.0, currentNa: number = 14.0) => {
    activeStimulusRef.current[neuronId] = currentNa;
    setTimeout(() => {
      delete activeStimulusRef.current[neuronId];
    }, durationMs);
  };

  const triggerHebbianPairing = () => {
    triggerStimulus('A1', 12.0, 14.0);
    triggerStimulus('B1', 12.0, 14.0);
    // হেবিয়ান পেয়ারিংয়ে রিওয়ার্ড ডোপামিন নিঃসরণ
    circuitRef.current.getNeuromodulatorSystem().triggerRewardBurst(1.0);
  };

  const triggerRecallTest = () => {
    triggerStimulus('A1', 10.0, 14.0);
  };

  const triggerRewardDopamine = () => {
    circuitRef.current.getNeuromodulatorSystem().triggerRewardBurst(1.5);
  };

  const triggerAttentionACh = () => {
    circuitRef.current.getNeuromodulatorSystem().triggerAttentionPulse(1.2);
  };

  const toggleSleepCycle = () => {
    const nextSleep = !isSleeping;
    setIsSleeping(nextSleep);
    glymphaticRef.current.setSleepState(nextSleep);
  };

  // ক্যানভাস রেন্ডারিং ও ফিজিক্স লুপ
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let patrolAngle = 0;

    const renderLoop = (timestamp: number) => {
      const circuit = circuitRef.current;
      const glymphatic = glymphaticRef.current;
      const neuroSystem = circuit.getNeuromodulatorSystem();

      patrolAngle += 0.03;

      if (isRunning) {
        // স্লাইডার প্যারামিটার প্রয়োগ
        circuit.getAstrocyte().accumulateExtracellularPotassium((extracellularK - 3.5) * 0.005);
        neuroSystem.setDirectLevel('serotoninUm', serotoninLevel);
        neuroSystem.setDirectLevel('norepinephrineUm', norepinephrineLevel);

        const subSteps = 4;
        const dt = 0.2; // 0.8 ms simulation per frame

        for (let s = 0; s < subSteps; s++) {
          const stimulusMap = new Map<string, number>();
          Object.entries(activeStimulusRef.current).forEach(([id, current]) => {
            stimulusMap.set(id, current);
          });

          const state = circuit.step(dt, stimulusMap);

          // স্পাইক হলে ট্রাভেলিং পালস তৈরি
          Object.entries(state.neuronVoltages).forEach(([id, v]) => {
            if (v > 10.0 && Math.random() < 0.28) {
              nodePositions.forEach((target) => {
                if (target.id !== id && Math.random() < 0.35) {
                  particlesRef.current.push({
                    sourceId: id,
                    targetId: target.id,
                    progress: 0,
                    speed: 0.05 + Math.random() * 0.03,
                    color: getVoltageColor(v),
                  });
                }
              });
              glymphatic.depositMetabolicWaste(0.06);
            }
          });

          const trackedV = state.neuronVoltages[selectedNeuron] ?? -65.0;
          voltageHistoryRef.current.push({ time: state.timeMs, v: trackedV });
          if (voltageHistoryRef.current.length > 200) {
            voltageHistoryRef.current.shift();
          }

          glymphatic.step(dt);
        }

        const currentState = circuit.step(0.01, new Map());
        setNeuronVoltages({ ...currentState.neuronVoltages });
        setNeuronAtpLevels({ ...currentState.neuronAtpLevels });
        setSynapticWeights({ ...currentState.synapticWeights });
        setWasteLevel(glymphatic.getState().wasteLevelUnits);
        setCsfPressure(currentState.csf.ventricularPressureMmhg);
        setDopamineLevel(currentState.neuromodulators.dopamineUm);
        setAcetylcholineLevel(currentState.neuromodulators.acetylcholineUm);
      }

      // ক্যানভাস ক্লিয়ার
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // ব্যাকগ্রাউন্ড (ঘুমন্ত অবস্থায় গভীর গাঢ় নীল, জাগ্রত অবস্থায় ডার্ক স্লেট)
      ctx.fillStyle = isSleeping ? '#020617' : '#0a0f1d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // নিউরোমডুলেটর অ্যাম্বিয়েন্ট গ্লো
      if (dopamineLevel > 0.3) {
        ctx.fillStyle = `rgba(245, 158, 11, ${Math.min(0.2, dopamineLevel * 0.1)})`; // গোল্ডেন ডোপামিন ফিল্ড
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (acetylcholineLevel > 0.4) {
        ctx.fillStyle = `rgba(6, 182, 212, ${Math.min(0.18, acetylcholineLevel * 0.08)})`; // সায়ান অ্যাটেনশন ফিল্ড
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // ১. জৈবিক অ্যাস্ট্রোসাইটিক অ্যান্ড-ফিট চিত্রায়ন (Astrocytes with radiating processes)
      gliaPositions.filter((g) => g.type === 'Astrocyte').forEach((astro) => {
        ctx.save();
        ctx.translate(astro.x, astro.y);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 1.2;

        // তারকা সদৃশ ৮টি রেডিয়েটিং প্রসেস
        for (let a = 0; a < 8; a++) {
          const angle = (a * Math.PI) / 4 + Math.sin(patrolAngle * 0.5) * 0.1;
          const length = 38 + Math.sin(patrolAngle + a) * 6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          const endX = Math.cos(angle) * length;
          const endY = Math.sin(angle) * length;
          ctx.lineTo(endX, endY);
          ctx.stroke();

          // অ্যান্ড-ফুট বাল্ব
          ctx.beginPath();
          ctx.arc(endX, endY, 3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
          ctx.fill();
        }

        // অ্যাস্ট্রোসাইট সোমা
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.restore();
      });

      // ২. জৈবিক মাইক্রোগ্লিয়াল রামাইড প্যাট্রোলিং চিত্রায়ন (Patrolling Microglia)
      gliaPositions.filter((g) => g.type === 'Microglia').forEach((micro) => {
        ctx.save();
        const patrolX = micro.x + Math.cos(patrolAngle) * 20;
        const patrolY = micro.y + Math.sin(patrolAngle) * 15;
        ctx.translate(patrolX, patrolY);

        ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
        ctx.lineWidth = 1.5;

        // রামাইফাইড শাখান্বিত ফিলোপোডিয়া
        for (let m = 0; m < 5; m++) {
          const angle = (m * Math.PI * 2) / 5 + patrolAngle * 0.4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(angle) * 24, Math.sin(angle) * 24);
          ctx.stroke();
        }

        // মাইক্রোগ্লিয়া নিউক্লিয়াস
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#a855f7';
        ctx.shadowColor = '#c084fc';
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      });

      // ৩. অ্যাক্সন ও সিন্যাপ্টিক সংযোগ রেখা এবং PNN কনসোলিডেশন
      nodePositions.forEach((src) => {
        nodePositions.forEach((tgt) => {
          if (src.id === tgt.id) return;
          const connKey = `${src.id}->${tgt.id}`;
          const weight = synapticWeights[connKey] ?? 0.45;

          if (weight > 0.4) {
            ctx.beginPath();
            ctx.moveTo(src.x, src.y);
            ctx.lineTo(tgt.x, tgt.y);
            const isStrengthened = weight > 1.1;
            ctx.strokeStyle = isStrengthened
              ? `rgba(244, 63, 94, ${Math.min(0.85, weight * 0.5)})`
              : 'rgba(100, 116, 139, 0.25)';
            ctx.lineWidth = isStrengthened ? Math.min(4, weight * 2) : 1;
            ctx.stroke();

            // PNN মেমরি কনসোলিডেশন ইন্ডিকেটর (গোল্ডেন হেক্সাগোনাল রিং)
            if (weight > 1.3) {
              const midX = (src.x + tgt.x) / 2;
              const midY = (src.y + tgt.y) / 2;
              ctx.save();
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)'; // গোল্ডেন PNN
              ctx.lineWidth = 1.5;
              ctx.strokeRect(midX - 7, midY - 7, 14, 14); // PNN ল্যাটিস প্রতীক
              ctx.font = 'bold 8px monospace';
              ctx.fillStyle = '#fbbf24';
              ctx.fillText('PNN', midX - 8, midY + 14);
              ctx.restore();
            }
          }
        });
      });

      // ৪. বৈদ্যুতিক পালস ভ্রমণ অ্যানিমেশন
      particlesRef.current.forEach((p) => {
        const src = nodePositions.find((n) => n.id === p.sourceId);
        const tgt = nodePositions.find((n) => n.id === p.targetId);
        if (src && tgt) {
          const currentX = src.x + (tgt.x - src.x) * p.progress;
          const currentY = src.y + (tgt.y - src.y) * p.progress;

          ctx.beginPath();
          ctx.arc(currentX, currentY, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.fill();
          p.progress += p.speed;
        }
      });
      particlesRef.current = particlesRef.current.filter((p) => p.progress < 1.0);

      // ৫. নিউরোনাল সোমা ও মেমব্রেন ভোল্টেজ নোড
      nodePositions.forEach((node) => {
        const v = neuronVoltages[node.id] ?? -65.0;
        const color = getVoltageColor(v);
        const isSelected = selectedNeuron === node.id;

        ctx.beginPath();
        ctx.arc(node.x, node.y, 22, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? 'rgba(56, 189, 248, 0.28)' : 'rgba(30, 41, 59, 0.55)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(node.x, node.y, 16, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.strokeStyle = color;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(node.x, node.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fill();

        ctx.font = '10px sans-serif';
        ctx.fillStyle = '#cbd5e1';
        ctx.textAlign = 'center';
        ctx.fillText(node.label, node.x, node.y + 30);

        ctx.font = 'bold 9px monospace';
        ctx.fillStyle = color;
        ctx.fillText(`${v.toFixed(1)} mV`, node.x, node.y - 20);
      });

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    animationFrameId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [
    isRunning,
    selectedNeuron,
    isSleeping,
    synapticWeights,
    neuronVoltages,
    extracellularK,
    serotoninLevel,
    norepinephrineLevel,
    dopamineLevel,
    acetylcholineLevel,
  ]);

  return (
    <div className="bg-slate-900/90 rounded-2xl p-3 sm:p-5 border border-slate-800 text-slate-200 shadow-2xl space-y-4 sm:space-y-5 w-full min-w-0 overflow-hidden">
      {/* হেডার ও প্রধান কন্ট্রোল বার */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3 w-full min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-950 border border-indigo-700/60 flex items-center justify-center text-indigo-400 shrink-0">
            <Brain className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              অর্গানিক ইন্টেলিজেন্স (OI) বায়ো-ড্যাশবোর্ড
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              বায়োলজিক্যাল নিউরোমডুলেশন (DA/5-HT/ACh/NE), PNN কনসোলিডেশন ও গ্লিয়া
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              isRunning ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isRunning ? 'পজ' : 'চালান'}
          </button>

          <button
            onClick={toggleSleepCycle}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer border ${
              isSleeping
                ? 'bg-indigo-950 border-indigo-500 text-indigo-200 shadow-lg shadow-indigo-950/60'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {isSleeping ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-400" />}
            {isSleeping ? 'জাগ্রত করুন' : 'নিদ্রাকালীন ওয়াশ'}
          </button>
        </div>
      </div>

      {/* প্রধান ক্যানভাস ও পার্শ্ববর্তী কন্ট্রোল গ্রিড */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full min-w-0">
        {/* ক্যানভাস (বামপাশে ২ কলাম) */}
        <div className="lg:col-span-2 relative bg-slate-950 rounded-xl border border-slate-800 p-2 sm:p-3 overflow-hidden flex flex-col items-center w-full min-w-0">
          <canvas
            ref={canvasRef}
            width={540}
            height={370}
            className="rounded-lg cursor-crosshair w-full max-w-full h-auto aspect-[540/370] block touch-none"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const scaleX = 540 / rect.width;
              const scaleY = 370 / rect.height;
              const clickX = (e.clientX - rect.left) * scaleX;
              const clickY = (e.clientY - rect.top) * scaleY;

              nodePositions.forEach((n) => {
                const dist = Math.hypot(n.x - clickX, n.y - clickY);
                if (dist < 28) {
                  setSelectedNeuron(n.id);
                  triggerStimulus(n.id);
                }
              });
            }}
          />

          <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 text-[10px] sm:text-[11px] text-slate-400 px-1 mt-2">
            <span>টিপ: নোডে ক্লিক করে স্টিমুলেট করুন | <span className="text-amber-400 font-semibold">PNN</span>: মেমরি লক</span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-sky-400 inline-block"></span> -৭০ mV
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block"></span> +৩০ mV
              </span>
            </div>
          </div>
        </div>

        {/* ডানদিকের অসিলোস্কোপ ও স্টিমুলেশন প্যানেল */}
        <div className="space-y-3 flex flex-col justify-between w-full min-w-0">
          {/* অসিলোস্কোপ */}
          <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-cyan-400 font-semibold font-mono">
                <Activity className="w-3.5 h-3.5" /> অসিলোস্কোপ: {selectedNeuron}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/40">
                  ATP: {(neuronAtpLevels[selectedNeuron] ?? 100.0).toFixed(0)}%
                </span>
                <span className="text-xs font-mono font-bold text-white">
                  {(neuronVoltages[selectedNeuron] ?? -65.0).toFixed(1)} mV
                </span>
              </div>
            </div>

            <div className="h-24 bg-slate-900/80 rounded-lg border border-slate-800/80 p-1 relative flex items-center overflow-hidden">
              <svg className="w-full h-full">
                <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#334155" strokeDasharray="3 3" />
                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.8"
                  points={voltageHistoryRef.current
                    .map((pt, idx) => {
                      const x = (idx / 200) * 280;
                      const y = 95 - ((pt.v - (-80)) / 120) * 95;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
              </svg>
            </div>
          </div>

          {/* লাইভ স্টিমুলেশন বাটন ও হেবিয়ান পেয়ারিং */}
          <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 space-y-2">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" /> স্টিমুলাস ইনজেকশন
            </span>

            <div className="grid grid-cols-3 gap-1.5">
              {nodePositions.map((n) => (
                <button
                  key={`btn-stim-${n.id}`}
                  onClick={() => triggerStimulus(n.id)}
                  className={`px-2 py-1.5 rounded text-xs font-mono font-bold transition cursor-pointer border ${
                    selectedNeuron === n.id
                      ? 'bg-indigo-600 border-indigo-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {n.id}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-col gap-1.5">
              <button
                onClick={triggerHebbianPairing}
                className="w-full py-1.5 rounded bg-rose-950/80 hover:bg-rose-900/80 border border-rose-700/60 text-rose-300 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Flame className="w-3.5 h-3.5" /> হেবিয়ান পেয়ারিং [A + B] + ডোপামিন
              </button>
              <button
                onClick={triggerRecallTest}
                className="w-full py-1.5 rounded bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-700/60 text-emerald-300 text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> প্যাটার্ন মেমরি রিকল (শুধুমাত্র A1)
              </button>
            </div>
          </div>

          {/* CSF ও মেটাবলিক স্ট্যাটাস */}
          <div className="bg-slate-950 rounded-xl p-2.5 border border-slate-800 text-xs space-y-1.5 font-mono">
            <div className="flex justify-between items-center text-slate-400">
              <span className="flex items-center gap-1"><Droplets className="w-3 h-3 text-cyan-400" /> CSF প্রেসার:</span>
              <span className="text-cyan-300 font-bold">{csfPressure.toFixed(1)} mmHg</span>
            </div>
            <div className="flex justify-between items-center text-slate-400">
              <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /> অ্যাক্সন সল্টেটরি সঞ্চালন:</span>
              <span className="text-amber-300 font-bold">~০.৮ ms ডিলে</span>
            </div>
            <div className="flex justify-between items-center text-slate-400">
              <span className="flex items-center gap-1"><HeartPulse className="w-3 h-3 text-emerald-400" /> ANLS ল্যাকটেট শাটল:</span>
              <span className="text-emerald-300 font-bold">সক্রিয় ফিডিং</span>
            </div>
            <div className="flex justify-between items-center text-slate-400">
              <span>মেটাবলিক বর্জ্য:</span>
              <span className={`font-bold ${wasteLevel > 50 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {wasteLevel.toFixed(1)} Units
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${isSleeping ? 'bg-indigo-400 animate-pulse' : 'bg-rose-500'}`}
                style={{ width: `${Math.min(100, (wasteLevel / 70) * 100)}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* নিচের পূর্ণাঙ্গ বায়োকেমিক্যাল ও স্লাইডার কন্ট্রোল প্যানেল */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-950/80 p-3 sm:p-4 rounded-xl border border-slate-800 w-full min-w-0">
        {/* ১. আয়ন ও হোমরিওস্ট্যাসিস স্লাইডার */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" /> বহিঃস্থ [K⁺]o স্তর:
            </span>
            <span className="font-mono text-cyan-400 font-bold">{extracellularK.toFixed(1)} mM</span>
          </div>
          <input
            type="range"
            min="2.5"
            max="12.0"
            step="0.1"
            value={extracellularK}
            onChange={(e) => setExtracellularK(parseFloat(e.target.value))}
            className="w-full accent-cyan-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
          <span className="text-[10px] text-slate-500 block">স্বাভাবিক: ৩.৫ mM | &gt;৮ mM সিজার ঝুঁকি</span>
        </div>

        {/* ২. এটিপি কনসাম্পশন ও মাইটোকনড্রিয়া স্লাইডার */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-1">
              <HeartPulse className="w-3.5 h-3.5 text-rose-400" /> এটিপি খরচ হার:
            </span>
            <span className="font-mono text-rose-400 font-bold">{atpRateMultiplier.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="3.0"
            step="0.1"
            value={atpRateMultiplier}
            onChange={(e) => setAtpRateMultiplier(parseFloat(e.target.value))}
            className="w-full accent-rose-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
          />
          <span className="text-[10px] text-slate-500 block">সোডিয়াম পাম্প শক্তি খরচ গুণক</span>
        </div>

        {/* ৩. নিউরোমডুলেশন: ডোপামিন ও রিওয়ার্ড গেটিং */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-1 text-amber-300">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> ডোপামিন (DA):
            </span>
            <span className="font-mono text-amber-400 font-bold">{dopamineLevel.toFixed(2)} μM</span>
          </div>
          <button
            onClick={triggerRewardDopamine}
            className="w-full py-1 bg-amber-950/80 hover:bg-amber-900/80 border border-amber-600/60 text-amber-200 text-xs rounded transition cursor-pointer font-semibold"
          >
            + রিওয়ার্ড বার্স্ট (Phasic DA)
          </button>
          <span className="text-[10px] text-slate-500 block">৩-ফ্যাক্টর হেবিয়ান প্লাস্টিসিটি গেট</span>
        </div>

        {/* ৪. নিউরোমডুলেশন: অ্যাসিটাইলকোলিন (মনোযোগ) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-1 text-teal-300">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-400" /> অ্যাসিটাইলকোলিন (ACh):
            </span>
            <span className="font-mono text-teal-400 font-bold">{acetylcholineLevel.toFixed(2)} μM</span>
          </div>
          <button
            onClick={triggerAttentionACh}
            className="w-full py-1 bg-teal-950/80 hover:bg-teal-900/80 border border-teal-600/60 text-teal-200 text-xs rounded transition cursor-pointer font-semibold"
          >
            + ফোকাসড অ্যাটেনশন পালস
          </button>
          <span className="text-[10px] text-slate-500 block">নতুন প্যাটার্ন ইনপুটে লার্নিং বুস্ট</span>
        </div>
      </div>
    </div>
  );
};
