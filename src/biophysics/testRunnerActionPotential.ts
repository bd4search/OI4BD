/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 2: ১৫০ মিলিসেকেন্ড অ্যাকশন পটেনশিয়াল ও এটিপি এনার্জি ভ্যালিডেশন স্ক্রিপ্ট
 * 
 * প্রোটোকল:
 *   ১. ০ - ১০ ms: বেসলাইন রেস্টিং (V_m ≈ -৬৫ mV, ATP = ১০,০০০)
 *   ২. ১০ - ১২ ms: সংক্ষিপ্ত তীব্র পালস (১০ nA কারেন্ট ২ ms মেয়াদে) -> অ্যাকশন পটেনশিয়াল ট্রিগার
 *   ৩. ১২ - ১৫ ms: সোডিয়াম ইনফ্লাক্স দ্বারা তীব্র ডিপোলারাইজেশন স্পাইক (> +২০ mV)
 *   ৪. ১৫ - ২৫ ms: পটাশিয়াম আউটফ্লাক্স দ্বারা রিপোলারাইজেশন ও আফটার-হাইপারপোলারাইজেশন (Undershoot)
 *   ৫. ২৫ - ১৫০ ms: রিফ্র্যাক্টরি রিকভারি ও Na+/K+ ATPase পাম্পিং দ্বারা এটিপি ব্যয় ও পুনর্বহাল।
 */

import { CellMembrane } from './CellMembrane';
import { finiteStimulus, simulationIntervals } from './SimulationProtocol';

export interface ActionPotentialRecord {
  timeMs: number;
  injectedCurrentNa: number;
  membranePotentialMv: number;
  sodiumCurrentNa: number;
  potassiumCurrentNa: number;
  gateM: number;
  gateH: number;
  gateN: number;
  atpUnits: number;
  atpConsumed: number;
  phase: string;
}

export interface ActionPotentialReport {
  records: ActionPotentialRecord[];
  baselineMv: number;
  peakVoltageMv: number;
  undershootMv: number;
  atpBeforeSpike: number;
  atpDuringSpike: number;
  atpAfterSpike: number;
  totalAtpConsumed: number;
  totalCellularAtpConsumed: number;
  passedSpikeThreshold: boolean;
  passedRepolarization: boolean;
  passedHyperpolarization: boolean;
  passedEnergyDrain: boolean;
  logOutput: string;
}

export function run150msActionPotentialSimulation(
  pulseAmplitudeNa: number = 10.0,
  pulseDurationMs: number = 2.0,
  dt: number = 0.05
): ActionPotentialReport {
  finiteStimulus(pulseAmplitudeNa, pulseDurationMs, 140);
  const membrane = new CellMembrane();
  const records: ActionPotentialRecord[] = [];
  const logLines: string[] = [];

  logLines.push('========================================================================================');
  logLines.push('   ORGANIC INTELLIGENCE (OI) - MODULE 2: ACTION POTENTIAL & ATP METABOLIC TRACE (150ms) ');
  logLines.push('========================================================================================');
  logLines.push(`স্টিমুলাস: ${pulseAmplitudeNa} nA পালস (${pulseDurationMs} ms) ১০.০ ms সময়ে প্রয়োগকৃত`);
  logLines.push('HH চ্যানেল: g_Na = 120 μS, E_Na = +50 mV | g_K = 36 μS, E_K = -77 mV | C_m = 1.0 nF');
  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push(' সময়(ms)| I_inj(nA)| V_m(mV) | I_Na(nA) | I_K(nA) |  m  |  h  |  n  |   ATP   | শারীরিক দশা');
  logLines.push('----------------------------------------------------------------------------------------');

  const totalDuration = 150.0;

  let atpBefore = 10000;
  const cellularAtpBefore = membrane.getCellularSubstrateState().atpUnits;
  let atpDuring = 10000;
  let peakVoltage = -100;
  let undershootVoltage = 100;

  for (const interval of simulationIntervals(totalDuration, dt, [10, 10 + pulseDurationMs, 15])) {
    const currentTime = interval.end;
    if (interval.start === 10) atpBefore = membrane.getCellularSubstrateState().atpUnits;

    // স্টিমুলাস প্রয়োগ
    let currentInjection = 0.0;
    let phase = 'বিশ্রাম (Resting)';

    if (interval.start >= 10.0 && interval.start < 10.0 + pulseDurationMs) {
      currentInjection = pulseAmplitudeNa;
      phase = 'স্টিমুলাস প্রয়োগ (Pulse)';
    } else if (currentTime > 10.0 + pulseDurationMs && currentTime < 14.5) {
      phase = 'তীব্র ডিপোলারাইজেশন (Na+ Rush)';
    } else if (currentTime >= 14.5 && currentTime < 20.0) {
      phase = 'রিপোলারাইজেশন (K+ Activation)';
    } else if (currentTime >= 20.0 && currentTime < 35.0) {
      phase = 'আফটার-হাইপারপোলারাইজেশন (Undershoot)';
    } else if (currentTime >= 35.0) {
      phase = 'মেটাবলিক রিকভারি (Pump Active)';
    }

    membrane.injectCurrent(currentInjection);
    membrane.step(interval.dt);

    const state = membrane.getState();
    const energy = membrane.getCellularSubstrateState();

    if (state.membranePotentialMv > peakVoltage) {
      peakVoltage = state.membranePotentialMv;
    }
    if (currentTime > 15.0 && state.membranePotentialMv < undershootVoltage) {
      undershootVoltage = state.membranePotentialMv;
    }

    if (currentTime === 15.0) {
      atpDuring = energy.atpUnits;
    }

    records.push({
      timeMs: currentTime,
      injectedCurrentNa: currentInjection,
      membranePotentialMv: state.membranePotentialMv,
      sodiumCurrentNa: state.sodiumCurrent,
      potassiumCurrentNa: state.potassiumCurrent,
      gateM: state.gates.m,
      gateH: state.gates.h,
      gateN: state.gates.n,
      atpUnits: energy.atpUnits,
      atpConsumed: energy.totalAtpConsumed,
      phase,
    });

    // নির্বাচিত মূল মুহূর্তগুলোর লগিং
    const shouldLog =
      currentTime === 2.0 ||
      currentTime === 8.0 ||
      currentTime === 10.0 ||
      currentTime === 11.0 ||
      currentTime === 12.0 ||
      currentTime === 13.0 ||
      currentTime === 13.5 ||
      currentTime === 14.0 ||
      currentTime === 15.0 ||
      currentTime === 17.0 ||
      currentTime === 22.0 ||
      currentTime === 30.0 ||
      currentTime === 50.0 ||
      currentTime === 100.0 ||
      currentTime === 150.0;

    if (shouldLog) {
      const t = currentTime.toFixed(1).padStart(7, ' ');
      const inj = currentInjection.toFixed(1).padStart(8, ' ');
      const v = state.membranePotentialMv.toFixed(1).padStart(7, ' ');
      const ina = state.sodiumCurrent.toFixed(1).padStart(8, ' ');
      const ik = state.potassiumCurrent.toFixed(1).padStart(7, ' ');
      const m = state.gates.m.toFixed(2).padStart(4, ' ');
      const h = state.gates.h.toFixed(2).padStart(4, ' ');
      const n = state.gates.n.toFixed(2).padStart(4, ' ');
      const atp = Math.round(energy.atpUnits).toString().padStart(7, ' ');
      logLines.push(`${t} | ${inj} | ${v} | ${ina} | ${ik} | ${m} | ${h} | ${n} | ${atp} | ${phase}`);
    }
  }

  const finalEnergy = membrane.getCellularSubstrateState();
  const atpAfter = finalEnergy.atpUnits;
  const totalConsumed = finalEnergy.totalAtpConsumed;
  const cellularAtpAfter = membrane.getCellularSubstrateState().atpUnits;
  const totalCellularAtpConsumed = totalConsumed;

  // পরীক্ষণ ক্রাইটেরিয়া মূল্যায়ন
  const passedSpikeThreshold = peakVoltage >= 20.0;
  const passedRepolarization = undershootVoltage < -65.0;
  const passedHyperpolarization = undershootVoltage <= -70.0;
  const passedEnergyDrain = Number.isFinite(totalConsumed) && totalConsumed > 0 &&
    Math.abs(cellularAtpBefore + finalEnergy.totalAtpRegenerated - totalConsumed - cellularAtpAfter) < 1e-6;

  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push('                           বায়োফিজিক্যাল বিশ্লেষণ ও মূল্যায়ন                           ');
  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push(`১. অ্যাকশন পটেনশিয়াল পিক: V_max = ${peakVoltage.toFixed(2)} mV (প্রত্যাশিত > +২০ mV) -> [${passedSpikeThreshold ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`২. সোডিয়াম গেট এক্টিভেশন: m গেট সর্বোচ্চ ${Math.max(...records.map((r) => r.gateM)).toFixed(3)} এ উন্নীত হয় এবং h ইনএক্টিভ হয়।`);
  logLines.push(`৩. রিপোলারাইজেশন ও আন্ডারশুট: সর্বনিম্ন V_min = ${undershootVoltage.toFixed(2)} mV (K+ চালিত হাইপারপোলারাইজেশন) -> [${passedHyperpolarization ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`৪. সেলুলার এটিপি ডায়নামিক্স: স্পাইকের পূর্বে ${atpBefore.toFixed(1)} -> স্পাইক চলাকালীন ${atpDuring.toFixed(1)} -> মোট খরচ: ${totalConsumed.toFixed(2)} Units -> [${passedEnergyDrain ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push('========================================================================================');

  return {
    records,
    baselineMv: records[0].membranePotentialMv,
    peakVoltageMv: peakVoltage,
    undershootMv: undershootVoltage,
    atpBeforeSpike: atpBefore,
    atpDuringSpike: atpDuring,
    atpAfterSpike: atpAfter,
    totalAtpConsumed: totalConsumed,
    totalCellularAtpConsumed,
    passedSpikeThreshold,
    passedRepolarization,
    passedHyperpolarization,
    passedEnergyDrain,
    logOutput: logLines.join('\n'),
  };
}
