/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 9B: RetrogradeSignaling — পোস্ট-হতে-প্রি রেট্রোগ্রেড সিগন্যালিং ইঞ্জিন
 * 
 * অন্তর্ভুক্ত দুটি মেকানিজম:
 *   ১. এন্ডোক্যানাবিনয়েড (Endocannabinoid - 2-AG / Anandamide):
 *      - তীব্র পোস্ট-সিন্যাপ্টিক ডিপোলারাইজেশন ও Ca²⁺ ইনফ্লাক্সে উৎপন্ন হয়।
 *      - উল্টো পথে প্রি-সিন্যাপ্টিক CB1 রিসেপ্টরে আবদ্ধ হয়ে Ca_v চ্যানেল দমন করে
 *        এবং ক্ষণস্থায়ীভাবে ট্রান্সমিটার নিঃসরণ হার কমিয়ে দেয় (DSI / DSE)।
 *   ২. নাইট্রিক অক্সাইড গ্যাস (Nitric Oxide - NO Gas Retro-Diffusion):
 *      - পোস্ট-সিন্যাপ্টিক nNOS এনজাইম দ্বারা গ্যাস তৈরি হয়ে মেমব্রেন ভেদ করে প্রি-টার্মিনালে প্রবেশ করে।
 *      - সল্যুয়েবল গুয়ানিলাইল সাইক্লেস (sGC) সক্রিয় করে সিন্যাপ্টিক ভেসিকল ফিউশন সক্ষমতা বৃদ্ধি করে।
 */

export interface RetrogradeState {
  endocannabinoidMm: number;    // eCB ঘনত্ব
  nitricOxideNm: number;          // NO গ্যাস ঘনত্ব
  presynapticReleaseModulation: number; // ভেসিকল নিঃসরণ সম্ভাব্যতা গুণক (০.২ থেকে ২.০)
}

import {checkpointTree,checkpointRange} from './checkpointValidation';

export class RetrogradeSignaling {
  public exportCheckpoint(){return {schema:'oi.edge-retrograde.v1' as const,eCbLevelMm:this.eCbLevelMm,noGasLevelNm:this.noGasLevelNm};}
  public validateCheckpoint(input:unknown):ReturnType<RetrogradeSignaling['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange([cp.eCbLevelMm,cp.noGasLevelNm]);return cp;
  }
  public importCheckpoint(input:unknown):void{const cp=this.validateCheckpoint(input);this.eCbLevelMm=cp.eCbLevelMm;this.noGasLevelNm=cp.noGasLevelNm;}
  private eCbLevelMm: number = 0;
  private noGasLevelNm: number = 0;

  /**
   * পোস্ট-সিন্যাপ্টিক Ca²⁺ এবং মেমব্রেন ভোল্টেজের প্রেক্ষিতে রেট্রোগ্রেড মেসেঞ্জার তৈরি
   */
  public generateRetrogradeMessengers(
    postsynapticVm: number,
    postsynapticCalciumUm: number,
    dtMs: number
  ): void {
    // ১. এন্ডোক্যানাবিনয়েড সিন্থেসিস (উচ্চ ডিপোলারাইজেশন > -২০ mV এবং Ca²⁺ > ২.০ μM এ সক্রিয়)
    if (postsynapticVm > -20.0 && postsynapticCalciumUm > 2.0) {
      const eCbRate = (postsynapticCalciumUm / 10.0) * 0.05;
      this.eCbLevelMm += eCbRate * dtMs;
    }

    // ২. নাইট্রিক অক্সাইড (nNOS) গ্যাস সিন্থেসিস (NMDA অ্যাক্টিভেশন ও Ca²⁺-Calmodulin কমপ্লেক্স)
    if (postsynapticCalciumUm > 1.5) {
      const noRate = (postsynapticCalciumUm * 0.8) * 0.02;
      this.noGasLevelNm += noRate * dtMs;
    }

    // ৩. মেটাবলিক ক্লিয়ারেন্স ও ডিফিউশন (eCB ও NO গ্যাস দ্রুত মিলিয়ে যায়)
    this.eCbLevelMm = Math.max(0, this.eCbLevelMm - (this.eCbLevelMm / 40.0) * dtMs);
    this.noGasLevelNm = Math.max(0, this.noGasLevelNm - (this.noGasLevelNm / 25.0) * dtMs);
  }

  /**
   * প্রি-সিন্যাপ্টিক টার্মিনালে ভেসিকল রিলিজ সম্ভাব্যতা মডুলেশন
   * - eCB বৃদ্ধি পেলে রিলিজ সম্ভাবনা কমে (DSE/DSI সাপ্রেশন)
   * - NO গ্যাস বৃদ্ধি পেলে রিলিজ সম্ভাবনা বাড়ে (Retrograde Facilitation)
   */
  public getPresynapticReleaseMultiplier(): number {
    const cb1Suppression = 1.0 / (1.0 + (this.eCbLevelMm * 5.0)); // eCB সাপ্রেশন
    const noFacilitation = 1.0 + Math.min(1.0, this.noGasLevelNm * 0.15); // NO উদ্দীপনা
    const netMultiplier = cb1Suppression * noFacilitation;
    return Math.max(0.15, Math.min(2.0, netMultiplier));
  }

  public getState(): RetrogradeState {
    return {
      endocannabinoidMm: this.eCbLevelMm,
      nitricOxideNm: this.noGasLevelNm,
      presynapticReleaseModulation: this.getPresynapticReleaseMultiplier(),
    };
  }

  public reset(): void {
    this.eCbLevelMm = 0;
    this.noGasLevelNm = 0;
  }
}
