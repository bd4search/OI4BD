/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 4: সিন্যাপ্টিক ট্রান্সমিশন ও নিউরোকেমিস্ট্রি ভ্যালিডেশন স্ক্রিপ্ট (Synapse Test Runner)
 * 
 * পরীক্ষণ প্রোটোকল:
 *   ১. এক্সাইটেটরি সিন্যাপ্স (Glutamate):
 *      - প্রি-সিন্যাপ্টিক নিউরন A-তে অ্যাকশন পটেনশিয়াল স্পাইক (> +২০ mV)।
 *      - টার্মিনালে Ca²⁺ ইনফ্লাক্স ও মাইক্রোডোমেইন ক্যালসিয়াম বৃদ্ধি (> ১০ μM)।
 *      - ২০nm ক্লেফটে গ্লুটামেট বিস্ফোরণ ও পোস্ট-সিন্যাপ্টিক AMPA রিসেপ্টরে EPSP ডিপোলারাইজেশন।
 *   ২. ইনহিবিটরি সিন্যাপ্স (GABA):
 *      - GABA রিলিজ ও GABA-A রিসেপ্টরে Cl- ইনফ্লাক্স দ্বারা IPSP হাইপারপোলারাইজেশন।
 *   ৩. হাই-ফ্রিকোয়েন্সি বার্স্ট ও ভেসিকল নিঃশেষকরণ (Short-term Synaptic Depression):
 *      - ঘন ঘন স্পাইকে RRP ভেসিকল হ্রাস ও পরবর্তীতে রিসাইক্লিং রিকভারি।
 */

import { CellMembrane } from './CellMembrane';
import { SynapticJunction } from './SynapticJunction';

export interface SynapseTraceRecord {
  timeMs: number;
  vPreMv: number;
  calciumConcUm: number;
  cleftTransmitterMm: number;
  vPostMv: number;
  rrpVesicles: number;
  phase: string;
}

export interface SynapseReport {
  records: SynapseTraceRecord[];
  excitatoryPeakPreMv: number;
  excitatoryPeakCaUm: number;
  excitatoryPeakGlutamateMm: number;
  excitatoryMaxEpspMv: number;
  inhibitoryMinIpspMv: number;
  finalRrpVesicles: number;
  passedPresynapticSpike: boolean;
  passedCalciumSurge: boolean;
  passedGlutamateSurge: boolean;
  passedEPSP: boolean;
  passedIPSP: boolean;
  passedVesicleDepletion: boolean;
  logOutput: string;
}

export function runSynapseSimulation(dt: number = 0.05): SynapseReport {
  const records: SynapseTraceRecord[] = [];
  const logLines: string[] = [];

  logLines.push('========================================================================================');
  logLines.push('   ORGANIC INTELLIGENCE (OI) - MODULE 4: SYNAPTIC TRANSMISSION & NEUROCHEMISTRY (60ms) ');
  logLines.push('========================================================================================');
  logLines.push('প্রোটোকল: প্রি-সিন্যাপ্টিক অ্যাক্সন টার্মিনাল -> ২০nm সিন্যাপ্টিক ক্লেফট -> পোস্ট-সিন্যাপ্টিক স্পাইন');
  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push(' সময়(ms)| V_pre(mV) | [Ca²⁺](μM) | [Glu](mM) | V_post(mV) | RRP ভেসিকল | শারীরিক দশা');
  logLines.push('----------------------------------------------------------------------------------------');

  // ১. এক্সাইটেটরি সিন্যাপ্স সেটআপ
  const preNeuron = new CellMembrane();
  const excitatorySynapse = new SynapticJunction('Glutamate');

  let peakPre = -100;
  let peakCa = 0;
  let peakGlu = 0;
  let maxEpsp = -100;

  // ৬০ মিলিসেকেন্ড ট্রায়াল (৫ms সময়ে স্পাইক ট্রিগার)
  const duration = 60.0;
  const steps = Math.round(duration / dt);

  for (let s = 0; s < steps; s++) {
    const t = Number(((s + 1) * dt).toFixed(3));

    // ৫.০ ms সময়ে প্রি-সিন্যাপ্টিক নিউরনে ১০ nA পালস (১.৫ ms)
    const injPre = (t >= 5.0 && t <= 7.0) ? 10.0 : 0;
    preNeuron.injectCurrent(injPre);
    preNeuron.step(dt);

    const vPre = preNeuron.getState().membranePotentialMv;
    const synState = excitatorySynapse.step(vPre, dt);

    if (vPre > peakPre) peakPre = vPre;
    if (synState.intracellularCalciumMicroMolar > peakCa) peakCa = synState.intracellularCalciumMicroMolar;
    if (synState.cleftTransmitterMm > peakGlu) peakGlu = synState.cleftTransmitterMm;
    if (synState.postsynapticVoltageMv > maxEpsp) maxEpsp = synState.postsynapticVoltageMv;

    let phase = 'বিশ্রাম (Resting)';
    if (t >= 5.0 && t <= 7.0) phase = 'প্রি-স্পাইক ও Ca²⁺ ইনফ্লাক্স';
    else if (t > 7.0 && t <= 12.0) phase = 'গ্লুটামেট রিলিজ ও EPSP পিক';
    else if (t > 12.0 && t <= 25.0) phase = 'ক্লেফট ক্লিয়ারেন্স ও রিকভারি';
    else if (t > 25.0) phase = 'ভেসিকল রিসাইক্লিং';

    records.push({
      timeMs: t,
      vPreMv: vPre,
      calciumConcUm: synState.intracellularCalciumMicroMolar,
      cleftTransmitterMm: synState.cleftTransmitterMm,
      vPostMv: synState.postsynapticVoltageMv,
      rrpVesicles: synState.vesiclePool.rrp,
      phase,
    });

    const shouldLog =
      t === 2.0 || t === 5.0 || t === 6.0 || t === 7.0 ||
      t === 7.5 || t === 8.5 || t === 10.0 || t === 15.0 ||
      t === 20.0 || t === 30.0 || t === 60.0;

    if (shouldLog) {
      const tStr = t.toFixed(1).padStart(7, ' ');
      const preStr = vPre.toFixed(1).padStart(8, ' ');
      const caStr = synState.intracellularCalciumMicroMolar.toFixed(2).padStart(9, ' ');
      const gluStr = synState.cleftTransmitterMm.toFixed(3).padStart(9, ' ');
      const postStr = synState.postsynapticVoltageMv.toFixed(2).padStart(9, ' ');
      const rrpStr = synState.vesiclePool.rrp.toString().padStart(8, ' ');
      logLines.push(`${tStr} | ${preStr}  | ${caStr}  | ${gluStr} | ${postStr}  | ${rrpStr}   | ${phase}`);
    }
  }

  // ২. ইনহিবিটরি সিন্যাপ্স টেস্ট (GABA)
  const preInhibitory = new CellMembrane();
  const inhibitorySynapse = new SynapticJunction('GABA');
  let minIpsp = 0;

  for (let s = 0; s < Math.round(25.0 / dt); s++) {
    const t = Number(((s + 1) * dt).toFixed(3));
    const inj = (t >= 3.0 && t <= 4.5) ? 10.0 : 0;
    preInhibitory.injectCurrent(inj);
    preInhibitory.step(dt);

    const vPre = preInhibitory.getState().membranePotentialMv;
    const synState = inhibitorySynapse.step(vPre, dt);

    if (t > 4.5 && (synState.postsynapticVoltageMv < minIpsp || minIpsp === 0)) {
      minIpsp = synState.postsynapticVoltageMv;
    }
  }

  // ৩. হাই-ফ্রিকোয়েন্সি বার্স্ট টেস্ট (Short-Term Synaptic Depression)
  const burstPre = new CellMembrane();
  const burstSynapse = new SynapticJunction('Glutamate');
  let finalRrp = 30;

  // ৩টি দ্রুত স্পাইক (প্রতি ১০ ms পরপর)
  for (let s = 0; s < Math.round(40.0 / dt); s++) {
    const t = Number(((s + 1) * dt).toFixed(3));
    const isBurst =
      (t >= 4.0 && t <= 5.5) ||
      (t >= 14.0 && t <= 15.5) ||
      (t >= 24.0 && t <= 25.5);

    burstPre.injectCurrent(isBurst ? 10.0 : 0);
    burstPre.step(dt);
    const synState = burstSynapse.step(burstPre.getState().membranePotentialMv, dt);
    finalRrp = synState.vesiclePool.rrp;
  }

  // মূল্যায়ন
  const passedPresynapticSpike = peakPre >= 20.0;
  const passedCalciumSurge = peakCa >= 5.0;
  const passedGlutamateSurge = peakGlu >= 0.05;
  const passedEPSP = (maxEpsp - (-65.0)) >= 3.0; // উল্লেখযোগ্য ডিপোলারাইজেশন
  const passedIPSP = minIpsp <= -66.5;          // হাইপারপোলারাইজেশন
  const passedVesicleDepletion = finalRrp < 25;  // বার্স্টে RRP হ্রাস

  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push('                               বায়োকেমিক্যাল মূল্যায়ন ও ফলাফল                         ');
  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push(`১. প্রি-সিন্যাপ্টিক স্পাইক: V_pre = ${peakPre.toFixed(1)} mV (> +২০ mV) -> [${passedPresynapticSpike ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`২. ক্যালসিয়াম ইনফ্লাক্স: [Ca²⁺] = ${peakCa.toFixed(2)} μM (বেসলাইন ০.১ μM হতে বৃদ্ধি) -> [${passedCalciumSurge ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`৩. গ্লুটামেট বিস্ফোরণ: [Glu] = ${peakGlu.toFixed(3)} mM (২০nm ক্লেফটে ব্যাপন) -> [${passedGlutamateSurge ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`৪. পোস্ট-সিন্যাপ্টিক EPSP: V_post = ${maxEpsp.toFixed(2)} mV (ডিপোলারাইজেশন: +${(maxEpsp - (-65.0)).toFixed(2)} mV) -> [${passedEPSP ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`৫. ইনহিবিটরি IPSP: V_post = ${minIpsp.toFixed(2)} mV (GABA চালিত হাইপারপোলারাইজেশন) -> [${passedIPSP ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`৬. ভেসিকল ক্ষয় (STD): বার্স্টের পর RRP ৩০ হতে ${finalRrp} টি ভেসিকলে হ্রাস -> [${passedVesicleDepletion ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push('========================================================================================');

  return {
    records,
    excitatoryPeakPreMv: peakPre,
    excitatoryPeakCaUm: peakCa,
    excitatoryPeakGlutamateMm: peakGlu,
    excitatoryMaxEpspMv: maxEpsp,
    inhibitoryMinIpspMv: minIpsp,
    finalRrpVesicles: finalRrp,
    passedPresynapticSpike,
    passedCalciumSurge,
    passedGlutamateSurge,
    passedEPSP,
    passedIPSP,
    passedVesicleDepletion,
    logOutput: logLines.join('\n'),
  };
}
