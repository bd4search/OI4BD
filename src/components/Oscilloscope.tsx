/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * রিয়েল-টাইম মেমব্রেন অসিলোস্কোপ (Live Membrane Oscilloscope)
 * ক্যানভাস-ভিত্তিক উচ্চ পারফরম্যান্স ভোল্টেজ ও কারেন্ট ট্রেসার।
 */

import React, { useEffect, useRef } from 'react';

export interface DataPoint {
  timeMs: number;
  voltageMv: number;
  injectedCurrentPa: number;
}

interface OscilloscopeProps {
  data: DataPoint[];
  vRest: number;
  timeWindowMs?: number;
  isPaused: boolean;
}

export const Oscilloscope: React.FC<OscilloscopeProps> = ({
  data,
  vRest,
  timeWindowMs = 200,
  isPaused,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // হাই ডিপিআই (Retina display) হ্যান্ডলিং
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // ব্যাকগ্রাউন্ড (Dark scientific grid)
    ctx.fillStyle = '#060d17';
    ctx.fillRect(0, 0, width, height);

    // গ্রিড প্যারামিটার
    const vMin = -100; // mV
    const vMax = 20;   // mV
    const vRange = vMax - vMin;

    const yForV = (v: number) => {
      // 0 to height (ইনভার্টেড)
      const ratio = (v - vMin) / vRange;
      return height - (ratio * (height - 30)) - 20;
    };

    // গ্রিড লাইন আঁকা
    ctx.strokeStyle = '#132337';
    ctx.lineWidth = 1;
    ctx.font = '10px monospace';
    ctx.fillStyle = '#476785';

    // ভোল্টেজ গ্রিড (-100, -80, -70, -60, -40, -20, 0, +20 mV)
    const vMarks = [-100, -80, -70, -60, -40, -20, 0, 20];
    vMarks.forEach((v) => {
      const y = yForV(v);
      ctx.beginPath();
      ctx.moveTo(35, y);
      ctx.lineTo(width, y);
      ctx.stroke();
      ctx.fillText(`${v} mV`, 4, y + 3);
    });

    // রেস্টিং পটেনশিয়াল (V_rest) গাইড লাইন (ড্যাশড লাইন)
    const yRest = yForV(vRest);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(35, yRest);
    ctx.lineTo(width, yRest);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
    ctx.fillText(`V_rest (${vRest.toFixed(1)})`, width - 90, yRest - 4);

    if (data.length < 2) return;

    // টাইম উইন্ডো হিসাব
    const latestTime = data[data.length - 1].timeMs;
    const startTime = Math.max(0, latestTime - timeWindowMs);

    const xForTime = (t: number) => {
      const ratio = (t - startTime) / timeWindowMs;
      return 35 + ratio * (width - 40);
    };

    // ১. ভোল্টেজ ট্রেস (Glow effect & Line)
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#00f2fe';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();

    let started = false;
    for (let i = 0; i < data.length; i++) {
      const pt = data[i];
      if (pt.timeMs < startTime) continue;
      const x = xForTime(pt.timeMs);
      const y = yForV(pt.voltageMv);

      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0; // রিসেট

    // শেষ বিন্দুর কারেন্ট পয়েন্টার
    const lastPt = data[data.length - 1];
    const lastX = xForTime(lastPt.timeMs);
    const lastY = yForV(lastPt.voltageMv);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(lastX, lastY, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // ২. কারেন্ট ইনজেকশন মনিটর স্ট্রিপ (নিচে ছোট গ্রাফ)
    const injYBase = height - 10;
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let injStarted = false;
    for (let i = 0; i < data.length; i++) {
      const pt = data[i];
      if (pt.timeMs < startTime) continue;
      const x = xForTime(pt.timeMs);
      // স্কেলিং: 50 pA = 10 px
      const injY = injYBase - (pt.injectedCurrentPa * 0.15);
      if (!injStarted) {
        ctx.moveTo(x, injY);
        injStarted = true;
      } else {
        ctx.lineTo(x, injY);
      }
    }
    ctx.stroke();

    // অসিলোস্কোপ কর্নার ওয়াটারমার্ক
    ctx.font = '10px monospace';
    ctx.fillStyle = '#64748b';
    ctx.fillText(`উইন্ডো: ${timeWindowMs} ms | ইনজেকশন (পার্পল) | Vm (সায়ান)`, 40, 16);
  }, [data, vRest, timeWindowMs, isPaused]);

  return (
    <div className="relative w-full h-64 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner">
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />
      {isPaused && (
        <div className="absolute top-3 right-3 px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 text-xs font-mono border border-amber-500/40">
          স্থগিত (PAUSED)
        </div>
      )}
    </div>
  );
};
