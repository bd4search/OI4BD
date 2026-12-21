/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 9A: NeuromodulatorSystem — বায়োকেমিক্যাল নিউরোমডুলেশন ইঞ্জিন
 * 
 * অন্তর্ভুক্ত ৪টি প্রধান নিউরোমডুলেটর:
 *   ১. ডোপামিন (Dopamine - DA):
 *      - রিওয়ার্ড প্রেডিকশন এরর (RPE) ও মোটিভেশন এনকোড করে।
 *      - হেবিয়ান লার্নিংয়ে ৩-ফ্যাক্টর প্লাস্টিসিটি (3-Factor Plasticity) গেটিং হিসেবে কাজ করে (ডোপামিন ছাড়া স্থায়ী LTP হয় না)।
 *   ২. সেরোটোনিন (Serotonin - 5-HT):
 *      - অভ্যন্তরীণ তৃপ্তি, ধৈর্যের মাত্রা এবং সামগ্রিক নেটওয়ার্ক এক্সাইটাবিলিটি মডুলেশন।
 *   ৩. অ্যাসিটাইলকোলিন (Acetylcholine - ACh):
 *      - ফোকাসড অ্যাটেনশন (মনোযোগ), নতুন তথ্য ইনপুটের সময় লার্নিং রেট বহুগুণ বৃদ্ধি করে।
 *   ৪. নরএপিনেফ্রিন (Norepinephrine - NE):
 *      - ভিজিল্যান্স, অ্যারোজাল ও সিগন্যাল-টু-নয়েজ রেশিও (SNR) বৃদ্ধি করে।
 */

import {checkpointTree, checkpointRange, compatibleConfig} from './checkpointValidation';

export interface NeuromodulatorLevels {
  dopamineUm: number;        // প্রমিত বেসলাইন: 0.05 μM, রিওয়ার্ডে: > 1.0 μM
  serotoninUm: number;       // প্রমিত বেসলাইন: 0.10 μM
  acetylcholineUm: number;   // প্রমিত বেসলাইন: 0.08 μM, অ্যাটেনশনে: > 0.8 μM
  norepinephrineUm: number;  // প্রমিত বেসলাইন: 0.05 μM, স্ট্রেস/অ্যারোজালে: > 0.6 μM
}

export class NeuromodulatorSystem {
  private levels: NeuromodulatorLevels;
  private decayTauMs = 120.0; // মেটাবলিক ক্লিয়ারেন্স টাইম কনস্ট্যান্ট (COMT/MAO)

  constructor() {
    this.levels = {
      dopamineUm: 0.05,
      serotoninUm: 0.10,
      acetylcholineUm: 0.08,
      norepinephrineUm: 0.05,
    };
  }

  /**
   * রিওয়ার্ড ইভেন্টে ডোপামিন নিঃসরন (Phasic Dopamine Burst)
   */
  public triggerRewardBurst(amountUm: number = 1.2): void {
    this.levels.dopamineUm += amountUm;
  }

  /**
   * অ্যাটেনশন বা নতুন উদ্দীপনায় অ্যাসিটাইলকোলিন বৃদ্ধি
   */
  public triggerAttentionPulse(amountUm: number = 0.9): void {
    this.levels.acetylcholineUm += amountUm;
  }

  /**
   * সারপ্রাইজ বা হাই-অ্যারোজালে নরএপিনেফ্রিন বৃদ্ধি
   */
  public triggerArousalSurge(amountUm: number = 0.7): void {
    this.levels.norepinephrineUm += amountUm;
  }

  /**
   * সেরোটোনিন লেভেল সমন্বয়
   */
  public setSerotonin(amountUm: number): void {
    this.levels.serotoninUm = Math.max(0.01, amountUm);
  }

  /**
   * থ্রি-ফ্যাক্টর হেবিয়ান প্লাস্টিসিটি গেটিং মাল্টিপ্লায়ার
   * প্লাস্টিসিটি = HebbianCoincidence * DopamineGating * AcetylcholineBoost
   */
  public getPlasticityMultiplier(): number {
    const daFactor = Math.min(2.5, this.levels.dopamineUm / 0.2); // ডোপামিন লার্নিং গেট
    const achFactor = Math.min(2.0, this.levels.acetylcholineUm / 0.1); // মনোযোগ ফ্যাক্টর
    return Math.max(0.1, daFactor * achFactor);
  }

  /**
   * নরএপিনেফ্রিন চালিত নিউরোনাল সিগন্যাল-টু-নয়েজ গেইন
   */
  public getExcitabilityGain(): number {
    return 1.0 + (this.levels.norepinephrineUm * 0.8) - (this.levels.serotoninUm * 0.3);
  }

  /**
   * প্রতিটি টাইম স্টেপে রিআপটেক ও এনজাইমেটিক ক্ষয় (MAO/COMT)
   */
  public step(dtMs: number): NeuromodulatorLevels {
    const decay = (val: number, base: number) => {
      const diff = val - base;
      return val - (diff / this.decayTauMs) * dtMs;
    };

    this.levels.dopamineUm = Math.max(0.05, decay(this.levels.dopamineUm, 0.05));
    this.levels.acetylcholineUm = Math.max(0.08, decay(this.levels.acetylcholineUm, 0.08));
    this.levels.norepinephrineUm = Math.max(0.05, decay(this.levels.norepinephrineUm, 0.05));
    this.levels.serotoninUm = Math.max(0.10, decay(this.levels.serotoninUm, 0.10));

    return { ...this.levels };
  }

  public getLevels(): NeuromodulatorLevels {
    return { ...this.levels };
  }

  public setDirectLevel(type: keyof NeuromodulatorLevels, val: number): void {
    this.levels[type] = Math.max(0, val);
  }

  /** Restore persisted levels without advancing decay. */
  public importState(state: NeuromodulatorLevels): void {
    if (!state || typeof state !== 'object') throw new Error('Invalid neuromodulator state.');
    const fields: (keyof NeuromodulatorLevels)[] = ['dopamineUm', 'serotoninUm', 'acetylcholineUm', 'norepinephrineUm'];
    for (const field of fields) {
      if (!Number.isFinite(state[field]) || state[field] < 0) throw new Error('Neuromodulator levels must be finite and non-negative.');
    }
    this.levels = { ...state };
  }

  public exportCheckpoint() { return {schema:'oi.neuromodulators.v1' as const,
    config:{decayTauMs:this.decayTauMs},levels:this.getLevels()}; }
  public validateCheckpoint(input:unknown):ReturnType<NeuromodulatorSystem['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,{decayTauMs:this.decayTauMs});
    if(cp.config.decayTauMs<=0)throw new Error('Invalid neuromodulator decay');
    checkpointRange(Object.values(cp.levels));return cp;
  }
  public importCheckpoint(input:unknown):void {this.levels=this.validateCheckpoint(input).levels;}

  public reset(): void {
    this.levels = {
      dopamineUm: 0.05,
      serotoninUm: 0.10,
      acetylcholineUm: 0.08,
      norepinephrineUm: 0.05,
    };
  }
}
