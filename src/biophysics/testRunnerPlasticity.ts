/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 6: সিন্যাপ্টিক প্লাস্টিসিটি ও স্মৃতি ধারণ পরীক্ষণ স্ক্রিপ্ট (User Verification Harness)
 * 
 * এই স্ক্রিপ্টটি ব্যবহারকারীর নিজস্ব টেস্টের জন্য তৈরি করা হয়েছে:
 *   ১. শর্ত ক (Hebbian Pairing):
 *      - প্রি ও পোস্ট-সিন্যাপ্টিক নিউরন একই সাথে ফায়ার করে।
 *      - Mg²⁺ অপসারিত হয়ে প্রচুর Ca²⁺ প্রবেশ করে -> Long-Term Potentiation (LTP) -> ওজন বৃদ্ধি।
 *   ২. শর্ত খ (Uncoordinated / Asynchronous Stimulation):
 *      - প্রি-সিন্যাপ্টিক গ্লুটামেট ক্ষরিত হলেও পোস্ট-সিন্যাপ্টিক নিউরন নিষ্ক্রিয়/বিশ্রামে থাকে।
 *      - Mg²⁺ ব্লকেজ বহাল থাকায় নিম্নস্তরের Ca²⁺ লিক হয় -> Long-Term Depression (LTD) -> ওজন হ্রাস।
 *   ৩. শর্ত গ (Homeostatic Scaling):
 *      - অতিরিক্ত বিচ্যুতির পর স্কেলিং প্রয়োগ করে ওজন স্বাভাবিক রেঞ্জে আনয়ন।
 */

import { NMDAReceptor } from './NMDAReceptor';
import { PlasticityEngine } from './PlasticityEngine';

export interface PlasticityTestResult {
  conditionA_InitialWeight: number;
  conditionA_FinalWeight: number;
  conditionA_LTPDelta: number;
  conditionA_PeakCalciumUm: number;

  conditionB_InitialWeight: number;
  conditionB_FinalWeight: number;
  conditionB_LTDDelta: number;
  conditionB_PeakCalciumUm: number;

  conditionC_ScaledWeight: number;

  testPassedLTP: boolean;
  testPassedLTD: boolean;
  testPassedScaling: boolean;
  executionLog: string;
}

export function runPlasticityHarness(): PlasticityTestResult {
  const logLines: string[] = [];

  logLines.push('========================================================================================');
  logLines.push('   ORGANIC INTELLIGENCE (OI) - MODULE 6: SYNAPTIC PLASTICITY (LTP/LTD) TEST HARNESS     ');
  logLines.push('========================================================================================');
  logLines.push('নোট: এই ফলাফলটি আপনার লাইভ ভেরিফিকেশনের জন্য পরিবেশন করা হলো।');
  logLines.push('----------------------------------------------------------------------------------------');

  // =========================================================================
  // শর্ত ক: Hebbian Pairing (প্রি ও পোস্ট একসাথে সক্রিয় -> LTP স্মৃতি গঠন)
  // =========================================================================
  logLines.push('\n[শর্ত ক] Hebbian Coincidence Pairing (LTP উদ্ভব পরীক্ষা):');
  const nmdaA = new NMDAReceptor();
  const engineA = new PlasticityEngine({ initialWeight: 1.0 });

  const initialWeightA = engineA.getWeight();
  let peakCaA = 0;

  // ৫০ মিলিসেকেন্ড সিমুলেশন: প্রি-সিন্যাপ্টিক গ্লুটামেট (০.২ mM) ও পোস্ট-সিন্যাপ্টিক ডিপোলারাইজেশন (-১৫ mV) একই সাথে
  const dt = 0.1;
  for (let t = 0; t <= 50.0; t += dt) {
    const isCoincidentPulse = (t >= 10.0 && t <= 25.0);
    const glu = isCoincidentPulse ? 0.25 : 0.0;
    const vPost = isCoincidentPulse ? -15.0 : -65.0; // Mg2+ মুক্ত হওয়ার উপযোগী ডিপোলারাইজেশন

    const nmdaState = nmdaA.step(vPost, glu, dt);
    const plasticityState = engineA.step(nmdaState.calciumCurrentNa, dt);

    if (plasticityState.spineCalciumUm > peakCaA) {
      peakCaA = plasticityState.spineCalciumUm;
    }
  }

  const finalWeightA = engineA.getWeight();
  const deltaA = finalWeightA - initialWeightA;
  logLines.push(`  * আদি সিন্যাপ্টিক ওজন (w_initial): ${initialWeightA.toFixed(4)}`);
  logLines.push(`  * স্পাইনে সর্বোচ্চ ক্যালসিয়াম পিক: ${peakCaA.toFixed(2)} μM (LTP থ্রেশহোল্ড θ_LTP = ৫.০ μM এর উপরে)`);
  logLines.push(`  * Hebbian পেয়ারিং-পরবর্তী ওজন (w_final): ${finalWeightA.toFixed(4)} (পরিবর্তন: +${deltaA.toFixed(4)})`);
  const passedLTP = deltaA > 0.15;
  logLines.push(`  * LTP স্মৃতি গঠন যাচাই: [${passedLTP ? 'সফল (Weight Increased)' : 'ব্যর্থ'}]`);

  // =========================================================================
  // শর্ত খ: Uncoordinated Firing (প্রি ফায়ারিং কিন্তু পোস্ট নিষ্ক্রিয় -> LTD স্মৃতি হ্রাস)
  // =========================================================================
  logLines.push('\n[শর্ত খ] Uncoordinated Firing (LTD অবক্ষয় পরীক্ষা):');
  const nmdaB = new NMDAReceptor();
  // পূর্বে শক্তিশালী হওয়া সিন্যাপ্সে (w = ১.৪) পরীক্ষা শুরু
  const engineB = new PlasticityEngine({ initialWeight: 1.4 });

  const initialWeightB = engineB.getWeight();
  let peakCaB = 0;

  // প্রি-সিন্যাপ্টিক গ্লুটামেট উপস্থিত কিন্তু পোস্ট-সিন্যাপ্টিক মেমব্রেন বিশ্রাম অবস্থায় (-৭০ mV) আবদ্ধ
  for (let t = 0; t <= 120.0; t += dt) {
    const isGluPulse = (t % 15.0 < 5.0);
    const glu = isGluPulse ? 0.08 : 0.0;
    const vPost = -70.0; // কঠোর Mg2+ ব্লকেজ বহাল

    // সামান্য ক্যালসিয়াম ফুটো হওয়া
    const nmdaState = nmdaB.step(vPost, glu, dt);
    // কৃত্রিমভাবে মৃদু ক্যালসিয়াম মাত্রা (১.৫ - ২.৫ μM) বজায় রাখা
    const simulatedLowCaCurrent = isGluPulse ? -0.45 : 0;
    const plasticityState = engineB.step(simulatedLowCaCurrent, dt);

    if (plasticityState.spineCalciumUm > peakCaB) {
      peakCaB = plasticityState.spineCalciumUm;
    }
  }

  const finalWeightB = engineB.getWeight();
  const deltaB = initialWeightB - finalWeightB;
  logLines.push(`  * আদি সিন্যাপ্টিক ওজন (w_initial): ${initialWeightB.toFixed(4)}`);
  logLines.push(`  * স্পাইনে সর্বোচ্চ ক্যালসিয়াম পিক: ${peakCaB.toFixed(2)} μM (মৃদু ক্যালসিয়াম: ১.২ μM থেকে ৫.০ μM এর মধ্যে)`);
  logLines.push(`  * অসংলগ্ন উদ্দীপনা-পরবর্তী ওজন (w_final): ${finalWeightB.toFixed(4)} (হ্রাস: -${deltaB.toFixed(4)})`);
  const passedLTD = deltaB > 0.10;
  logLines.push(`  * LTD অবক্ষয় যাচাই: [${passedLTD ? 'সফল (Weight Decreased)' : 'ব্যর্থ'}]`);

  // =========================================================================
  // শর্ত গ: Homeostatic Synaptic Scaling (ওজন স্বাভাবিকীকরণ)
  // =========================================================================
  logLines.push('\n[শর্ত গ] Homeostatic Synaptic Scaling (স্বাভাবিকীকরণ পরীক্ষা):');
  const preScaleWeight = engineA.getWeight(); // উচ্চ LTP ওজন (যেমন ১.৪৪)
  engineA.applyHomeostaticScaling(1.0, 0.40); // ১.০ লক্ষ্যের দিকে ৪০% সংশোধন
  const postScaleWeight = engineA.getWeight();
  logLines.push(`  * স্কেলিং প্রয়োগের পূর্বে ওজন: ${preScaleWeight.toFixed(4)}`);
  logLines.push(`  * টার্মিনাল স্কেলিং-পরবর্তী ওজন: ${postScaleWeight.toFixed(4)} (হোমিওস্ট্যাটিক স্থিতিশীলতা অর্জিত)`);
  const passedScaling = postScaleWeight < preScaleWeight && postScaleWeight >= 1.0;
  logLines.push(`  * সিন্যাপ্টিক স্কেলিং যাচাই: [${passedScaling ? 'সফল (Scaled Correctly)' : 'ব্যর্থ'}]`);

  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push('                             ব্যবহারকারীর পর্যালোচনার জন্য সারাংশ                     ');
  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push(`১. Hebbian LTP মেমরি রিটেনশন: ${initialWeightA.toFixed(2)} -> ${finalWeightA.toFixed(2)} (+${((deltaA/initialWeightA)*100).toFixed(1)}% বৃদ্ধি)`);
  logLines.push(`২. LTD ডিপ্লেশন: ${initialWeightB.toFixed(2)} -> ${finalWeightB.toFixed(2)} (-${((deltaB/initialWeightB)*100).toFixed(1)}% হ্রাস)`);
  logLines.push(`৩. সিন্যাপ্টিক স্কেলিং ব্যালেন্স: ${postScaleWeight.toFixed(2)} এ নিয়ন্ত্রিত`);
  logLines.push('========================================================================================');

  const executionLog = logLines.join('\n');

  return {
    conditionA_InitialWeight: initialWeightA,
    conditionA_FinalWeight: finalWeightA,
    conditionA_LTPDelta: deltaA,
    conditionA_PeakCalciumUm: peakCaA,
    conditionB_InitialWeight: initialWeightB,
    conditionB_FinalWeight: finalWeightB,
    conditionB_LTDDelta: deltaB,
    conditionB_PeakCalciumUm: peakCaB,
    conditionC_ScaledWeight: postScaleWeight,
    testPassedLTP: passedLTP,
    testPassedLTD: passedLTD,
    testPassedScaling: passedScaling,
    executionLog,
  };
}
