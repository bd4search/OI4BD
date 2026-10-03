/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ১০০ মিলি-সেকেন্ড লাইভ ভ্যালিডেশন ভিউয়ার (100ms Live Verification Component)
 * ক্রোনোলজিক্যাল ট্রেস, ইন্টারেক্টিভ চার্ট, সুইপ অ্যানিমেশন এবং সেন্ট্রালাইজড মোবাইল লগিং।
 */

import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle, RefreshCw, Activity, Zap, Play, Sparkles } from 'lucide-react';
import { run100msMembraneSimulation, type SimulationReport } from '../biophysics/testRunner';
import { devLogger } from '../utils/devLogger';

export const LiveTest100ms: React.FC = () => {
  const [pulseCurrent, setPulseCurrent] = useState<number>(0.5);
  const [dt, setDt] = useState<number>(0.1);
  const [report, setReport] = useState<SimulationReport>(() =>
    run100msMembraneSimulation(0.1, 0.5)
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [playbackProgress, setPlaybackProgress] = useState<number>(100);
  const [lastActionToast, setLastActionToast] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  const handleRerun = (customCurrent?: number) => {
    const current = customCurrent !== undefined ? customCurrent : pulseCurrent;
    if (customCurrent !== undefined) {
      setPulseCurrent(customCurrent);
    }

    setIsRunning(true);
    setPlaybackProgress(0);
    setLastActionToast('সিমুলেশন গণনা ও সুইপ চলমান...');

    // বায়োলজিক্যাল ক্যালকুলেশন
    const updated = run100msMembraneSimulation(dt, current);
    setReport(updated);

    // সেন্ট্রাল মোবাইল লগিং
    devLogger.addLog(
      'cellular',
      '100msMembrane',
      `১০০ms মেমব্রেন সিমুলেশন সম্পন্ন: ইনপুট=${current} nA | সর্বোচ্চ V_m=${updated.maxDepolarizedMv.toFixed(2)} mV | বেসলাইন=${updated.baselineRestingMv.toFixed(2)} mV | প্যাসিভ ডিকে=${updated.finalDecayMv.toFixed(2)} mV`,
      {
        pulseCurrent: current,
        dt,
        passedResting: updated.passedRestingStability,
        passedDepolarization: updated.passedDepolarization,
        passedDecay: updated.passedPassiveDecay,
      }
    );

    // অ্যানিমেশন সুইপ
    if (timerRef.current) clearInterval(timerRef.current);
    let p = 0;
    timerRef.current = window.setInterval(() => {
      p += 5;
      if (p >= 100) {
        p = 100;
        if (timerRef.current) clearInterval(timerRef.current);
        setIsRunning(false);
        setLastActionToast(`✓ সফল! ডিপোলারাইজেশন: ${updated.maxDepolarizedMv.toFixed(2)} mV`);
        setTimeout(() => setLastActionToast(null), 3000);
      }
      setPlaybackProgress(p);
    }, 25);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const { records, passedRestingStability, passedDepolarization, passedPassiveDecay } = report;

  // বর্তমান প্লেব্যাক প্রগ্রেস অনুযায়ী ফিল্টার করা রেকর্ড
  const visibleRecords = records.filter(
    (pt) => pt.timeMs <= (playbackProgress / 100) * 100
  );

  // SVG চার্ট স্কেলিং
  const svgWidth = 600;
  const svgHeight = 220;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartW = svgWidth - paddingLeft - paddingRight;
  const chartH = svgHeight - paddingTop - paddingBottom;

  const minV = -75;
  const maxV = -55;

  const getX = (t: number) => paddingLeft + (t / 100) * chartW;
  const getY = (v: number) => {
    const clamped = Math.max(minV, Math.min(maxV, v));
    const ratio = (clamped - minV) / (maxV - minV);
    return paddingTop + (1 - ratio) * chartH;
  };

  const pathD = visibleRecords.reduce((acc, pt, idx) => {
    const x = getX(pt.timeMs).toFixed(1);
    const y = getY(pt.membranePotentialMv).toFixed(1);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  return (
    <div className="bg-slate-900/90 rounded-2xl p-3 sm:p-5 border border-slate-800 text-slate-200 shadow-xl space-y-4 sm:space-y-5 w-full min-w-0 overflow-hidden">
      {/* হেডার */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-700/60 flex items-center justify-center text-cyan-400 shrink-0">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              মডিউল ১: ১০০ মিলিসেকেন্ড আইসোলেটেড মেমব্রেন টেস্ট (100ms Verification)
            </h3>
            <p className="text-xs text-slate-400">
              ০-২০ms বেসলাইন স্থায়িত্ব ➔ ২০-৭০ms (+{pulseCurrent}nA) ডিপোলারাইজেশন ➔ ৭০-১০০ms প্যাসিভ রিকভারি
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* প্রিসেট পালস বাটন */}
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px] mr-1">পালস:</span>
            {[0.3, 0.5, 0.8, 1.2].map((curr) => (
              <button
                key={curr}
                onClick={() => handleRerun(curr)}
                className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                  pulseCurrent === curr
                    ? 'bg-cyan-600 text-white font-bold'
                    : 'text-slate-400 hover:text-cyan-300'
                }`}
              >
                +{curr}nA
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <input
              type="number"
              step="0.1"
              min="0.1"
              max="2.0"
              value={pulseCurrent}
              onChange={(e) => setPulseCurrent(Number(e.target.value))}
              className="w-16 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-cyan-300 font-mono text-xs"
            />
          </div>

          <button
            onClick={() => handleRerun()}
            disabled={isRunning}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold shadow transition cursor-pointer ${
              isRunning
                ? 'bg-cyan-800 text-cyan-200 cursor-not-allowed'
                : 'bg-cyan-600 hover:bg-cyan-500 active:scale-95'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            {isRunning ? 'সিমুলেশন চলছে...' : 'পুনরায় সিমুলেশন চালান'}
          </button>
        </div>
      </div>

      {/* লাইভ টোস্ট অ্যালার্ট */}
      {lastActionToast && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-cyan-950/80 border border-cyan-700/60 text-cyan-300 text-xs font-medium animate-pulse">
          <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{lastActionToast}</span>
        </div>
      )}

      {/* ৩টি মূল টেস্ট ফলাফল ব্যাজ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            passedRestingStability
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
              : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
          }`}
        >
          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold">১. ০-২০ ms বেসলাইন রেস্টিং</div>
            <div className="text-[11px] font-mono mt-0.5">
              V_m = {report.baselineRestingMv.toFixed(3)} mV (ড্রিফট: {report.baselineDriftMv.toFixed(5)} mV)
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">লিপিড বাইলেয়ার স্থায়িত্ব অক্ষত</div>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            passedDepolarization
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
              : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
          }`}
        >
          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold">২. ২০-৭০ ms ডিপোলারাইজেশন</div>
            <div className="text-[11px] font-mono mt-0.5">
              সর্বোচ্চ V_m = {report.maxDepolarizedMv.toFixed(2)} mV (বৃদ্ধি: +{(report.maxDepolarizedMv - (-70.0)).toFixed(2)} mV)
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">ইনজেক্টেড কারেন্ট ক্যাপাসিটিভ চার্জিং</div>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            passedPassiveDecay
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
              : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
          }`}
        >
          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold">৩. ৭০-১০০ ms প্যাসিভ ডিকে রিকভারি</div>
            <div className="text-[11px] font-mono mt-0.5">
              চূড়ান্ত V_m = {report.finalDecayMv.toFixed(2)} mV (τ = ২০ ms ট্র্যাকিং)
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">লিক চ্যানেল দ্বারা চার্জ স্বাভাবিকীকরণ</div>
          </div>
        </div>
      </div>

      {/* হাই-রেজোলিউশন SVG ভোল্টেজ ট্রেস চার্ট */}
      <div className="bg-slate-950 rounded-xl p-4 border border-slate-800/90 shadow-inner space-y-2">
        <div className="flex flex-wrap justify-between items-center text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            ১০০ মিলি-সেকেন্ড নিখুঁত ভোল্টেজ ট্রাজেক্টরি V_m(t):
          </span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-cyan-400">
              সুইপ: {playbackProgress}%
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              C_m: ১.০ nF | g_L: ০.০৫ μS | τ: ২০ ms
            </span>
          </div>
        </div>

        {/* সুইপ প্রগ্রেস বার */}
        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-cyan-400 h-full transition-all duration-75"
            style={{ width: `${playbackProgress}%` }}
          />
        </div>

        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-52 block">
            {/* ব্যাকগ্রাউন্ড ফেজ জোন শেডিং */}
            {/* ০ - ২০ ms */}
            <rect
              x={getX(0)}
              y={paddingTop}
              width={getX(20) - getX(0)}
              height={chartH}
              fill="#0f172a"
              opacity="0.6"
            />
            {/* ২০ - ৭০ ms (স্টিমুলাস অঞ্চল) */}
            <rect
              x={getX(20)}
              y={paddingTop}
              width={getX(70) - getX(20)}
              height={chartH}
              fill="#064e3b"
              opacity="0.25"
            />
            {/* ৭০ - ১০০ ms (ডিকে অঞ্চল) */}
            <rect
              x={getX(70)}
              y={paddingTop}
              width={getX(100) - getX(70)}
              height={chartH}
              fill="#1e1b4b"
              opacity="0.25"
            />

            {/* গ্রিড লাইনস */}
            {[-75, -70, -65, -60, -55].map((v) => {
              const y = getY(v);
              return (
                <g key={`grid-v-${v}`}>
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={svgWidth - paddingRight}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray={v === -70 ? '4 4' : undefined}
                    strokeWidth={v === -70 ? 1.5 : 1}
                  />
                  <text
                    x={paddingLeft - 8}
                    y={y + 3.5}
                    fill="#64748b"
                    fontSize="10"
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    {v}
                  </text>
                </g>
              );
            })}

            {/* টাইম গ্রিড (প্রতি ২০ ms) */}
            {[0, 20, 40, 60, 70, 80, 100].map((t) => {
              const x = getX(t);
              return (
                <g key={`grid-t-${t}`}>
                  <line
                    x1={x}
                    y1={paddingTop}
                    x2={x}
                    y2={paddingTop + chartH}
                    stroke="#1e293b"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={paddingTop + chartH + 16}
                    fill="#64748b"
                    fontSize="10"
                    textAnchor="middle"
                    fontFamily="monospace"
                  >
                    {t}ms
                  </text>
                </g>
              );
            })}

            {/* ফেজ মার্কিং লেবেল */}
            <text x={getX(10)} y={paddingTop + 14} fill="#94a3b8" fontSize="10" textAnchor="middle">
              বেসলাইন
            </text>
            <text x={getX(45)} y={paddingTop + 14} fill="#34d399" fontSize="10" textAnchor="middle" fontWeight="bold">
              +{pulseCurrent} nA ইনজেকশন
            </text>
            <text x={getX(85)} y={paddingTop + 14} fill="#818cf8" fontSize="10" textAnchor="middle">
              প্যাসিভ রিকভারি
            </text>

            {/* মূল ভোল্টেজ বক্ররেখা */}
            <path
              d={pathD}
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* কারেন্ট সুইপ হেড মার্কার */}
            {visibleRecords.length > 0 && (
              <circle
                cx={getX(visibleRecords[visibleRecords.length - 1].timeMs)}
                cy={getY(visibleRecords[visibleRecords.length - 1].membranePotentialMv)}
                r="4.5"
                fill="#22d3ee"
                stroke="#083344"
                strokeWidth="2"
                className="animate-pulse"
              />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
