/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 9D: CerebrospinalFluid — এপেনডাইমাল কোষ, ভেন্ট্রিকল ও CSF সঞ্চালন ইঞ্জিন
 * 
 * বায়োলজিক্যাল কার্যাবলী:
 *   ১. এপেনডাইমাল সিলিয়া স্পন্দন দ্বারা মস্তিষ্কের ভেন্ট্রিকল (Lateral, 3rd, 4th) জুড়ে
 *      সেরিব্রোস্পাইনাল ফ্লুইড (CSF) বাল্ক-ফ্লো সঞ্চালন।
 *   ২. মেকানিক্যাল হাইড্রোডাইনামিক শক শোষণ এবং ইন্টারস্টিশিয়াল ফ্লুইড (ISF)-এর সাথে
 *      রাসায়নিক আয়ন সমতা (Electrolyte Sink) বজায় রাখা।
 */

import {checkpointTree, checkpointRange} from './checkpointValidation';

export interface CSFState {
  ventricularPressureMmhg: number; // প্রমিত: ১০ - ১৫ mmHg
  csfFlowRateMlPerMin: number;      // প্রমিত: ০.৩৫ থেকে ০.৫০ ml/min
  ciliaryBeatingFrequencyHz: number; // প্রমিত: ১৬ Hz
  electrolyteSinkCapacity: number;  // অতিরিক্ত আয়ন শোষণের সক্ষমতা
}

export class CerebrospinalFluid {
  private pressureMmhg: number = 12.0;
  private flowRateMlPerMin: number = 0.38;
  private ciliaryBeatingHz: number = 16.0;
  private electrolyteSinkUnits: number = 100.0;

  /**
   * এক টাইম স্টেপ dtMs-এ CSF সঞ্চালন ও বাফারিং
   */
  public step(interstitialStress: number, dtMs: number): CSFState {
    // মেকানিক্যাল শক শোষণ
    if (interstitialStress > 0) {
      this.pressureMmhg = Math.min(22.0, this.pressureMmhg + interstitialStress * 0.1);
    } else {
      this.pressureMmhg = Math.max(10.0, this.pressureMmhg - 0.05 * (dtMs / 100.0));
    }

    // প্রবাহ বৃদ্ধি করে ইন্টারস্টিশিয়াল বর্জ্য ও অতিরিক্ত আয়ন নিষ্কাশন
    this.flowRateMlPerMin = 0.38 * (this.pressureMmhg / 12.0);

    return this.getState();
  }

  public absorbExcessIons(ionAmount: number): number {
    const absorbed = Math.min(ionAmount, this.electrolyteSinkUnits * 0.05);
    this.electrolyteSinkUnits = Math.max(20.0, this.electrolyteSinkUnits - absorbed);
    return absorbed;
  }

  public replenishSink(dtMs: number): void {
    if (this.electrolyteSinkUnits < 100.0) {
      this.electrolyteSinkUnits = Math.min(100.0, this.electrolyteSinkUnits + 0.1 * (dtMs / 100.0));
    }
  }

  public getState(): CSFState {
    return {
      ventricularPressureMmhg: this.pressureMmhg,
      csfFlowRateMlPerMin: this.flowRateMlPerMin,
      ciliaryBeatingFrequencyHz: this.ciliaryBeatingHz,
      electrolyteSinkCapacity: this.electrolyteSinkUnits,
    };
  }

  public exportCheckpoint(){return {schema:'oi.csf.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<CerebrospinalFluid['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint()),s=cp.state;
    checkpointRange([s.ventricularPressureMmhg],10,22);checkpointRange([s.electrolyteSinkCapacity],20,100);
    if(s.ciliaryBeatingFrequencyHz!==16||Math.abs(s.csfFlowRateMlPerMin-.38*s.ventricularPressureMmhg/12)>1e-12)
      throw new Error('Invalid CSF flow/frequency');return cp;
  }
  public importCheckpoint(input:unknown):void{
    const s=this.validateCheckpoint(input).state;
    this.pressureMmhg=s.ventricularPressureMmhg;this.flowRateMlPerMin=s.csfFlowRateMlPerMin;
    this.ciliaryBeatingHz=s.ciliaryBeatingFrequencyHz;this.electrolyteSinkUnits=s.electrolyteSinkCapacity;
  }

  public reset(): void {
    this.pressureMmhg = 12.0;
    this.flowRateMlPerMin = 0.38;
    this.ciliaryBeatingHz = 16.0;
    this.electrolyteSinkUnits = 100.0;
  }
}
