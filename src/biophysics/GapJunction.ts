/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 19: GapJunction — কনেক্সিন-৩৬ (Cx36) ইলেকট্রিক্যাল সিন্যাপ্স (Electrical Synapse)
 * 
 * বায়োলজিক্যাল বৈশিষ্ট্য:
 *   ১. কোনো কেমিক্যাল ক্লেফট বা নিউরোট্রান্সমিটার নেই; দুটি কোষের সাইটোপ্লাজম সরাসরি কনেক্সন
 *      (Connexon hexamers) চ্যানেল দিয়ে সংযুক্ত থাকে।
 *   ২. সাব-মিলি-সেকেন্ড যুগপৎ কারেন্ট পরিবহন: $I_{gap} = g_{gap} \times (V_1 - V_2)$
 *   ৩. পারভালবুমিন ($PV^+$) ফাস্ট-স্পাইকিং ইন্টারনিউরনগুলোর মধ্যে বিদ্যুৎ সঞ্চালন করে
 *      ৪০ Hz গামা অসিলেশন ও হাইপার-সিনক্রোনি নিশ্চিত করে।
 */

export interface GapJunctionState {
  currentCouplingNa: number; // কোষ ১ হতে ২ এ প্রবাহিত কারেন্ট
  conductanceUs: number;     // গ্যাপ জাংশন পরিবাহিতা
  phaseSynchronyIndex: number; // ০ হতে ১ (ফেজ সমন্বয়ের মাত্রা)
}

export class GapJunction {
  private conductanceUs: number; // মাইক্রোসিমেন্স (μS) - প্রমিত: 0.08 μS

  constructor(conductanceUs: number = 0.08) {
    this.conductanceUs = conductanceUs;
  }

  /**
   * ওহমের সূত্রে সরাসরি আয়ন বিনিময়
   * @param v1Cell1Mv কোষ ১ এর মেমব্রেন ভোল্টেজ
   * @param v2Cell2Mv কোষ ২ এর মেমব্রেন ভোল্টেজ
   */
  public step(v1Cell1Mv: number, v2Cell2Mv: number): GapJunctionState {
    const voltageDelta = v1Cell1Mv - v2Cell2Mv;
    // ওহমের সূত্র: I = g * ΔV
    const currentCouplingNa = this.conductanceUs * voltageDelta;

    // ফেজ সমন্বয় সূচক: ভোল্টেজ পার্থক্য যত কম, সিঙ্ক্রোনি তত বেশি
    const phaseSynchronyIndex = Math.max(0.0, 1.0 - Math.abs(voltageDelta) / 40.0);

    return {
      currentCouplingNa,
      conductanceUs: this.conductanceUs,
      phaseSynchronyIndex,
    };
  }

  /** Restore validated electrical-synapse conductance without stepping dynamics. */
  public importState(state: GapJunctionState): void {
    if (!state || !Number.isFinite(state.currentCouplingNa) ||
        !Number.isFinite(state.conductanceUs) ||
        !Number.isFinite(state.phaseSynchronyIndex)) {
      throw new Error('Gap-junction state must contain only finite values.');
    }
    if (state.conductanceUs <= 0 || state.conductanceUs > 10) {
      throw new Error('Gap-junction conductance must be within (0, 10].');
    }
    if (state.phaseSynchronyIndex < 0 || state.phaseSynchronyIndex > 1) {
      throw new Error('Gap-junction phase synchrony must be within [0, 1].');
    }
    this.conductanceUs = state.conductanceUs;
  }

  public setConductance(conductanceUs: number): void {
    this.conductanceUs = conductanceUs;
  }

  public reset(): void {
    // স্থিতিশীল প্যারামিটার
  }
}
