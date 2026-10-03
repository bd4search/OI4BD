/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * অ্যাকশন পটেনশিয়াল ও এটিপি মেটাবলিজম ভিউয়ার (Action Potential & ATP Viewer)
 * ১৫০ মিলিসেকেন্ড স্পাইক ডায়নামিক্স, গেটিং ভেরিয়েবলস (m, h, n), সুইপ অ্যানিমেশন ও মোবাইল সেন্ট্রাল লগিং।
 */

import React, { useState, useEffect, useRef } from 'react';
import { BatteryCharging, CheckCircle, RefreshCw, Terminal, Activity, Flame, Sparkles } from 'lucide-react';
import { run150msActionPotentialSimulation, type ActionPotentialReport } from '../biophysics/testRunnerActionPotential';
import { devLogger } from '../utils/devLogger';

export const ActionPotentialViewer: React.FC = () => {
  const [pulseAmp, setPulseAmp] = useState<number>(10.0);
  const [pulseDur, setPulseDur] = useState<number>(2.0);
  const [report, setReport] = useState<ActionPotentialReport>(() =>
    run150msActionPotentialSimulation(10.0, 2.0)
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [playbackProgress, setPlaybackProgress] = useState<number>(100);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  const handleRun = (customAmp?: number, customDur?: number) => {
    const amp = customAmp !== undefined ? customAmp : pulseAmp;
    const dur = customDur !== undefined ? customDur : pulseDur;
    if (customAmp !== undefined) setPulseAmp(customAmp);
    if (customDur !== undefined) setPulseDur(customDur);

    setIsRunning(true);
    setPlaybackProgress(0);
    setActionToast(`স্পাইক ট্রিগার চলছে (${amp} nA, ${dur} ms)...`);

    // গাণিতিক ও সেলুলার সমীকরণ এক্সিকিউশন
    const res = run150msActionPotentialSimulation(amp, dur);
    setReport(res);

    // সেন্ট্রাল মোবাইল লগিং
    devLogger.addLog(
      'cellular',
      'ActionPotential',
      `অ্যাকশন পটেনশিয়াল স্পাইক ট্রিগার: ইনপুট=${amp} nA (${dur} ms) | পিক=${res.peakVoltageMv.toFixed(2)} mV | আন্ডারশুট=${res.undershootMv.toFixed(2)} mV | এটিপি ব্যয়=${res.totalAtpConsumed.toFixed(2)} Units | স্ট্যাটাস=${res.passedSpikeThreshold ? 'সফল অ্যাকশন পটেনশিয়াল' : 'সাব-থ্রেশহোল্ড ফেইল্ড'}`,
      {
        pulseAmp: amp,
        pulseDur: dur,
        peakVoltageMv: res.peakVoltageMv,
        undershootMv: res.undershootMv,
        totalAtpConsumed: res.totalAtpConsumed,
        passedSpikeThreshold: res.passedSpikeThreshold,
      }
    );

    // সুইপ অ্যানিমেশন
    if (timerRef.current) clearInterval(timerRef.current);
    let p = 0;
    timerRef.current = window.setInterval(() => {
      p += 4;
      if (p >= 100) {
        p = 100;
        if (timerRef.current) clearInterval(timerRef.current);
        setIsRunning(false);
        setActionToast(
          res.passedSpikeThreshold
            ? `⚡ স্পাইক সফল! পিক: ${res.peakVoltageMv.toFixed(2)} mV (এটিপি খরচ: -${res.totalAtpConsumed.toFixed(1)} u)`
            : `⚠️ সাব-থ্রেশহোল্ড! ভোল্টেজ -৫৫ mV থ্রেশহোল্ড অতিক্রম করেনি (${res.peakVoltageMv.toFixed(2)} mV)`
        );
        setTimeout(() => setActionToast(null), 3500);
      }
      setPlaybackProgress(p);
    }, 20);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const { records, peakVoltageMv, undershootMv, totalAtpConsumed, passedSpikeThreshold, passedHyperpolarization, passedEnergyDrain } = report;

  // প্লেব্যাক প্রগ্রেস অনুসারে দৃশ্যমান রেকর্ডস
  const visibleRecords = records.filter(
    (pt) => pt.timeMs <= (playbackProgress / 100) * 150
  );

  // চার্ট স্কেলিং
  const svgWidth = 650;
  const svgHeight = 240;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 30;

  const chartW = svgWidth - paddingLeft - paddingRight;
  const chartH = svgHeight - paddingTop - paddingBottom;

  const minV = -85;
  const maxV = 45;

  const getX = (t: number) => paddingLeft + (t / 150) * chartW;
  const getY = (v: number) => {
    const clamped = Math.max(minV, Math.min(maxV, v));
    const ratio = (clamped - minV) / (maxV - minV);
    return paddingTop + (1 - ratio) * chartH;
  };

  const pathVoltage = visibleRecords.reduce((acc, pt, idx) => {
    const x = getX(pt.timeMs).toFixed(1);
    const y = getY(pt.membranePotentialMv).toFixed(1);
    return idx === 0 ? `M ${x} ${y}` : `${acc} L ${x} ${y}`;
  }, '');

  return (
    <div className="bg-slate-900/90 rounded-2xl p-3 sm:p-5 border border-slate-800 text-slate-200 shadow-xl space-y-4 sm:space-y-5 w-full min-w-0 overflow-hidden">
      {/* হেডার */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-rose-950 border border-rose-700/60 flex items-center justify-center text-rose-400 shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              মডিউল ২: অ্যাকশন পটেনশিয়াল স্পাইক ও এটিপি ড্রেন টেস্ট (150ms Simulation)
            </h3>
            <p className="text-xs text-slate-400">
              Hodgkin-Huxley Naᵥ ও Kᵥ আয়ন চ্যানেল দ্বারা স্পাইক সৃষ্টি এবং মাইটোকনড্রিয়াল এটিপি খরচ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* দ্রুত প্রিসেট বাটন */}
          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px] mr-1">প্রিসেট:</span>
            <button
              onClick={() => handleRun(10, 2.0)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 10 && pulseDur === 2.0
                  ? 'bg-rose-600 text-white font-bold'
                  : 'text-slate-400 hover:text-rose-300'
              }`}
            >
              স্ট্যান্ডার্ড
            </button>
            <button
              onClick={() => handleRun(4, 1.5)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 4
                  ? 'bg-rose-600 text-white font-bold'
                  : 'text-slate-400 hover:text-rose-300'
              }`}
            >
              সাব-থ্রেশহোল্ড
            </button>
            <button
              onClick={() => handleRun(18, 3.0)}
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                pulseAmp === 18
                  ? 'bg-rose-600 text-white font-bold'
                  : 'text-slate-400 hover:text-rose-300'
              }`}
            >
              তীব্র স্পাইক
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-400">পালস (nA):</span>
            <input
              type="number"
              step="1"
              min="2"
              max="25"
              value={pulseAmp}
              onChange={(e) => setPulseAmp(Number(e.target.value))}
              className="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-rose-400 font-mono text-xs"
            />
            <span className="text-slate-400">সময় (ms):</span>
            <input
              type="number"
              step="0.5"
              min="1"
              max="5"
              value={pulseDur}
              onChange={(e) => setPulseDur(Number(e.target.value))}
              className="w-14 bg-slate-950 border border-slate-700 rounded px-1.5 py-1 text-rose-400 font-mono text-xs"
            />
          </div>

          <button
            onClick={() => handleRun()}
            disabled={isRunning}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-white text-xs font-semibold shadow transition cursor-pointer ${
              isRunning
                ? 'bg-rose-900 text-rose-200 cursor-not-allowed'
                : 'bg-rose-600 hover:bg-rose-500 active:scale-95'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
            {isRunning ? 'স্পাইকিং চলছে...' : 'স্পাইক ট্রিগার করুন'}
          </button>
        </div>
      </div>

      {/* লাইভ টোস্ট অ্যালার্ট */}
      {actionToast && (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-950/80 border border-rose-700/60 text-rose-200 text-xs font-medium animate-pulse">
          <Sparkles className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* টেস্ট রেজাল্ট মেট্রিক কার্ডস */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            passedSpikeThreshold
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
              : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
          }`}
        >
          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold">১. স্পাইক পিক (Peak V_m)</div>
            <div className="text-sm font-mono font-bold mt-0.5 text-emerald-400">
              {peakVoltageMv.toFixed(2)} mV
            </div>
            <div className="text-[10px] text-slate-400">
              {passedSpikeThreshold ? '✓ থ্রেশহোল্ড অতিক্রম করেছে (> +২০ mV)' : '✗ থ্রেশহোল্ডের নিচে'}
            </div>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            passedHyperpolarization
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
              : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
          }`}
        >
          <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold">২. আন্ডারশুট হাইপারপোলারাইজেশন</div>
            <div className="text-sm font-mono font-bold mt-0.5 text-indigo-400">
              {undershootMv.toFixed(2)} mV
            </div>
            <div className="text-[10px] text-slate-400">K⁺ চ্যানেলের জন্য ডিপ (-৭০ mV নিচে)</div>
          </div>
        </div>

        <div
          className={`p-3 rounded-xl border flex items-start gap-2.5 ${
            passedEnergyDrain
              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
              : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
          }`}
        >
          <BatteryCharging className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <div className="text-xs font-bold">৩. স্পাইকে এটিপি ব্যয়</div>
            <div className="text-sm font-mono font-bold mt-0.5 text-amber-400">
              -{totalAtpConsumed.toFixed(2)} Units
            </div>
            <div className="text-[10px] text-slate-400">Na+/K+ পাম্প শক্তি খরচ</div>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-slate-800 bg-slate-950/60 flex items-start gap-2.5 text-slate-300">
          <Activity className="w-4 h-4 shrink-0 mt-0.5 text-cyan-400" />
          <div>
            <div className="text-xs font-bold">৪. বর্তমান এটিপি পুল</div>
            <div className="text-sm font-mono font-bold mt-0.5 text-cyan-400">
              {Math.round(records[records.length - 1].atpUnits)} / 10,000
            </div>
            <div className="text-[10px] text-slate-400">কোষীয় শক্তি সংরক্ষিত</div>
          </div>
        </div>
      </div>

      {/* অ্যাকশন পটেনশিয়াল গ্রাফ */}
      <div className="bg-slate-950 rounded-xl p-4 border border-slate-800/90 shadow-inner space-y-2">
        <div className="flex flex-wrap justify-between items-center text-xs">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            ১৫০ মিলি-সেকেন্ড অ্যাকশন পটেনশিয়াল স্পাইক ট্রাজেক্টরি V_m(t):
          </span>
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="text-rose-400">
              পিক: {peakVoltageMv.toFixed(1)} mV
            </span>
            <span className="text-slate-400">
              সুইপ: {playbackProgress}%
            </span>
          </div>
        </div>

        {/* সুইপ প্রগ্রেস বার */}
        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
          <div
            className="bg-rose-500 h-full transition-all duration-75"
            style={{ width: `${playbackProgress}%` }}
          />
        </div>

        <div className="w-full overflow-x-auto">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-56 block">
            {/* ফেজ শেডিং */}
            {/* স্টিমুলাস ফেজ (১০ - ১২ ms) */}
            <rect
              x={getX(10)}
              y={paddingTop}
              width={getX(10 + pulseDur) - getX(10)}
              height={chartH}
              fill="#ef4444"
              opacity="0.3"
            />
            {/* রিপোলারাইজেশন ও আন্ডারশুট ফেজ (১২ - ৩৫ ms) */}
            <rect
              x={getX(10 + pulseDur)}
              y={paddingTop}
              width={getX(35) - getX(10 + pulseDur)}
              height={chartH}
              fill="#3b82f6"
              opacity="0.18"
            />

            {/* গ্রিড লাইনস */}
            {[-80, -65, -40, -20, 0, 20, 40].map((v) => {
              const y = getY(v);
              return (
                <g key={`ap-grid-v-${v}`}>
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={svgWidth - paddingRight}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray={v === -65 || v === 0 ? '4 4' : undefined}
                    strokeWidth={v === -65 || v === 0 ? 1.5 : 1}
                  />
                  <text
                    x={paddingLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill={v === -65 ? '#38bdf8' : v === 0 ? '#f43f5e' : '#64748b'}
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {v}
                  </text>
                </g>
              );
            })}

            {/* সময় অক্ষ */}
            {[0, 10, 20, 40, 60, 80, 100, 120, 150].map((t) => {
              const x = getX(t);
              return (
                <g key={`ap-grid-t-${t}`}>
                  <line
                    x1={x}
                    y1={paddingTop}
                    x2={x}
                    y2={svgHeight - paddingBottom}
                    stroke="#1e293b"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={svgHeight - paddingBottom + 16}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {t}ms
                  </text>
                </g>
              );
            })}

            {/* থ্রেশহোল্ড গাইড লাইন (-৫৫ mV) */}
            <line
              x1={paddingLeft}
              y1={getY(-55)}
              x2={svgWidth - paddingRight}
              y2={getY(-55)}
              stroke="#fbbf24"
              strokeDasharray="2 2"
              strokeWidth="1"
            />
            <text
              x={svgWidth - paddingRight - 4}
              y={getY(-55) - 4}
              textAnchor="end"
              fill="#fbbf24"
              fontSize="9"
              fontFamily="monospace"
            >
              থ্রেশহোল্ড (-৫৫ mV)
            </text>

            {/* মূল স্পাইক ভোল্টেজ লাইন */}
            <path
              d={pathVoltage}
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* সুইপ হেড পয়েন্টার */}
            {visibleRecords.length > 0 && (
              <circle
                cx={getX(visibleRecords[visibleRecords.length - 1].timeMs)}
                cy={getY(visibleRecords[visibleRecords.length - 1].membranePotentialMv)}
                r="4.5"
                fill="#f43f5e"
                stroke="#fff"
                strokeWidth="1.5"
                className="animate-pulse"
              />
            )}
          </svg>
        </div>
      </div>

      {/* ক্রোনোলজিক্যাল টার্মিনাল লগ */}
      <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 font-mono text-xs">
        <div className="flex items-center justify-between text-slate-400 mb-2 border-b border-slate-800 pb-1.5">
          <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
            <Terminal className="w-3.5 h-3.5" /> স্পাইক ও এটিপি বিশ্লেষণ কনসোল (Step-by-step Log)
          </span>
          <span className="text-[11px]">১৫০ ms সিমুলেশন</span>
        </div>
        <pre className="text-slate-300 overflow-x-auto whitespace-pre leading-relaxed max-h-56 overflow-y-auto">
          {report.logOutput}
        </pre>
      </div>
    </div>
  );
};
