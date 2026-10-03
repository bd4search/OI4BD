/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * BackendBrainConsole — সার্ভার ব্যাকএন্ড অর্গানিক ব্রেন লাইভ মনিটর ও এপিআই কন্ট্রোলার
 * Node.js / Express সার্ভারে অবিরাম চলমান জৈব মস্তিষ্কের লাইভ স্টেট মনিটরিং
 */

import React, { useState, useEffect } from 'react';
import {
  Server,
  Zap,
  ShieldAlert,
  Moon,
  Sun,
  Brain,
  Cpu,
  RefreshCw,
  CheckCircle2,
  HeartPulse,
} from 'lucide-react';

export const BackendBrainConsole: React.FC = () => {
  const [backendState, setBackendState] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastActionMessage, setLastActionMessage] = useState<string>('সার্ভার থেকে লাইভ স্টেট লোড হচ্ছে...');

  const fetchBackendState = async () => {
    try {
      const res = await fetch('/api/brain/state');
      if (res.ok) {
        const data = await res.json();
        setBackendState(data);
        setLoading(false);
      }
    } catch {
      // যদি অফলাইন থাকে
    }
  };

  useEffect(() => {
    fetchBackendState();
    const interval = setInterval(fetchBackendState, 800);
    return () => clearInterval(interval);
  }, []);

  const handleStimulate = async () => {
    try {
      const res = await fetch('/api/brain/stimulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ neuronId: 'Sensory_A1', currentNa: 16.0 }),
      });
      const data = await res.json();
      setLastActionMessage(data.message);
      fetchBackendState();
    } catch {
      setLastActionMessage('রিকোয়েস্ট ব্যর্থ হয়েছে');
    }
  };

  const handleThreat = async () => {
    try {
      const res = await fetch('/api/brain/threat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intensity: 1.0 }),
      });
      const data = await res.json();
      setLastActionMessage(`হুমকি শনাক্ত! অ্যামিগডালা ভয়ের মাত্রা: ${data.amygdala.fearLevel.toFixed(2)}`);
      fetchBackendState();
    } catch {
      setLastActionMessage('রিকোয়েস্ট ব্যর্থ হয়েছে');
    }
  };

  const handleToggleSleep = async () => {
    if (!backendState) return;
    const nextState = !backendState.isSleeping;
    try {
      const res = await fetch('/api/brain/sleep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSleeping: nextState }),
      });
      const data = await res.json();
      setLastActionMessage(data.isSleeping ? 'ব্যাকএন্ড ব্রেন ঘুমের মোডে গেল (বর্জ্য ফ্লাশ শুরু)' : 'ব্যাকএন্ড ব্রেন জাগ্রত হলো');
      fetchBackendState();
    } catch {
      setLastActionMessage('রিকোয়েস্ট ব্যর্থ হয়েছে');
    }
  };

  const handleRecallMemory = async () => {
    try {
      const res = await fetch('/api/brain/memory/recall', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partialCue: [1, 0, 0, 0, 1, 0, 0, 0] }),
      });
      const data = await res.json();
      setLastActionMessage(`হিপোক্যাম্পাল রিকল নির্ভুলতা: ${data.recallResult.completionAccuracy.toFixed(0)}%`);
      fetchBackendState();
    } catch {
      setLastActionMessage('রিকোয়েস্ট ব্যর্থ হয়েছে');
    }
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl p-5 border border-slate-800 text-slate-200 shadow-xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-950 border border-emerald-600/60 flex items-center justify-center text-emerald-400">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              Node.js Express ব্যাকএন্ড সার্ভার জৈব মস্তিষ্ক (Server-Side Wetware Engine)
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800/60 font-mono">
                LIVE & AUTONOMOUS
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              ব্রাউজারের বাইরে সার্ভার প্রসেসের ভেতর স্বয়ংক্রিয়ভাবে চলমান সম্পূর্ণ জৈবিক মস্তিষ্ক
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/40 px-2.5 py-1 rounded-lg flex items-center gap-1.5">
            <HeartPulse className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>অবিরাম জীবনচক্র সচল</span>
          </span>
        </div>
      </div>

      {/* ব্যাকএন্ড স্টেট কার্ডস */}
      {backendState && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase">সমগ্র মস্তিষ্কের ATP</span>
            <p className="text-sm font-bold font-mono text-emerald-400 mt-1">
              {backendState.wholeBrainAtpPercentage.toFixed(1)}%
            </p>
          </div>
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase">থ্যালামিক গেটিং ফিল্টার</span>
            <p className="text-sm font-bold font-mono text-cyan-400 mt-1">
              {backendState.thalamocorticalGating === 1 ? 'উন্মুক্ত (১.০)' : 'ঘুমের ব্লকেজ (০.০৫)'}
            </p>
          </div>
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase">অ্যামিগডালা ভয়ের মাত্রা</span>
            <p className="text-sm font-bold font-mono text-rose-400 mt-1">
              {backendState.amygdala.fearLevel.toFixed(2)}
            </p>
          </div>
          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase">সেরিব্রাল রক্তপ্রবাহ (CBF)</span>
            <p className="text-sm font-bold font-mono text-amber-400 mt-1">
              {backendState.neurovascular.cerebralBloodFlowMlPerMin.toFixed(1)} ml/min
            </p>
          </div>
        </div>
      )}

      {/* লাইভ ব্যাকএন্ড কন্ট্রোল বোতামসমূহ */}
      <div className="flex flex-wrap gap-2.5">
        <button
          onClick={handleStimulate}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5" /> সার্ভারে সেন্সরি কারেন্ট ইনজেক্ট
        </button>

        <button
          onClick={handleThreat}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/60 text-xs font-semibold transition cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5" /> সার্ভারে হুমকি সংকেত (অ্যামিগডালা)
        </button>

        <button
          onClick={handleToggleSleep}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-950/80 hover:bg-indigo-900 text-indigo-300 border border-indigo-800/60 text-xs font-semibold transition cursor-pointer"
        >
          {backendState?.isSleeping ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          {backendState?.isSleeping ? 'সার্ভার ব্রেন জাগান' : 'সার্ভার ব্রেনকে ঘুমাতে পাঠান'}
        </button>

        <button
          onClick={handleRecallMemory}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-800/60 text-xs font-semibold transition cursor-pointer"
        >
          <Brain className="w-3.5 h-3.5" /> সার্ভারে হিপোক্যাম্পাল মেমরি রিকল
        </button>
      </div>

      {/* স্ট্যাটাস বার্তা */}
      <div className="p-2.5 bg-slate-950/90 rounded-lg border border-slate-800/80 text-xs font-mono text-cyan-300 flex items-center justify-between">
        <span>প্রতিক্রিয়া: {lastActionMessage}</span>
        <span className="text-slate-500 text-[10px]">REST API: /api/brain/*</span>
      </div>
    </div>
  );
};
