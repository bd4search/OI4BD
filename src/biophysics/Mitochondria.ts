/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 2: Mitochondria & Cellular ATP Metabolic Engine
 * 
 * মাইটোকনড্রিয়াল এটিপি শক্তি ব্যবস্থা:
 *   - বেসলাইন এনার্জি পুল (ATP Reservoir)
 *   - Na+/K+ ATPase পাম্পের মাধ্যমে আয়ন পুনঃভারসাম্য বজায় রাখতে এটিপি ক্ষয় (3 Na+ : 2 K+ : 1 ATP)
 *   - সেলুলার রেস্পিরেশনের মাধ্যমে এটিপি পুনরুৎপাদন (Oxidative Phosphorylation)
 *   - অতিরিক্ত স্পাইকিংয়ে মেটাবলিক ক্লান্তি (Metabolic Exhaustion) ও চ্যানেল কাইনেটিক্স মন্থরকরণ।
 */

export interface MitochondriaConfig {
  /** সর্বোচ্চ এটিপি ধারণক্ষমতা (ইউনিটস) - ডিফল্ট: 10,000 */
  maxAtpCapacity: number;
  /** এটিপি পুনরুৎপাদন হার (ইউনিটস প্রতি সেকেন্ড) - ডিফল্ট: 20.0 */
  regenerationRatePerSec: number;
  /** বেসাল বিপাকীয় খরচ (ইউনিটস প্রতি সেকেন্ড) - ডিফল্ট: 1.0 */
  basalConsumptionPerSec: number;
  /** মেটাবলিক ক্লান্তি থ্রেশহোল্ড অনুপাত - ডিফল্ট: 0.20 (20%) */
  exhaustionThresholdRatio: number;
}

export interface MitochondriaState {
  currentAtp: number;
  maxCapacity: number;
  atpPercentage: number;
  isExhausted: boolean;
  kineticSpeedFactor: number;
  totalAtpConsumed: number;
  totalAtpRegenerated: number;
}

export class Mitochondria {
  private config: MitochondriaConfig;
  private currentAtp: number;
  private totalAtpConsumed: number = 0;
  private totalAtpRegenerated: number = 0;

  constructor(customConfig?: Partial<MitochondriaConfig>) {
    this.config = {
      maxAtpCapacity: 10000,
      regenerationRatePerSec: 20.0,
      basalConsumptionPerSec: 1.0,
      exhaustionThresholdRatio: 0.20,
      ...customConfig,
    };
    this.currentAtp = this.config.maxAtpCapacity;
  }

  /**
   * অ্যাকশন পটেনশিয়াল এবং আয়ন পাম্পিং চলাকালীন এটিপি ব্যয়
   * Na+/K+ ATPase পাম্প প্রতি ৩টি Na+ বহির্গমন ও ২টি K+ অন্তর্গমনে ১টি ATP খরচ করে।
   * 
   * @param sodiumCurrentNa সক্রিয় সোডিয়াম কারেন্ট (nA)
   * @param potassiumCurrentNa সক্রিয় পটাশিয়াম কারেন্ট (nA)
   * @param dtMs অতিবাহিত সময় (ms)
   */
  public consumeEnergyForIonPumping(
    sodiumCurrentNa: number,
    potassiumCurrentNa: number,
    dtMs: number
  ): number {
    // বেসাল খরচ
    const basalCost = (this.config.basalConsumptionPerSec / 1000.0) * dtMs;

    // আয়ন ফ্লাক্স অনুযায়ী পাম্পিং খরচ (nA × ms = picoCoulombs)
    // প্রতি স্পাইকে মেমব্রেন রিচার্জ করতে আনুমানিক ২৫-৪৫ ইউনিট এটিপি খরচ হয়
    const activeFluxMagnitude = Math.abs(sodiumCurrentNa) + Math.abs(potassiumCurrentNa);
    const pumpCost = activeFluxMagnitude * 0.12 * dtMs;

    const totalCost = basalCost + pumpCost;
    this.currentAtp = Math.max(0, this.currentAtp - totalCost);
    this.totalAtpConsumed += totalCost;

    return totalCost;
  }

  /**
   * মাইটোকনড্রিয়ায় এটিপি পুনরুৎপাদন (Oxidative Phosphorylation)
   * @param dtMs অতিবাহিত সময় (ms)
   */
  public regenerateEnergy(dtMs: number): void {
    const regen = (this.config.regenerationRatePerSec / 1000.0) * dtMs;
    const previous = this.currentAtp;
    this.currentAtp = Math.min(this.config.maxAtpCapacity, this.currentAtp + regen);
    this.totalAtpRegenerated += (this.currentAtp - previous);
  }

  /**
   * একটি টাইম স্টেপে বিপাকীয় হালনাগাদ
   */
  public step(sodiumCurrentNa: number, potassiumCurrentNa: number, dtMs: number): void {
    this.consumeEnergyForIonPumping(sodiumCurrentNa, potassiumCurrentNa, dtMs);
    this.regenerateEnergy(dtMs);
  }

  /**
   * চ্যানেলের গতি মন্থরকারী মেটাবলিক ফ্যাক্টর (0.2 থেকে 1.0)
   * পর্যাপ্ত এটিপি থাকলে ১.০ (পূর্ণ গতি), ক্লান্তি শুরু হলে চ্যানেল মন্থর হয়ে পড়ে।
   */
  public getKineticSpeedFactor(): number {
    const ratio = this.currentAtp / this.config.maxAtpCapacity;
    const threshold = this.config.exhaustionThresholdRatio;

    if (ratio >= threshold) {
      return 1.0;
    }
    // থ্রেশহোল্ডের নিচে গেলে গতি কমতে কমতে ০.২ এ নেমে আসে
    const fraction = Math.max(0, ratio / threshold);
    return 0.2 + 0.8 * fraction;
  }

  /**
   * বর্তমান মাইটোকনড্রিয়াল বায়ো-এনার্জেটিক স্টেট
   */
  public getState(): MitochondriaState {
    const atpPercentage = (this.currentAtp / this.config.maxAtpCapacity) * 100.0;
    const isExhausted = (this.currentAtp / this.config.maxAtpCapacity) < this.config.exhaustionThresholdRatio;

    return {
      currentAtp: this.currentAtp,
      maxCapacity: this.config.maxAtpCapacity,
      atpPercentage,
      isExhausted,
      kineticSpeedFactor: this.getKineticSpeedFactor(),
      totalAtpConsumed: this.totalAtpConsumed,
      totalAtpRegenerated: this.totalAtpRegenerated,
    };
  }

  /**
   * সরাসরি নির্দিষ্ট পরিমাণ এটিপি ড্রেন বা যুক্ত করা (পরীক্ষণের জন্য)
   */
  public setAtpLevel(units: number): void {
    this.currentAtp = Math.max(0, Math.min(this.config.maxAtpCapacity, units));
  }

  public consumeDirectAtp(units: number): number {
    const actualConsumed = Math.min(this.currentAtp, units);
    this.currentAtp -= actualConsumed;
    this.totalAtpConsumed += actualConsumed;
    return actualConsumed;
  }

  public reset(): void {
    this.currentAtp = this.config.maxAtpCapacity;
    this.totalAtpConsumed = 0;
    this.totalAtpRegenerated = 0;
  }
}
