/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 11 & 12 Viewer: HippocampusViewer — হিপোক্যাম্পাল ট্রাই-সিন্যাপ্টিক লুপ ও ব্রেন ওয়েভস
 * 
 * লাইভ ফিচারস:
 *   ১. হিপোক্যাম্পাল ট্রাই-সিন্যাপ্টিক আর্কিটেকচার (EC -> DG -> CA3 -> CA1 -> Subiculum)।
 *   ২. প্যাটার্ন সেপারেশন ও রিকারেন্ট প্যাটার্ন কমপ্লিশন (Auto-Associative Pattern Completion)।
 *   ৩. রিয়েল-টাইম ব্রেন ওয়েভ অসিলোস্কোপ (৪০ Hz গামা, ৬ Hz থিটা ও শার্প-ওয়েভ রিপল)।
 *   ৪. নয়েজযুক্ত আংশিক সংকেত থেকে পূর্ণ স্মৃতি উদ্ধারের লাইভ টেস্ট স্যুট।
 */

import React, { useState, useEffect, useRef } from 'react';
import { Brain, Waves, Sparkles, Activity, CheckCircle, RefreshCw, Zap, ArrowRight, ShieldCheck } from 'lucide-react';
import { HippocampusCircuit, type HippocampusState } from '../biophysics/HippocampusCircuit';
import { devLogger } from '../utils/devLogger';

export const HippocampusViewer: React.FC = () => {
  const circuitRef = useRef<HippocampusCircuit>(new HippocampusCircuit());
  const [state, setState] = useState<HippocampusState>(circuitRef.current.getState());

  // ব্যবহারকারীর ইনপুট প্যাটার্ন (৮-বিট ভেক্টর)
  const [inputPattern, setInputPattern] = useState<number[]>([1, 1, 0, 0, 1, 0, 1, 0]);
  const [testCue, setTestCue] = useState<number[]>([1, 0, 0, 0, 1, 0, 0, 0]); // আংশিক ক্লু
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [oscMode, setOscMode] = useState<'active' | 'exploration' | 'slowWaveSleep'>('active');
  const [actionToast, setActionToast] = useState<string | null>(null);

  // LFP ওয়েভ হিস্ট্রি বাফার
  const lfpHistoryRef = useRef<number[]>([]);

  useEffect(() => {
    // প্রাথমিক ১টি স্মৃতি সংরক্ষণ করে শুরু করা
    circuitRef.current.encodeMemory([1, 1, 0, 0, 1, 0, 1, 0]);
  }, []);

  useEffect(() => {
    let animId: number;

    const loop = () => {
      if (isSimulating) {
        const nextState = circuitRef.current.step(0.5); // ০.৫ ms
        setState({ ...nextState });

        lfpHistoryRef.current.push(nextState.oscillatorState.localFieldPotentialMv);
        if (lfpHistoryRef.current.length > 200) {
          lfpHistoryRef.current.shift();
        }
      }
      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isSimulating]);

  // বিট টগল
  const toggleInputBit = (index: number) => {
    const updated = [...inputPattern];
    updated[index] = updated[index] === 1 ? 0 : 1;
    setInputPattern(updated);
  };

  // স্মৃতি সংরক্ষণ
  const handleEncode = () => {
    circuitRef.current.encodeMemory(inputPattern);
    const updated = circuitRef.current.getState();
    setState({ ...updated });
    setActionToast(`💾 হিপোক্যাম্পাসে ৮-বিট মেমরি সংরক্ষণ সম্পন্ন: [${inputPattern.join(', ')}] -> CA3 রিকারেন্ট সিন্যাপ্স কনসোলিডেশন!`);
    devLogger.addLog(
      'memory',
      'HippocampusCA3',
      `হিপোক্যাম্পাসে নতুন স্মৃতি এনকোডিং: [${inputPattern.join(', ')}] | মোট সংরক্ষিত স্মৃতি: ${updated.storedMemoriesCount} | ডেন্টেট গাইরাস স্পার্স এক্টিভেশন`,
      { pattern: inputPattern }
    );
    setTimeout(() => setActionToast(null), 3500);
  };

  // আংশিক ক্লু দিয়ে মেমরি রিকল টেস্ট
  const handleRecall = () => {
    const result = circuitRef.current.recallMemory(testCue, inputPattern);
    const updated = circuitRef.current.getState();
    setState({ ...updated });
    const pat = result.recalledPattern;
    const success = result.completionAccuracy >= 100;
    setActionToast(
      success
        ? `✨ পূর্ণ স্মৃতি পুনরুদ্ধার সফল (${result.completionAccuracy.toFixed(0)}%)! ক্লু: [${testCue.join(', ')}] -> CA3 আউটপুট: [${pat.join(', ')}]`
        : `🔍 স্মৃতি পুনরুদ্ধার ফলাফল (${result.completionAccuracy.toFixed(0)}%): [${pat.join(', ')}]`
    );
    devLogger.addLog(
      'memory',
      'HippocampusCA3',
      `হিপোক্যাম্পাল মেমরি রিকল: ক্লু=[${testCue.join(', ')}] -> পুনরুদ্ধারকৃত=[${pat.join(', ')}] | নির্ভুলতা=${result.completionAccuracy.toFixed(1)}% | ম্যাচ=${success ? 'হ্যাঁ' : 'না'}`,
      { testCue, recalledPattern: pat, targetPattern: inputPattern, success, accuracy: result.completionAccuracy }
    );
    setTimeout(() => setActionToast(null), 3500);
  };

  const handleModeChange = (mode: 'active' | 'exploration' | 'slowWaveSleep') => {
    setOscMode(mode);
    circuitRef.current.getOscillator().setMode(mode);
  };

  const handleReset = () => {
    circuitRef.current.reset();
    setInputPattern([1, 1, 0, 0, 1, 0, 1, 0]);
    setTestCue([1, 0, 0, 0, 1, 0, 0, 0]);
    lfpHistoryRef.current = [];
    setState(circuitRef.current.getState());
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl p-3 sm:p-5 border border-slate-800 text-slate-200 shadow-xl space-y-4 sm:space-y-5 w-full min-w-0 overflow-hidden">
      {/* হেডার */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3 w-full min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-950 border border-indigo-700/60 flex items-center justify-center text-indigo-400 shrink-0">
            <Brain className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white truncate">
              মডিউল ১১ ও ১২: হিপোক্যাম্পাল ট্রাই-সিন্যাপ্টিক লুপ ও ব্রেন ওয়েভস
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              EC $\to$ DG $\to$ CA3 $\to$ CA1 মেমরি পাথওয়ে, প্যাটার্ন কমপ্লিশন ও ৪০ Hz গামা অসিলেশন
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
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* লাইভ অ্যাকশন টোস্ট অ্যালার্ট */}
      {actionToast && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-indigo-950/80 border border-indigo-700/60 text-indigo-200 text-xs font-medium animate-pulse">
          <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* হিপোক্যাম্পাল ৫-পর্যায়ের সার্কিট পাইপলাইন */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 w-full min-w-0">
        {/* ১. Entorhinal Cortex */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-slate-800 min-w-0">
          <div className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
            <span>১. EC ইনপুট</span>
            <span className="text-[9px] text-slate-500 font-mono">Layer II/III</span>
          </div>
          <div className="grid grid-cols-4 gap-1 my-2">
            {state.ecActivity.map((v, i) => (
              <div
                key={`ec-${i}`}
                className={`h-4 rounded text-[9px] font-mono font-bold flex items-center justify-center ${
                  v > 0.5 ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/50' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {v > 0.5 ? '1' : '0'}
              </div>
            ))}
          </div>
          <div className="text-[10px] text-slate-400 truncate">পারফোরেন্ট পাথওয়ে</div>
        </div>

        {/* ২. Dentate Gyrus */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-indigo-900/50 min-w-0">
          <div className="text-[11px] font-semibold text-indigo-300 flex items-center justify-between">
            <span>২. DG গ্র্যানিউল</span>
            <span className="text-[9px] text-indigo-400 font-mono">স্পার্স কোড</span>
          </div>
          <div className="grid grid-cols-4 gap-1 my-2">
            {state.dgActivity.map((v, i) => (
              <div
                key={`dg-${i}`}
                className={`h-4 rounded text-[9px] font-mono font-bold flex items-center justify-center ${
                  v > 0.5 ? 'bg-indigo-500 text-white shadow-sm shadow-indigo-500/50' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {v > 0.5 ? '1' : '0'}
              </div>
            ))}
          </div>
          <div className="text-[10px] text-indigo-400 truncate">প্যাটার্ন সেপারেশন</div>
        </div>

        {/* ৩. CA3 Recurrent Matrix */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-rose-900/50 min-w-0">
          <div className="text-[11px] font-semibold text-rose-300 flex items-center justify-between">
            <span>৩. CA3 রিকারেন্ট</span>
            <Sparkles className="w-3 h-3 text-rose-400" />
          </div>
          <div className="grid grid-cols-4 gap-1 my-2">
            {state.ca3Activity.map((v, i) => (
              <div
                key={`ca3-${i}`}
                className={`h-4 rounded text-[9px] font-mono font-bold flex items-center justify-center ${
                  v > 0.5 ? 'bg-rose-500 text-white shadow-sm shadow-rose-500/50' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {v > 0.5 ? '1' : '0'}
              </div>
            ))}
          </div>
          <div className="text-[10px] text-rose-400 truncate">প্যাটার্ন কমপ্লিশন</div>
        </div>

        {/* ৪. CA1 Comparator */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-amber-900/50 min-w-0">
          <div className="text-[11px] font-semibold text-amber-300 flex items-center justify-between">
            <span>৪. CA1 তুলনাকারী</span>
            <span className="text-[9px] text-amber-400 font-mono">শ্যাফার</span>
          </div>
          <div className="grid grid-cols-4 gap-1 my-2">
            {state.ca1Activity.map((v, i) => (
              <div
                key={`ca1-${i}`}
                className={`h-4 rounded text-[9px] font-mono font-bold flex items-center justify-center ${
                  v > 0.5 ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-500/50' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {v > 0.5 ? '1' : '0'}
              </div>
            ))}
          </div>
          <div className="text-[10px] text-amber-400 truncate">
            মিসম্যাচ: {state.mismatchScore.toFixed(0)}%
          </div>
        </div>

        {/* ৫. Subiculum */}
        <div className="bg-slate-950/80 p-3 rounded-xl border border-emerald-900/50 min-w-0">
          <div className="text-[11px] font-semibold text-emerald-300 flex items-center justify-between">
            <span>৫. সাবিকুলাম</span>
            <ShieldCheck className="w-3 h-3 text-emerald-400" />
          </div>
          <div className="grid grid-cols-4 gap-1 my-2">
            {state.subiculumOutput.map((v, i) => (
              <div
                key={`sub-${i}`}
                className={`h-4 rounded text-[9px] font-mono font-bold flex items-center justify-center ${
                  v > 0.5 ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/50' : 'bg-slate-800 text-slate-500'
                }`}
              >
                {v > 0.5 ? '1' : '0'}
              </div>
            ))}
          </div>
          <div className="text-[10px] text-emerald-400 truncate">কর্টেক্স আউটপুট</div>
        </div>
      </div>

      {/* দুটি প্রধান পরীক্ষাগার: ১. অটো-অ্যাসোসিয়েটিভ প্যাটার্ন কমপ্লিশন এবং ২. ব্রেন ওয়েভস */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 w-full min-w-0">
        {/* ল্যাব ১: অটো-অ্যাসোসিয়েটিভ মেমরি কমপ্লিশন টেস্ট */}
        <div className="bg-slate-950 rounded-xl p-3.5 border border-slate-800 space-y-3 min-w-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-rose-400" />
              CA3 রিকারেন্ট মেমরি রিকল (Pattern Completion):
            </span>
            <span className="text-xs font-mono font-bold text-emerald-400">
              সংরক্ষিত স্মৃতি: {state.storedMemoriesCount} টি
            </span>
          </div>

          {/* ইনপুট তৈরি ও এনকোড */}
          <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span>ক) মূল স্মৃতি তৈরি করুন (ক্লিক করে বিট টগল করুন):</span>
              <button
                onClick={handleEncode}
                className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition cursor-pointer flex items-center gap-1"
              >
                <CheckCircle className="w-3 h-3" /> সংরক্ষণ (Encode)
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {inputPattern.map((bit, idx) => (
                <button
                  key={`in-bit-${idx}`}
                  onClick={() => toggleInputBit(idx)}
                  className={`h-7 rounded font-mono font-bold text-xs transition cursor-pointer border ${
                    bit === 1
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300 shadow-md shadow-cyan-500/30'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {bit}
                </button>
              ))}
            </div>
          </div>

          {/* আংশিক ক্লু ও স্বয়ংক্রিয় রিকল */}
          <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span>খ) অসম্পূর্ণ ক্লু ইনপুট (Partial Cue - মাত্র ২৫% সংকেত):</span>
              <button
                onClick={handleRecall}
                className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold transition cursor-pointer flex items-center gap-1"
              >
                <Zap className="w-3 h-3" /> রিকল চালান (Recall)
              </button>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {testCue.map((bit, idx) => (
                <div
                  key={`cue-bit-${idx}`}
                  className={`h-7 rounded font-mono font-bold text-xs flex items-center justify-center border ${
                    bit === 1
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-800 text-slate-500 border-slate-700'
                  }`}
                >
                  {bit}
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center text-[11px] pt-1">
              <span className="text-slate-400">CA3 রিকারেন্ট নেটওয়ার্কের ফলাফল:</span>
              <span className="font-mono font-bold text-emerald-400">
                নির্ভুলতা: {state.lastRecallAccuracy.toFixed(0)}% পূর্ণ স্মৃতি পুনরুদ্ধার!
              </span>
            </div>
          </div>
        </div>

        {/* ল্যাব ২: রিয়েল-টাইম ব্রেন ওয়েভস ও LFP অসিলোস্কোপ */}
        <div className="bg-slate-950 rounded-xl p-3.5 border border-slate-800 space-y-3 min-w-0 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Waves className="w-3.5 h-3.5 text-cyan-400" />
              ব্রেন ওয়েভস ও লোকাল ফিল্ড পটেনশিয়াল (LFP):
            </span>
            <span className="text-xs font-mono font-bold text-cyan-300">
              ব্যান্ড: {state.oscillatorState.currentBand}
            </span>
          </div>

          {/* LFP স্ক্রিন */}
          <div className="h-32 bg-slate-900/90 rounded-lg border border-slate-800 p-1 relative overflow-hidden flex items-center">
            <svg className="w-full h-full">
              <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#334155" strokeDasharray="3 3" />
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.8"
                points={lfpHistoryRef.current
                  .map((v, idx) => {
                    const x = (idx / 200) * 350;
                    const y = 64 - (v / 3.0) * 55;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            </svg>
          </div>

          {/* ব্রেন ওয়েভ মোড বাটন */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleModeChange('active')}
              className={`py-1.5 rounded text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1 border ${
                oscMode === 'active'
                  ? 'bg-cyan-600 text-white border-cyan-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Zap className="w-3 h-3 text-amber-400" /> ৪০Hz গামা (মনোযোগ)
            </button>
            <button
              onClick={() => handleModeChange('exploration')}
              className={`py-1.5 rounded text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1 border ${
                oscMode === 'exploration'
                  ? 'bg-indigo-600 text-white border-indigo-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Waves className="w-3 h-3 text-indigo-400" /> ৬Hz থিটা (মেমরি)
            </button>
            <button
              onClick={() => handleModeChange('slowWaveSleep')}
              className={`py-1.5 rounded text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1 border ${
                oscMode === 'slowWaveSleep'
                  ? 'bg-rose-600 text-white border-rose-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Brain className="w-3 h-3 text-rose-300" /> ২Hz ঘুম (SWR রিপ্লে)
            </button>
          </div>

          <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-900 border border-slate-800 font-mono">
            <span className="text-slate-400">PING সিনক্রোনাইজেশন:</span>
            <span className={`font-semibold ${state.oscillatorState.isPingSynchronized ? 'text-emerald-400' : 'text-amber-400'}`}>
              {state.oscillatorState.isPingSynchronized ? 'PV+ সক্রিয় সিনক্রোনি' : 'স্বাভাবিক ডিসিনক্রোনি'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
