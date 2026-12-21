/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * ১০০ মিলিসেকেন্ড আইসোলেটেড লাইভ ভ্যালিডেশন স্ক্রিপ্ট (100ms Live Verification Hook)
 * 
 * প্রোটোকল:
 *   ১. ০ - ২০ ms: I_inj = 0.0 nA (রেস্টিং বিভব -৭০ mV অপরিবর্তিত থাকে কি না)
 *   ২. ২০ - ৭০ ms (৫০ ms): I_inj = +0.5 nA (ডিপোলারাইজেশন ও চার্জিং কার্ভ)
 *   ৩. ৭০ - ১০০ ms (৩০ ms): I_inj = 0.0 nA (প্যাসিভ এক্সপোনেনশিয়াল ডিকে ব্যাক টু -৭০ mV)
 */

import { CellMembrane } from './CellMembrane';
import { simulationIntervals } from './SimulationProtocol';

export interface TraceRecord {
  timeMs: number;
  injectedCurrentNa: number;
  leakCurrentNa: number;
  membranePotentialMv: number;
  phase: 'Baseline Resting' | 'Depolarization Pulse' | 'Passive Decay';
}

export interface SimulationReport {
  records: TraceRecord[];
  baselineRestingMv: number;
  maxDepolarizedMv: number;
  finalDecayMv: number;
  baselineDriftMv: number;
  totalTimeMs: number;
  passedRestingStability: boolean;
  passedDepolarization: boolean;
  passedPassiveDecay: boolean;
  expectedPulseEndMv: number;
  expectedDecayEndMv: number;
  passiveParameters: { capacitanceNf: number; leakConductanceUs: number; restingPotentialMv: number };
  logOutput: string;
}

export function run100msMembraneSimulation(
  dt: number = 0.1,
  pulseCurrentNa: number = 0.5
): SimulationReport {
  if (!Number.isFinite(pulseCurrentNa)) throw new Error('Pulse current must be finite');
  const passiveParameters = { capacitanceNf: 1, leakConductanceUs: 0.05, restingPotentialMv: -70 };
  const membrane = new CellMembrane({ activeChannelsEnabled: false, passiveParameters });
  const records: TraceRecord[] = [];
  const logLines: string[] = [];

  logLines.push('======================================================================');
  logLines.push('      ORGANIC INTELLIGENCE (OI) - MODULE 1: 100ms VERIFICATION TRACE  ');
  logLines.push('======================================================================');
  logLines.push(`প্যারামিটার: C_m = 1.0 nF, g_L = 0.05 μS (R_m = 20 MΩ), E_L = -70.0 mV, τ = 20.0 ms`);
  logLines.push(`টাইম স্টেপ dt = ${dt} ms | পালস অ্যামপ্লিটিউড = +${pulseCurrentNa} nA (20ms to 70ms)`);
  logLines.push('----------------------------------------------------------------------');
  logLines.push(' সময় (ms)  |  I_inj (nA)  |  I_leak (nA)  |   V_m (mV)   |  শারীরবৃত্তীয় দশা');
  logLines.push('----------------------------------------------------------------------');

  let currentTime = 0;
  const totalDuration = 100.0;

  // ০ মিলি-সেকেন্ডের আদি অবস্থা
  const state0 = membrane.getState();
  records.push({
    timeMs: 0,
    injectedCurrentNa: 0,
    leakCurrentNa: state0.leakCurrent,
    membranePotentialMv: state0.membranePotential,
    phase: 'Baseline Resting',
  });

  for (const interval of simulationIntervals(totalDuration, dt, [20, 70])) {
    currentTime = interval.end;

    let phase: 'Baseline Resting' | 'Depolarization Pulse' | 'Passive Decay';
    let currentInjection = 0.0;

    // ফেজ ১: ০ - ২০ ms (বেসলাইন রেস্টিং)
    if (currentTime <= 20.0) {
      phase = 'Baseline Resting';
      currentInjection = 0.0;
    }
    // ফেজ ২: ২০ - ৭০ ms (৫০ ms দীর্ঘ ডিপোলারাইজিং স্টিমুলাস)
    else if (currentTime <= 70.0) {
      phase = 'Depolarization Pulse';
      currentInjection = pulseCurrentNa;
    }
    // ফেজ ৩: ৭০ - ১০০ ms (৩০ ms প্যাসিভ রিকভারি/ডিকে)
    else {
      phase = 'Passive Decay';
      currentInjection = 0.0;
    }

    membrane.injectCurrent(currentInjection);
    const result = membrane.step(interval.dt);

    records.push({
      timeMs: currentTime,
      injectedCurrentNa: currentInjection,
      leakCurrentNa: result.leakCurrent,
      membranePotentialMv: result.membranePotential,
      phase,
    });

    // প্রতি ৫ মিলি-সেকেন্ডে একটি করে লগ প্রদর্শন (পরিচ্ছন্ন আউটপুটের জন্য)
    if (Math.abs(currentTime % 5.0) < 1e-4 || Math.abs(currentTime - 20.0) < 1e-4 || Math.abs(currentTime - 70.0) < 1e-4) {
      const tStr = currentTime.toFixed(1).padStart(8, ' ');
      const injStr = currentInjection.toFixed(2).padStart(11, ' ');
      const leakStr = result.leakCurrent.toFixed(3).padStart(12, ' ');
      const vStr = result.membranePotential.toFixed(2).padStart(11, ' ');
      logLines.push(`${tStr}  | ${injStr}  | ${leakStr}  |  ${vStr}   |  ${phase}`);
    }
  }

  // বিশ্লেষণ ও ভ্যালিডেশন
  const vAt20ms = records.find((r) => r.timeMs === 20)!.membranePotentialMv;
  const vAt70ms = records.find((r) => r.timeMs === 70)!.membranePotentialMv;
  const vAt100ms = records[records.length - 1].membranePotentialMv;

  const baselineDrift = Math.abs(vAt20ms - (-70.0));
  const passedRestingStability = baselineDrift < 0.001; // শূন্য ড্রিফট
  const expectedPulseEndMv = -70 + pulseCurrentNa / passiveParameters.leakConductanceUs * (1 - Math.exp(-50 / 20));
  const expectedDecayEndMv = -70 + (expectedPulseEndMv + 70) * Math.exp(-30 / 20);
  // Analytic RC agreement, not a threshold tuned to one positive pulse preset.
  const passedDepolarization = Math.abs(vAt70ms - expectedPulseEndMv) < 0.001;
  const passedPassiveDecay = Math.abs(vAt100ms - expectedDecayEndMv) < 0.001;

  logLines.push('----------------------------------------------------------------------');
  logLines.push('                             বিশ্লেষণ ও ফলাফল                         ');
  logLines.push('----------------------------------------------------------------------');
  logLines.push(`১. ২০ ms রেস্টিং স্থায়িত্ব: V_m = ${vAt20ms.toFixed(4)} mV (ড্রিফট: ${baselineDrift.toFixed(6)} mV) -> [${passedRestingStability ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`২. ৭০ ms সর্বোচ্চ ডিপোলারাইজেশন: V_m = ${vAt70ms.toFixed(2)} mV (বৃদ্ধি: +${(vAt70ms - (-70.0)).toFixed(2)} mV) -> [${passedDepolarization ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`৩. ১০০ ms প্যাসিভ ডিকে রিকভারি: V_m = ${vAt100ms.toFixed(2)} mV (অবশিষ্ট পার্থক্য: ${(vAt100ms - (-70.0)).toFixed(2)} mV) -> [${passedPassiveDecay ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push('======================================================================');

  const logOutput = logLines.join('\n');

  return {
    records,
    baselineRestingMv: vAt20ms,
    maxDepolarizedMv: vAt70ms,
    finalDecayMv: vAt100ms,
    baselineDriftMv: baselineDrift,
    totalTimeMs: totalDuration,
    passedRestingStability,
    passedDepolarization,
    passedPassiveDecay,
    expectedPulseEndMv,
    expectedDecayEndMv,
    passiveParameters,
    logOutput,
  };
}
