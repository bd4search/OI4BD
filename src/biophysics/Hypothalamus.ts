/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 17: Hypothalamus — হাইপোথ্যালামাস, সার্কাডিয়ান ক্লক (SCN) ও শারীরিক হোমিওস্ট্যাসিস
 * 
 * অ্যানাটমিক্যাল ভূমিকা:
 *   ১. Suprachiasmatic Nucleus (SCN): মস্তিষ্কের ২৪-ঘণ্টার জৈবিক ঘড়ি (Master Circadian Clock)।
 *   ২. ওরেক্সিন/হাইপোক্রেটিন (Orexin Neurons): জাগ্রত অবস্থা ও মনোযোগের সুইচ সচল রাখা।
 *   ৩. ভেন্ট্রোলেটারাল প্রি-অপটিক নিউক্লিয়াস (VLPO): ঘুমের প্রধান সুইচ (Sleep Drive Generator)।
 *   ৪. শারীরিক শক্তি ও মেটাবলিক ড্রাইভ (Energy & Thirst/Hunger Drive)।
 */

export interface HypothalamusState {
  circadianPhaseHours: number; // ০ হতে ২৪ ঘণ্টা
  orexinArousalDrive: number;  // ০ হতে ১ (জাগ্রত ড্রাইভ)
  melatoninSleepDrive: number; // ০ হতে ১ (ঘুমের ড্রাইভ)
  energySatietyLevel: number;  // ০ হতে ১ (শক্তি প্রাচুর্য)
  sleepPressureDebt: number;   // ০ হতে ১ (অভ্যন্তরীণ ঘুমের চাপ)
  recommendedBrainState: 'Wake' | 'Sleep';
}

export class Hypothalamus {
  private circadianTimeHours: number = 8.0; // সকাল ৮টায় শুরু
  private energyLevel: number = 0.9;
  private sleepPressureDebt: number = 0.1;

  constructor() {}

  /**
   * হাইপোথ্যালামাস সাইকেল
   * @param dtMs মিলি-সেকেন্ড
   * @param isBrainSleeping মস্তিষ্ক বর্তমানে ঘুমন্ত কি না
   * @param energyExpenditure নিউরোনাল কার্যকলাপের এটিপি খরচ হার
   */
  public step(dtMs: number, isBrainSleeping: boolean, energyExpenditure: number = 0.01): HypothalamusState {
    // সময়ের অগ্রগতি (ভার্চুয়াল সিমুলেশনে প্রতি সেকেন্ডে সময়ের ক্ষুদ্র রূপান্তর)
    const hoursElapsed = (dtMs / 1000.0) * (24.0 / 120.0); // ২ মিনিটে পুরো ২৪ ঘণ্টার দিন-রাত সাইকেল
    this.circadianTimeHours = (this.circadianTimeHours + hoursElapsed) % 24.0;

    // ১. সার্কাডিয়ান সাইন ওয়েভ (রাত ১০টা হতে ভোর ৬টায় মেলাটোনিন সর্বোচ্চ)
    // ১২টায় দুপুর (দিনের শীর্ষ), ২৪/০টায় মধ্যরাত (ঘুমের শীর্ষ)
    const midnightDistance = Math.min(this.circadianTimeHours, 24.0 - this.circadianTimeHours);
    const melatoninSleepDrive = Math.max(0.0, Math.min(1.0, (6.0 - midnightDistance) / 6.0));

    // ২. ঘুমের ঋণ (Sleep Pressure / Adenosine Accumulation)
    if (isBrainSleeping) {
      this.sleepPressureDebt = Math.max(0.05, this.sleepPressureDebt - 0.05 * (dtMs / 100));
      this.energyLevel = Math.min(1.0, this.energyLevel + 0.02 * (dtMs / 100));
    } else {
      this.sleepPressureDebt = Math.min(1.0, this.sleepPressureDebt + 0.01 * (dtMs / 100));
      this.energyLevel = Math.max(0.2, this.energyLevel - energyExpenditure * 0.01);
    }

    // ৩. ওরেক্সিন জাগ্রত ড্রাইভ
    const orexinArousalDrive = Math.max(0.0, Math.min(1.0, (1.0 - melatoninSleepDrive) * (1.0 - this.sleepPressureDebt * 0.7)));

    // ৪. সুপারিশকৃত অবস্থা
    const recommendedBrainState: 'Wake' | 'Sleep' =
      melatoninSleepDrive > 0.6 || this.sleepPressureDebt > 0.85 ? 'Sleep' : 'Wake';

    return {
      circadianPhaseHours: this.circadianTimeHours,
      orexinArousalDrive,
      melatoninSleepDrive,
      energySatietyLevel: this.energyLevel,
      sleepPressureDebt: this.sleepPressureDebt,
      recommendedBrainState,
    };
  }

  /** Restore circadian and homeostatic state without advancing the clock. */
  public importState(state: HypothalamusState): void {
    if (!state ||
        !Number.isFinite(state.circadianPhaseHours) ||
        state.circadianPhaseHours < 0 || state.circadianPhaseHours >= 24 ||
        !Number.isFinite(state.orexinArousalDrive) ||
        state.orexinArousalDrive < 0 || state.orexinArousalDrive > 1 ||
        !Number.isFinite(state.melatoninSleepDrive) ||
        state.melatoninSleepDrive < 0 || state.melatoninSleepDrive > 1 ||
        !Number.isFinite(state.energySatietyLevel) ||
        state.energySatietyLevel < 0.2 || state.energySatietyLevel > 1 ||
        !Number.isFinite(state.sleepPressureDebt) ||
        state.sleepPressureDebt < 0.05 || state.sleepPressureDebt > 1 ||
        !['Wake', 'Sleep'].includes(state.recommendedBrainState)) {
      throw new Error('Invalid hypothalamus state.');
    }
    this.circadianTimeHours = state.circadianPhaseHours;
    this.energyLevel = state.energySatietyLevel;
    this.sleepPressureDebt = state.sleepPressureDebt;
  }

  public reset(): void {
    this.circadianTimeHours = 8.0;
    this.energyLevel = 0.9;
    this.sleepPressureDebt = 0.1;
  }
}
