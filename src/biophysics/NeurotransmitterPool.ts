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
  recycledVesicles: number;
  reserveMobilizedVesicles: number;
}

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class NeurotransmitterPool {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.NeurotransmitterPool.v1' as const,config:{...this.config},runtime:structuredClone({rrp:this.rrp,reserve:this.reserve,lastReleasedVesicles:this.lastReleasedVesicles,recycledVesicles:this.recycledVesicles,reserveMobilizedVesicles:this.reserveMobilizedVesicles})};
  }
  public validateCheckpoint(input:unknown):ReturnType<NeurotransmitterPool['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.rrp],0,this.config.maxRRP);checkpointRange([cp.runtime.reserve],0,this.config.maxReserve);checkpointRange([cp.runtime.lastReleasedVesicles,cp.runtime.recycledVesicles,cp.runtime.reserveMobilizedVesicles]);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.rrp=cp.runtime.rrp;this.reserve=cp.runtime.reserve;this.lastReleasedVesicles=cp.runtime.lastReleasedVesicles;this.recycledVesicles=cp.runtime.recycledVesicles;this.reserveMobilizedVesicles=cp.runtime.reserveMobilizedVesicles;
  }
  private config: NeurotransmitterPoolConfig;
  private rrp: number;
  private reserve: number;
  private lastReleasedVesicles: number = 0;
  private recycledVesicles: number = 0;
  private reserveMobilizedVesicles: number = 0;

  constructor(customConfig?: Partial<NeurotransmitterPoolConfig>) {
    this.config = {
      maxRRP: 30,
      maxReserve: 500,
      moleculesPerVesicle: 3000,
      replenishTimeConstantMs: 150.0,
      ...customConfig,
    };
    if(!Object.values(this.config).every(v=>Number.isFinite(v)&&v>0))throw new Error('Positive finite vesicle pool parameters required');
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
    // Replenishment is continuous, release is quantal: rounding must never
    // consume more whole vesicles than are actually available in a fractional RRP.
    const vesiclesReleased = Math.min(Math.floor(this.rrp),Math.max(0, Math.round(expectedRelease)));

    this.rrp -= vesiclesReleased;
    this.lastReleasedVesicles = vesiclesReleased;

    return vesiclesReleased * this.config.moleculesPerVesicle;
  }

  /**
   * সময় অতিবাহিত হওয়ার সাথে সাথে reserve pool থেকে RRP পুনঃপূরণ (এটিপি-নির্ভর)
   * @param dtMs সময় ব্যবধান (ms)
   * @param atpMultiplier এটিপি অনুপাত (0.1 থেকে 1.0)
   */
  public replenish(dtMs: number, atpMultiplier: number = 1.0): void {
    this.mobilizeReserveToRrp(dtMs, atpMultiplier);
  }

  public getMoleculesPerVesicle(): number {
    return this.config.moleculesPerVesicle;
  }

  public acceptRecycledVesicles(vesicleCount: number): number {
    if (!Number.isFinite(vesicleCount) || vesicleCount < 0) {
      throw new Error('vesicleCount must be finite and non-negative');
    }
    const rrpCapacity = Math.max(0, this.config.maxRRP - this.rrp);
    const toRrp = Math.min(vesicleCount, rrpCapacity);
    this.rrp += toRrp;
    const remaining = vesicleCount - toRrp;
    const reserveCapacity = Math.max(0, this.config.maxReserve - this.reserve);
    const toReserve = Math.min(remaining, reserveCapacity);
    this.reserve += toReserve;
    const accepted = toRrp + toReserve;
    this.recycledVesicles += accepted;
    return accepted;
  }

  public mobilizeReserveToRrp(dtMs: number, atpMultiplier: number = 1.0): number {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }
    if (!Number.isFinite(atpMultiplier) || atpMultiplier < 0) {
      throw new Error('atpMultiplier must be finite and non-negative');
    }
    const atpFactor = Math.max(0.08, Math.min(1.0, atpMultiplier));
    if (this.rrp >= this.config.maxRRP || this.reserve <= 0 || dtMs <= 0) {
      this.reserveMobilizedVesicles = 0;
      return 0;
    }
    const deficit = this.config.maxRRP - this.rrp;
    const mobilized = Math.min(
      this.reserve,
      (deficit / this.config.replenishTimeConstantMs) * dtMs * atpFactor,
    );
    this.rrp += mobilized;
    this.reserve -= mobilized;
    this.reserveMobilizedVesicles = mobilized;
    return mobilized;
  }

  public getState(): PoolState {
    const depletionRatio = 1.0 - (this.rrp / this.config.maxRRP);
    return {
      rrp: Math.round(this.rrp),
      reserve: Math.round(this.reserve),
      totalVesicles: Math.round(this.rrp + this.reserve),
      depletionRatio,
      lastReleasedVesicles: this.lastReleasedVesicles,
      recycledVesicles: this.recycledVesicles,
      reserveMobilizedVesicles: this.reserveMobilizedVesicles,
    };
  }

  public reset(): void {
    this.rrp = this.config.maxRRP;
    this.reserve = this.config.maxReserve;
    this.lastReleasedVesicles = 0;
    this.recycledVesicles = 0;
    this.reserveMobilizedVesicles = 0;
  }
}
