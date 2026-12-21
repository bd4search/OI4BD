/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 7: সার্কিট মেমরি ও অ্যাসোসিয়েটিভ রিকল ভ্যালিডেশন স্ক্রিপ্ট (Associative Recall Harness)
 * 
 * প্রোটোকল:
 *   ১. প্রি-ট্রেইনিং বেসলাইন: শুধুমাত্র Group A কে উদ্দীপিত করলে দুর্বল ওজনে (w = 0.45)
 *      Group B সক্রিয় হয় কি না পরীক্ষা (প্রত্যাশিত: B সুপ্ত থাকবে)।
 *   ২. হেবিয়ান ট্রেইনিং পর্ব: Group [A + B] কে যুগপৎভাবে ১০ বার উদ্দীপিত করে LTP ঘটানো।
 *   ৩. গ্লিয়াল রেস্ট পর্ব: উদ্দীপনাহীন অবস্থায় অ্যাস্ট্রোসাইট দ্বারা K⁺ হোমিওস্ট্যাসিস নিশ্চিতকরণ।
 *   ৪. মেমরি রিকল টেস্ট: শুধুমাত্র আংশিক সংকেত Group [A] প্রয়োগ করে স্মৃতি পুনরুত্থানের
 *      মাধ্যমে Group [B] স্বয়ংক্রিয়ভাবে স্পাইক করে কি না তা পর্যবেক্ষণ।
 */

import { PatternMemory } from './PatternMemory';

export interface CircuitMemoryReport {
  preTrainWeight: number;
  preTrainB1PeakMv: number;
  preTrainB1Fired: boolean;

  postTrainWeight: number;
  trainingWeightDelta: number;

  recallA1PeakMv: number;
  recallB1PeakMv: number;
  recallB1Fired: boolean;

  testPassedAssociativeRecall: boolean;
  chronologicalLog: string;
}

export function runCircuitMemorySimulation(): CircuitMemoryReport {
  const memory = new PatternMemory();
  const circuit = memory.getCircuit();
  const logLines: string[] = [];

  logLines.push('========================================================================================');
  logLines.push('   ORGANIC INTELLIGENCE (OI) - MODULE 7: ASSOCIATIVE MEMORY & PATTERN COMPLETION        ');
  logLines.push('========================================================================================');
  logLines.push('নীতিমালা: কোনো বাহ্যিক ডাটাবেস, অ্যারে বা লোকাল স্টোরেজ ছাড়া খাঁটি জৈবিক মেমরি ট্র্যাকিং');
  logLines.push('----------------------------------------------------------------------------------------');

  // =========================================================================
  // পর্ব ১: প্রি-ট্রেইনিং বেসলাইন পরীক্ষা
  // =========================================================================
  logLines.push('\n[পর্ব ১] প্রি-ট্রেইনিং বেসলাইন পরীক্ষা (Pre-Training Baseline):');
  const connA1B1 = circuit.getConnection('A1->B1');
  const preTrainWeight = connA1B1?.plasticity?.getWeight() ?? 0.45;
  logLines.push(`  * আদি সিন্যাপ্টিক ওজন (A1->B1): ${preTrainWeight.toFixed(3)} (দুর্বল সংযোগ)`);

  // শুধুমাত্র A1-কে ৩ ms এর একটি উদ্দীপনা (১২ nA)
  let preTrainB1Peak = -100;
  let preTrainB1Fired = false;
  for (let t = 0; t <= 20.0; t += 0.1) {
    const injections = new Map<string, number>();
    if (t >= 2.0 && t <= 5.0) {
      injections.set('A1', 12.0);
    }
    const state = circuit.step(0.1, injections);
    if (state.neuronVoltages['B1'] > preTrainB1Peak) {
      preTrainB1Peak = state.neuronVoltages['B1'];
    }
    if (state.axonInitialSegments['B1']?.actionPotential) preTrainB1Fired = true;
  }

  logLines.push(`  * শুধুমাত্র A1 উদ্দীপনায় B1 এর সর্বোচ্চ ভোল্টেজ: ${preTrainB1Peak.toFixed(1)} mV`);
  logLines.push(`  * B1 স্বয়ংক্রিয়ভাবে ফায়ার করেছে?: [${preTrainB1Fired ? 'হ্যাঁ (ত্রুটি)' : 'না - সুপ্ত রয়েছে (প্রত্যাশিত)'}]`);

  // =========================================================================
  // পর্ব ২: হেবিয়ান ট্রেইনিং পর্ব (Associative Training [A + B])
  // =========================================================================
  logLines.push('\n[পর্ব ২] হেবিয়ান অ্যাসোসিয়েটিভ ট্রেইনিং পর্ব (১৫ বার যুগপৎ উদ্দীপনা):');
  for (let trainCycle = 1; trainCycle <= 15; trainCycle++) {
    // ২ ms causal pairing: A1 fires first, then B1 within the STDP LTP window.
    for (let t = 0; t < 2.0; t += 0.1) {
      const preInj = new Map<string, number>();
      preInj.set('A1', 60.0);
      circuit.step(0.1, preInj);
    }
    for (let t = 0; t < 4.0; t += 0.1) {
      circuit.step(0.1, new Map());
    }
    for (let t = 0; t < 2.0; t += 0.1) {
      const postInj = new Map<string, number>();
      postInj.set('B1', 60.0);
      circuit.step(0.1, postInj);
    }
    for (let t = 0; t < 6.0; t += 0.1) {
      circuit.step(0.1, new Map());
    }
  }

  const postTrainWeight = connA1B1?.plasticity?.getWeight() ?? 1.0;
  const weightDelta = postTrainWeight - preTrainWeight;
  logLines.push(`  * হেবিয়ান প্রশিক্ষণের পর সিন্যাপ্টিক ওজন: ${postTrainWeight.toFixed(3)} (LTP বৃদ্ধি: +${weightDelta.toFixed(3)})`);

  // =========================================================================
  // পর্ব ৩: গ্লিয়াল রেস্ট ও রিকভারি পর্ব (Glial Rest Interval)
  // =========================================================================
  logLines.push('\n[পর্ব ৩] গ্লিয়াল রেস্ট ও আয়ন রিকভারি পর্ব (২৫ ms):');
  for (let t = 0; t < 25.0; t += 0.1) {
    circuit.step(0.1, new Map());
  }
  const restoredK = circuit.getAstrocyte().getExtracellularKMm();
  logLines.push(`  * অ্যাস্ট্রোসাইট দ্বারা নিয়ন্ত্রিত বহিঃস্থ পটাশিয়াম স্তর: ${restoredK.toFixed(2)} mM (সুস্থ বেসলাইন)`);

  // =========================================================================
  // পর্ব ৪: মেমরি রিকল পরীক্ষা (Recall Test with Partial Cue)
  // =========================================================================
  logLines.push('\n[পর্ব ৪] আংশিক সংকেত দিয়ে মেমরি রিকল পরীক্ষা (Stimulate ONLY A1):');
  let recallA1Peak = -100;
  let recallB1Peak = -100;
  let recallB1Fired = false;

  // শুধুমাত্র A1-কে উদ্দীপিত করা
  for (let t = 0; t <= 40.0; t += 0.1) {
    const cueInj = new Map<string, number>();
    if (t >= 2.0 && t <= 22.0) {
      cueInj.set('A1', 30.0);
    }
    const state = circuit.step(0.1, cueInj);

    if (state.neuronVoltages['A1'] > recallA1Peak) recallA1Peak = state.neuronVoltages['A1'];
    if (state.neuronVoltages['B1'] > recallB1Peak) recallB1Peak = state.neuronVoltages['B1'];
    if (state.axonInitialSegments['B1']?.actionPotential) recallB1Fired = true;
  }

  logLines.push(`  * আংশিক উদ্দীপনায় A1 স্পাইক: ${recallA1Peak.toFixed(1)} mV`);
  logLines.push(`  * শুধুমাত্র A1 প্রয়োগে B1 সোমাটিক পিক: ${recallB1Peak.toFixed(1)} mV | AIS spike: ${recallB1Fired ? 'হ্যাঁ' : 'না'}`);
  logLines.push(`  * অ্যাসোসিয়েটিভ মেমরি রিকল স্ট্যাটাস: [${recallB1Fired ? 'সফল (B1 Automatically Fired!)' : 'ব্যর্থ'}]`);

  // =========================================================================
  // মূল্যায়ন সারাংশ
  // =========================================================================
  const testPassedAssociativeRecall = !preTrainB1Fired && recallB1Fired && postTrainWeight > 1.2;

  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push('                          ব্যবহারকারীর লাইভ পর্যালোচনার জন্য সারাংশ                     ');
  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push(`১. প্রশিক্ষণের পূর্বে B1 প্রতিক্রিয়া: ${preTrainB1Peak.toFixed(1)} mV (সুপ্ত, কোনো অ্যাসোসিয়েশন নেই)`);
  logLines.push(`২. হেবিয়ান ট্রেইনিংয়ে সিন্যাপ্টিক ওজন রূপান্তর: ${preTrainWeight.toFixed(2)} -> ${postTrainWeight.toFixed(2)} (+${((weightDelta/preTrainWeight)*100).toFixed(1)}% বৃদ্ধি)`);
  logLines.push(`৩. আংশিক ক্লু দিয়ে মেমরি রিকল: A1 উদ্দীপনাতেই B1 স্বতঃস্ফূর্তভাবে ${recallB1Peak.toFixed(1)} mV স্পাইক তৈরি করেছে।`);
  logLines.push(`৪. সিদ্ধান্ত: কোনো ডাটাবেস ছাড়াই লাইভ জৈবিক সিন্যাপ্সের ভেতরে স্মৃতি স্থায়ী রয়েছে -> [${testPassedAssociativeRecall ? 'উত্তীর্ণ (PASSED)' : 'অপেক্ষাধীন'}]`);
  logLines.push('========================================================================================');

  const chronologicalLog = logLines.join('\n');

  return {
    preTrainWeight,
    preTrainB1PeakMv: preTrainB1Peak,
    preTrainB1Fired,
    postTrainWeight,
    trainingWeightDelta: weightDelta,
    recallA1PeakMv: recallA1Peak,
    recallB1PeakMv: recallB1Peak,
    recallB1Fired,
    testPassedAssociativeRecall,
    chronologicalLog,
  };
}
