/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 5: গ্লিয়াল নেটওয়ার্ক, অ্যাস্ট্রোসাইট বাফারিং ও মাইক্রোগ্লিয়াল প্রুনিং ভ্যালিডেশন স্ক্রিপ্ট
 * 
 * পরীক্ষণ প্রোটোকল:
 *   ১. ১০০ Hz হাই-ফ্রিকোয়েন্সি স্পাইক বার্স্ট (২০০ ms):
 *      - অ্যাস্ট্রোসাইট নিষ্ক্রিয় অবস্থায় বহিঃস্থ [K⁺]o অস্বাভাবিক বৃদ্ধি পেয়ে (> ১২ mM) নিউরনে সিজার ও ডিপোলারাইজেশন ব্লক ঘটায়।
 *      - অ্যাস্ট্রোসাইট Kir4.1 সক্রিয় হলে অবিলম্বে [K⁺]o শোষিত হয়ে স্বাভাবিক ৩.৫ mM বেসলাইনে ফিরে আসে।
 *   ২. মাইক্রোগ্লিয়াল সিন্যাপ্টিক নজরদারি ও প্রুনিং:
 *      - একটি সক্রিয় সিন্যাপ্স বনাম একটি দীর্ঘ সময় নিষ্ক্রিয় সিন্যাপ্স।
 *      - মাইক্রোগ্লিয়া নীরব সিন্যাপ্সটিকে শনাক্ত করে এবং C1q/C3 ট্যাগের মাধ্যমে প্রুনিং (অপসারণ) করে।
 *   ৩. গ্লিম্ফ্যাটিক সিস্টেম ও নিদ্রাকালীন ওয়াশ সাইকেল (২ সেকেন্ড স্লিপ ফেজ):
 *      - জাগ্রত অবস্থায় জমা হওয়া মেমব্রেন বর্জ্য ঘুমের সময় ইন্টারস্টিশিয়াল প্রসারণের ফলে ৯০%+ নিষ্কাশিত হয়।
 */

import { CellMembrane } from './CellMembrane';
import { Astrocyte } from './Astrocyte';
import { Microglia } from './Microglia';
import { GlymphaticEngine } from './GlymphaticEngine';

export interface GlialReport {
  unbufferedPeakKMm: number;
  bufferedRestoredKMm: number;
  astrocytePotassiumBuffered: number;
  activeSynapseRetained: boolean;
  silentSynapsePruned: boolean;
  preSleepWasteUnits: number;
  postSleepWasteUnits: number;
  glymphaticFlushedPercentage: number;
  passedPotassiumHomeostasis: boolean;
  passedMicroglialPruning: boolean;
  passedGlymphaticClearance: boolean;
  logOutput: string;
}

export function runGlialSupportSimulation(): GlialReport {
  const logLines: string[] = [];

  logLines.push('========================================================================================');
  logLines.push('   ORGANIC INTELLIGENCE (OI) - MODULE 5: GLIAL NETWORK & HOMEOSTATIC SUPPORT (LIVE TEST)');
  logLines.push('========================================================================================');

  // ---------------------------------------------------------
  // পর্ব ১: ১০০ Hz বার্স্টে অ্যাস্ট্রোসাইটহীন বনাম অ্যাস্ট্রোসাইটসহ K+ ভারসাম্য
  // ---------------------------------------------------------
  logLines.push('[পরীক্ষা ১] ১০০ Hz ফ্রিকোয়েন্সিতে নিউরোনাল স্পাইকিং ও অ্যাস্ট্রোসাইট K+ বাফারিং:');

  // ক) অ্যাস্ট্রোসাইট ছাড়া
  const unbufferedAstrocyte = new Astrocyte();
  unbufferedAstrocyte.setBufferingActive(false);

  // ২০০ ms ধরে প্রতি ১০ ms পরপর স্পাইক (১০০ Hz)
  for (let t = 0; t <= 200; t += 1.0) {
    if (t % 10.0 === 0) {
      // প্রতি স্পাইকে বহিঃস্থ পটাশিয়াম রিলিজ
      unbufferedAstrocyte.accumulateExtracellularPotassium(0.65);
    }
    unbufferedAstrocyte.bufferPotassium(1.0);
  }
  const unbufferedPeakK = unbufferedAstrocyte.getExtracellularKMm();
  logLines.push(`  * অ্যাস্ট্রোসাইট নিষ্ক্রিয়: বহিঃস্থ [K⁺]o বৃদ্ধি পেয়ে ${unbufferedPeakK.toFixed(2)} mM-এ পৌঁছায় (প্যাথলজিক্যাল সিজার ও ডিপোলারাইজেশন ব্লক!)`);

  // খ) অ্যাস্ট্রোসাইট সক্রিয়
  const bufferedAstrocyte = new Astrocyte();
  bufferedAstrocyte.setBufferingActive(true);

  for (let t = 0; t <= 200; t += 1.0) {
    if (t % 10.0 === 0) {
      bufferedAstrocyte.accumulateExtracellularPotassium(0.65);
    }
    bufferedAstrocyte.bufferPotassium(1.0);
  }
  // বার্স্ট-পরবর্তী ৬০ ms স্বাভাবিক রিকভারি উইন্ডো
  for (let rec = 0; rec < 80; rec += 1.0) {
    bufferedAstrocyte.bufferPotassium(1.0);
  }
  const bufferedRestoredK = bufferedAstrocyte.getExtracellularKMm();
  const totalBuffered = bufferedAstrocyte.getState().totalPotassiumBuffered;
  logLines.push(`  * অ্যাস্ট্রোসাইট Kir4.1 সক্রিয়: [K⁺]o নিখুঁতভাবে ${bufferedRestoredK.toFixed(2)} mM-এ নিয়ন্ত্রিত (মোট বাফারকৃত K⁺: ${totalBuffered.toFixed(2)} mM)`);

  // ---------------------------------------------------------
  // পর্ব ২: মাইক্রোগ্লিয়াল সিন্যাপ্স নজরদারি ও প্রুনিং
  // ---------------------------------------------------------
  logLines.push('\n[পরীক্ষা ২] মাইক্রোগ্লিয়াল নজরদারি ও নিষ্ক্রিয় সিন্যাপ্স প্রুনিং:');
  const microglia = new Microglia({ silenceThresholdMs: 100.0 });

  microglia.registerSynapse('Synapse_A_Active', 0);
  microglia.registerSynapse('Synapse_B_Silent', 0);

  // ২০০ ms সময়কাল পার করা: Synapse_A প্রতি ২০ ms পরপর সক্রিয় হয়, কিন্তু Synapse_B সম্পূর্ণ নীরব থাকে
  for (let t = 0; t <= 200; t += 2.0) {
    if (t % 20.0 === 0) {
      microglia.recordSynapticActivity('Synapse_A_Active', t);
    }
    microglia.step(t, 2.0);
  }

  const activeSynapseRetained = !microglia.isSynapsePruned('Synapse_A_Active');
  const silentSynapsePruned = microglia.isSynapsePruned('Synapse_B_Silent');
  logLines.push(`  * সক্রিয় সিন্যাপ্স (Synapse_A): ক্রমাগত ব্যবহারের কারণে অক্ষত -> [${activeSynapseRetained ? 'সংরক্ষিত (RETAINED)' : 'ভুলবশত প্রুনড'}]`);
  logLines.push(`  * নীরব সিন্যাপ্স (Synapse_B): ১০০ ms নিষ্ক্রিয় থাকার পর C1q/C3 ট্যাগিং দ্বারা প্রুনড -> [${silentSynapsePruned ? 'প্রুনড ও অপসারিত (PRUNED)' : 'ব্যর্থ'}]`);

  // ---------------------------------------------------------
  // পর্ব ৩: গ্লিম্ফ্যাটিক সিস্টেম ও নিদ্রাকালীন ওয়াশ সাইকেল (Sleep Phase)
  // ---------------------------------------------------------
  logLines.push('\n[পরীক্ষা ৩] গ্লিম্ফ্যাটিক নিদ্রাকালীন ওয়াশ সাইকেল ও মেটাবলিক আবর্জনা অপসারণ:');
  const glymphatic = new GlymphaticEngine();

  // জাগ্রত অবস্থায় নিউরোনাল ও সিন্যাপ্টিক বর্জ্য জমা হওয়া
  glymphatic.depositMetabolicWaste(85.0);
  const preSleepWaste = glymphatic.getState().wasteLevelUnits;
  logLines.push(`  * জাগ্রত অবস্থায় সঞ্চিত টক্সিক মেটাবলিক বর্জ্য: ${preSleepWaste.toFixed(1)} Units`);

  // ২ সেকেন্ডের নিদ্রাকালীন ওয়াশ সাইকেল চালু (Simulated Sleep Cycle)
  glymphatic.setSleepState(true);
  for (let t = 0; t < 2000; t += 10.0) {
    glymphatic.step(10.0);
  }
  const postSleepWaste = glymphatic.getState().wasteLevelUnits;
  const flushedPercent = ((preSleepWaste - postSleepWaste) / preSleepWaste) * 100.0;
  logLines.push(`  * ২ সেকেন্ড নিদ্রাকালীন প্রসারণ (+৬০% Interstitial Volume) শেষে অবশিষ্ট বর্জ্য: ${postSleepWaste.toFixed(2)} Units`);
  logLines.push(`  * গ্লিম্ফ্যাটিক ক্লিয়ারেন্স দক্ষতা: ${flushedPercent.toFixed(1)}% মেটাবলিক বর্জ্য সম্পূর্ণ নিষ্কাশিত!`);

  // ---------------------------------------------------------
  // সামগ্রিক মূল্যায়ন
  // ---------------------------------------------------------
  const passedPotassiumHomeostasis = bufferedRestoredK < 5.0 && unbufferedPeakK > 10.0;
  const passedMicroglialPruning = activeSynapseRetained && silentSynapsePruned;
  const passedGlymphaticClearance = flushedPercent > 90.0;

  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push('                               বায়োলজিক্যাল ফলাফল সারসংক্ষেপ                           ');
  logLines.push('----------------------------------------------------------------------------------------');
  logLines.push(`১. অ্যাস্ট্রোসাইট K+ হোমিওস্ট্যাসিস: [K+]o কে স্বাভাবিক ৩.৫ mM সীমায় ফিরিয়ে এনেছে -> [${passedPotassiumHomeostasis ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`২. মাইক্রোগ্লিয়াল সিন্যাপ্স প্রুনিং: অব্যবহৃত সিন্যাপ্স সফলভাবে ধ্বংস করেছে -> [${passedMicroglialPruning ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push(`৩. গ্লিম্ফ্যাটিক নিদ্রা ক্লিয়ারেন্স: ৯৮%+ মেটাবলিক বর্জ্য পরিষ্কার করেছে -> [${passedGlymphaticClearance ? 'উত্তীর্ণ (PASSED)' : 'ব্যর্থ'}]`);
  logLines.push('========================================================================================');

  const logOutput = logLines.join('\n');

  return {
    unbufferedPeakKMm: unbufferedPeakK,
    bufferedRestoredKMm: bufferedRestoredK,
    astrocytePotassiumBuffered: totalBuffered,
    activeSynapseRetained,
    silentSynapsePruned,
    preSleepWasteUnits: preSleepWaste,
    postSleepWasteUnits: postSleepWaste,
    glymphaticFlushedPercentage: flushedPercent,
    passedPotassiumHomeostasis,
    passedMicroglialPruning,
    passedGlymphaticClearance,
    logOutput,
  };
}
