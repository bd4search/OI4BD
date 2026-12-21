/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 5: GlymphaticEngine — গ্লিম্ফ্যাটিক সিস্টেম ও নিদ্রাকালীন বর্জ্য নিষ্কাশন
 * 
 * প্রধান দায়িত্ব:
 *   ১. জাগ্রত অবস্থায় নিউরোনাল ও সিন্যাপ্টিক কার্যকলাপের ফলে জমা হওয়া টক্সিক বর্জ্য
 *      (যেমন বিটা-অ্যামাইলয়েড, মেটাবলিক বাইপ্রোডাক্টস) ট্র্যাক করা।
 *   ২. নিদ্রাকালীন সাইকেল (Simulated Sleep Phase): ইন্টারস্টিশিয়াল স্পেস ৬০% প্রসারিত হয়,
 *      CSF কনভেক্টিভ প্রবাহ বহুগুণ বৃদ্ধি পায় এবং জমা হওয়া ৯০%+ বর্জ্য দ্রুত ফ্ল্যাশ করে বের করে দেওয়া হয়।
 */

import {checkpointTree, checkpointRange, compatibleConfig} from './checkpointValidation';

export interface GlymphaticConfig {
  awakeClearanceRate: number; // s^-1 (জাগ্রত অবস্থায় ধীর ক্লিয়ারেন্স)
  sleepClearanceRate: number; // s^-1 (ঘুমন্ত অবস্থায় ১০-২০ গুণ দ্রুত কনভেক্টিভ ক্লিয়ারেন্স)
  interstitialExpansionFactor: number; // +60% প্রসারণ
}

export interface GlymphaticState {
  isSleeping: boolean;
  interstitialVolumeRatio: number;
  wasteLevelUnits: number;
  totalWasteFlushed: number;
  clearanceEfficiencyPercentage: number;
  aquaporin4Polarization: number;
  csfCoupling: number;
}

export class GlymphaticEngine {
  private config: GlymphaticConfig;
  private isSleeping: boolean = false;
  private wasteLevelUnits: number = 0;
  private totalWasteFlushed: number = 0;
  private peakWasteRecorded: number = 0;
  private aquaporin4Polarization = 1.0;
  private csfCoupling = 1.0;

  constructor(customConfig?: Partial<GlymphaticConfig>) {
    this.config = {
      awakeClearanceRate: 0.05,
      sleepClearanceRate: 2.2,
      interstitialExpansionFactor: 1.6, // 160% volume during sleep
      ...customConfig,
    };
  }

  public setSleepState(sleeping: boolean): void { this.isSleeping = sleeping; }

  public setAquaporin4Polarization(fraction: number): void {
    if (!Number.isFinite(fraction)) throw new Error('AQP4 polarization must be finite');
    this.aquaporin4Polarization = Math.max(0, Math.min(1, fraction));
  }

  public coupleToCSF(csfFlowRateMlPerMin: number): void {
    if (!Number.isFinite(csfFlowRateMlPerMin)) throw new Error('CSF flow must be finite');
    this.csfCoupling = Math.max(0, Math.min(1, csfFlowRateMlPerMin / 0.5));
  }

  public depositMetabolicWaste(amount: number): void {
    this.wasteLevelUnits += amount;
    if (this.wasteLevelUnits > this.peakWasteRecorded) {
      this.peakWasteRecorded = this.wasteLevelUnits;
    }
  }

  /**
   * এক টাইম স্টেপ dt (ms)-এ গ্লিম্ফ্যাটিক ড্রেনেজ
   */
  public step(dtMs: number): void {
    if (this.wasteLevelUnits <= 0) return;

    const rate = (this.isSleeping ? this.config.sleepClearanceRate : this.config.awakeClearanceRate)
      * (0.25 + 0.75 * this.aquaporin4Polarization) * (0.25 + 0.75 * this.csfCoupling);

    const flushed = this.wasteLevelUnits * (rate / 1000.0) * dtMs;
    const actualFlushed = Math.min(this.wasteLevelUnits, flushed);

    this.wasteLevelUnits -= actualFlushed;
    this.totalWasteFlushed += actualFlushed;
  }

  public getState(): GlymphaticState {
    const volumeRatio = this.isSleeping
      ? this.config.interstitialExpansionFactor
      : 1.0;

    const efficiency = this.peakWasteRecorded > 0
      ? Math.max(0, Math.min(100, ((this.peakWasteRecorded - this.wasteLevelUnits) / this.peakWasteRecorded) * 100))
      : 100;

    return {
      isSleeping: this.isSleeping,
      interstitialVolumeRatio: volumeRatio,
      wasteLevelUnits: this.wasteLevelUnits,
      totalWasteFlushed: this.totalWasteFlushed,
      clearanceEfficiencyPercentage: efficiency,
      aquaporin4Polarization: this.aquaporin4Polarization,
      csfCoupling: this.csfCoupling,
    };
  }

  public exportCheckpoint(){return {schema:'oi.glymphatic.v1' as const,config:{...this.config},
    runtime:{isSleeping:this.isSleeping,wasteLevelUnits:this.wasteLevelUnits,totalWasteFlushed:this.totalWasteFlushed,
      peakWasteRecorded:this.peakWasteRecorded,aquaporin4Polarization:this.aquaporin4Polarization,csfCoupling:this.csfCoupling}};}
  public validateCheckpoint(input:unknown):ReturnType<GlymphaticEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());compatibleConfig(cp.config,this.config);
    checkpointRange([cp.config.awakeClearanceRate,cp.config.sleepClearanceRate]);
    if(cp.config.interstitialExpansionFactor<=0)throw new Error('Invalid glymphatic configuration');
    const s=cp.runtime;checkpointRange([s.wasteLevelUnits,s.totalWasteFlushed,s.peakWasteRecorded]);
    checkpointRange([s.aquaporin4Polarization,s.csfCoupling],0,1);
    if(s.peakWasteRecorded<s.wasteLevelUnits)throw new Error('Invalid glymphatic peak history');return cp;
  }
  public importCheckpoint(input:unknown):void{
    const s=this.validateCheckpoint(input).runtime;
    this.isSleeping=s.isSleeping;this.wasteLevelUnits=s.wasteLevelUnits;this.totalWasteFlushed=s.totalWasteFlushed;
    this.peakWasteRecorded=s.peakWasteRecorded;this.aquaporin4Polarization=s.aquaporin4Polarization;this.csfCoupling=s.csfCoupling;
  }

  public reset(): void {
    this.isSleeping = false;
    this.wasteLevelUnits = 0;
    this.totalWasteFlushed = 0;
    this.peakWasteRecorded = 0;
    this.aquaporin4Polarization = 1.0;
    this.csfCoupling = 1.0;
  }
}
