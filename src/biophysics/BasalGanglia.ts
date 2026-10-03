/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 15: BasalGanglia — সিদ্ধান্ত গ্রহণ ও অ্যাকশন সিলেকশন ইঞ্জিন (Action Selection & Motor Gating)
 * 
 * অ্যানাটমিক্যাল সার্কিটরি:
 *   ১. স্ট্রায়াটাম (Striatum / MSNs):
 *      - ডাইরেক্ট পাথওয়ে (Direct Pathway - D1 Receptors): "Go" সংকেত, থ্যালামাসকে ডি-ইনহিবিট করে কাজ শুরু করায়।
 *      - ইনডাইরেক্ট পাথওয়ে (Indirect Pathway - D2 Receptors): "No-Go" সংকেত, অপ্রয়োজনীয় বা সাংঘর্ষিক কাজ দমন করে।
 *   ২. সাবথ্যালামিক নিউক্লিয়াস (STN - Hyperdirect Pathway): হঠাৎ বিপদ দেখলে তাৎক্ষণিক গ্লোবাল ব্রেক।
 *   ৩. গ্লোবাস প্যালিবাস ইন্টারনাল (GPi): থ্যালামাসের ওপর ক্রমাগত টনিক ইনহিবিশন বজায় রাখে।
 *   ৪. ডোপামিন মডুলেশন (SNc Dopamine):
 *      - ডোপামিন বাড়লে D1 ("Go") সক্রিয় হয় এবং D2 ("No-Go") নিস্তেজ হয় -> কাজ শুরু করার অনুপ্রেরণা তৈরি হয়।
 */

export interface ActionCandidate {
  actionId: string;
  corticalDrive: number; // কর্টেক্স থেকে প্রস্তাবিত কাজের তীব্রতা (০ হতে ১)
  directPathwayD1: number; // Go সংকেত
  indirectPathwayD2: number; // No-Go সংকেত
  selected: boolean;
}

export interface BasalGangliaState {
  actions: ActionCandidate[];
  winningActionId: string | null;
  globalBrakeActive: boolean; // STN Hyperdirect Brake
  thalamicDisinhibition: number; // থ্যালামাস মুক্ত হওয়ার মাত্রা (০ হতে ১)
}

export class BasalGanglia {
  private gpiTonicInhibition: number = 0.8; // স্বাভাবিক টনিক দমন

  constructor() {}

  /**
   * অ্যাকশন সিলেকশন স্টেপ
   * @param candidateDrives কর্টেক্স থেকে আসা বিভিন্ন বিকল্প কাজের তীব্রতা
   * @param dopamineLevel ডোপামিন ঘনত্ব (SNc/VTA Dopamine)
   * @param emergencyStop STN হাইপার-ডাইরেক্ট ইমার্জেন্সি ব্রেক
   */
  public step(
    candidateDrives: Record<string, number>,
    dopamineLevel: number = 0.1,
    emergencyStop: boolean = false
  ): BasalGangliaState {
    const actions: ActionCandidate[] = [];
    let winningActionId: string | null = null;
    let highestNetDrive = -Infinity;

    if (emergencyStop) {
      // হাইপার-ডাইরেক্ট ব্রেক: সমস্ত অ্যাকশন তাৎক্ষণিক স্থগিত
      return {
        actions: [],
        winningActionId: null,
        globalBrakeActive: true,
        thalamicDisinhibition: 0.0,
      };
    }

    // ডোপামিন ফেসিলাইটেশন ফ্যাক্টর: ডোপামিন বেশি হলে D1 উদ্দীপিত, D2 হ্রাসপ্রাপ্ত
    const d1Gain = 1.0 + dopamineLevel * 2.0;
    const d2Gain = Math.max(0.2, 1.0 - dopamineLevel * 1.5);

    Object.entries(candidateDrives).forEach(([id, drive]) => {
      const d1 = drive * d1Gain; // Go
      const d2 = (1.0 - drive * 0.5) * d2Gain; // No-Go

      const netDrive = d1 - d2;

      actions.push({
        actionId: id,
        corticalDrive: drive,
        directPathwayD1: d1,
        indirectPathwayD2: d2,
        selected: false,
      });

      if (netDrive > highestNetDrive && netDrive > 0.2) {
        highestNetDrive = netDrive;
        winningActionId = id;
      }
    });

    // বিজয়ী অ্যাকশন নির্বাচিত করা এবং থ্যালামাসকে ডি-ইনহিবিট করা
    if (winningActionId) {
      const winner = actions.find((a) => a.actionId === winningActionId);
      if (winner) winner.selected = true;
    }

    const thalamicDisinhibition = winningActionId ? Math.min(1.0, highestNetDrive) : 0.0;

    return {
      actions,
      winningActionId,
      globalBrakeActive: false,
      thalamicDisinhibition,
    };
  }

  public reset(): void {
    this.gpiTonicInhibition = 0.8;
  }
}
