/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 4: NeurotransmitterPool — নিউরোট্রান্সমিটার ভেসিকল পুল ও কোয়ান্টাল ক্ষরণ
 * 
 * প্রি-সিন্যাপ্টিক টার্মিনালে দুটি ভেসিকল সঞ্চয়স্তর:
 *   ১. Readily Releasable Pool (RRP): অবিলম্বে নিঃসরণের জন্য ডক করা ৩০টি ভেসিকল।
 *   ২. Reserve Pool (RP): ৫০০টি ব্যাকআপ ভেসিকল।
 * 
 * উচ্চ ফ্রিকোয়েন্সিতে ফায়ারিংয়ের ফলে RRP শূন্য হলে শর্ট-টার্ম ডিপ্রেশন (STD) ঘটে
 * এবং এন্ডোসাইটিক রিসাইক্লিংয়ের মাধ্যমে পুনরায় ভেসিকল পূরণ হয়।
 */

export interface NeurotransmitterPoolConfig {
  maxRRP: number;                 // প্রমিত: 30 টি ভেসিকল
  maxReserve: number;             // প্রমিত: 500 টি ভেসিকল
  moleculesPerVesicle: number;    // প্রমিত: 3,000 অণু
  replenishTimeConstantMs: number;// প্রমিত: 150 ms
}

export interface PoolState {
  rrp: number;
  reserve: number;
  totalVesicles: number;
  depletionRatio: number; // 0 (পূর্ণ) থেকে 1 (সম্পূর্ণ নিঃশেষ)
  lastReleasedVesicles: number;
}

export class NeurotransmitterPool {
  private config: NeurotransmitterPoolConfig;
  private rrp: number;
  private reserve: number;
  private lastReleasedVesicles: number = 0;

  constructor(customConfig?: Partial<NeurotransmitterPoolConfig>) {
    this.config = {
      maxRRP: 30,
      maxReserve: 500,
      moleculesPerVesicle: 3000,
      replenishTimeConstantMs: 150.0,
      ...customConfig,
    };
    this.rrp = this.config.maxRRP;
    this.reserve = this.config.maxReserve;
  }

  /**
   * ক্যালসিয়াম-নির্ভর ভেসিকল ফিউশন ও কোয়ান্টাল রিলিজ
   * @param fusionProbability 0 থেকে 1 (Ca2+ দ্বারা নির্ধারিত)
   * @returns নিঃসরিত মোট নিউরোট্রান্সমিটার অণুর সংখ্যা
   */
  public triggerRelease(fusionProbability: number): number {
    if (this.rrp <= 0 || fusionProbability <= 0) {
      this.lastReleasedVesicles = 0;
      return 0;
    }

    // কোয়ান্টাল ভেসিকল ক্ষরণ: RRP হতে ফিউশন সম্ভাব্যতা অনুযায়ী ভেসিকল ফেটে যায়
    const expectedRelease = Math.min(this.rrp, this.rrp * fusionProbability);
    const vesiclesReleased = Math.max(0, Math.round(expectedRelease));

    this.rrp -= vesiclesReleased;
    this.lastReleasedVesicles = vesiclesReleased;

    return vesiclesReleased * this.config.moleculesPerVesicle;
  }

  /**
   * সময় অতিবাহিত হওয়ার সাথে সাথে ভেসিকল রিসাইক্লিং ও RRP পুনঃপূরণ (এটিপি-নির্ভর)
   * @param dtMs সময় ব্যবধান (ms)
   * @param atpMultiplier এটিপি অনুপাত (0.1 থেকে 1.0)
   */
  public replenish(dtMs: number, atpMultiplier: number = 1.0): void {
    const atpFactor = Math.max(0.08, Math.min(1.0, atpMultiplier));
    if (this.rrp < this.config.maxRRP && this.reserve > 0) {
      const deficit = this.config.maxRRP - this.rrp;
      // এটিপি ঘাটতিতে ভেসিকল লোডিং মন্থর হয়
      const refilled = (deficit / this.config.replenishTimeConstantMs) * dtMs * atpFactor;
      const actualRefill = Math.min(this.reserve, refilled);

      this.rrp = Math.min(this.config.maxRRP, this.rrp + actualRefill);
      this.reserve = Math.max(0, this.reserve - actualRefill);
    }

    // দীর্ঘ মেয়াদে রিজার্ভ পুল এন্ডোসাইটোসিস দ্বারা সামান্য রিকভার করে (এটিপি ডিপেন্ডেন্ট)
    if (this.reserve < this.config.maxReserve) {
      this.reserve = Math.min(this.config.maxReserve, this.reserve + (0.5 / 1000.0) * dtMs * atpFactor);
    }
  }

  public getState(): PoolState {
    const depletionRatio = 1.0 - (this.rrp / this.config.maxRRP);
    return {
      rrp: Math.round(this.rrp),
      reserve: Math.round(this.reserve),
      totalVesicles: Math.round(this.rrp + this.reserve),
      depletionRatio,
      lastReleasedVesicles: this.lastReleasedVesicles,
    };
  }

  public reset(): void {
    this.rrp = this.config.maxRRP;
    this.reserve = this.config.maxReserve;
    this.lastReleasedVesicles = 0;
  }
}
