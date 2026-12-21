/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 6: NMDAReceptor — হেবিয়ান কো-ইনসিডেন্স ডিটেক্টর ও ম্যাগনেসিয়াম ব্লক ইঞ্জিন
 * 
 * প্রধান মেকানিজম:
 *   ১. রেস্টিং পটেনশিয়ালে (-৭০ mV) বহিঃস্থ Mg²⁺ আয়ন চ্যানেলের রন্ধ্র আটকে রাখে।
 *   ২. পোস্ট-সিন্যাপ্টিক মেমব্রেন ডিপোলারাইজড হলে (>-৩০ mV) ধনাত্মক বিকর্ষণে Mg²⁺ অপসারিত হয়।
 *   ৩. প্রি-সিন্যাপ্টিক গ্লুটামেট নিঃসরণ এবং পোস্ট-সিন্যাপ্টিক ডিপোলারাইজেশন যখন একই সাথে ঘটে,
 *      তখনই কেবল বিপুল পরিমাণে Ca²⁺ আয়ন পোস্ট-সিন্যাপ্টিক স্পাইনে প্রবেশ করে।
 */

export interface NMDAReceptorConfig {
  maxConductanceUs: number;         // প্রমিত: 0.25 μS
  extracellularMgMm: number;        // প্রমিত: 1.2 mM
  reversalPotentialMv: number;      // প্রমিত: 0.0 mV
  calciumFraction: number;          // প্রমিত: 0.12 (মোট কারেন্টের ১২% ক্যালসিয়াম)
  decayTimeConstantMs: number;      // প্রমিত: 80.0 ms (ধীর গতির NMDA রিকভারি)
}

export interface NMDAReceptorState {
  openFraction: number;             // s (0 থেকে 1)
  magnesiumBlockFraction: number;   // B(V): 0 (সম্পূর্ণ ব্লক) থেকে 1 (সম্পূর্ণ উন্মুক্ত)
  totalCurrentNa: number;           // nA
  calciumCurrentNa: number;         // nA
  isCoincidenceDetected: boolean;   // প্রি ও পোস্ট একসাথে সক্রিয় কি না
}

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class NMDAReceptor {
  public exportCheckpoint(){return {schema:'oi.edge-nmda.v1' as const,config:{...this.config},
    runtime:{openFraction:this.openFraction,totalCurrentNa:this.totalCurrentNa,calciumCurrentNa:this.calciumCurrentNa}};}
  public validateCheckpoint(input:unknown):ReturnType<NMDAReceptor['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.openFraction],0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);this.openFraction=cp.runtime.openFraction;
    this.totalCurrentNa=cp.runtime.totalCurrentNa;this.calciumCurrentNa=cp.runtime.calciumCurrentNa;
  }
  private config: NMDAReceptorConfig;
  private openFraction: number = 0; // s_NMDA
  private totalCurrentNa: number = 0;
  private calciumCurrentNa: number = 0;

  constructor(customConfig?: Partial<NMDAReceptorConfig>) {
    this.config = {
      maxConductanceUs: 0.25,
      extracellularMgMm: 1.2,
      reversalPotentialMv: 0.0,
      calciumFraction: 0.12,
      decayTimeConstantMs: 80.0,
      ...customConfig,
    };
  }

  /**
   * Jahr & Stevens (1990) সমীকরণ অনুযায়ী ভোল্টেজ সাপেক্ষে Mg²⁺ ব্লকেজ B(V) নির্ণয়:
   * B(V) = 1 / (1 + ([Mg²⁺]o / 3.57) * exp(-0.062 * V))
   */
  public calculateMagnesiumBlock(postsynapticVm: number): number {
    const mg = this.config.extracellularMgMm;
    const exponent = -0.062 * postsynapticVm;
    const denominator = 1.0 + (mg / 3.57) * Math.exp(exponent);
    return 1.0 / denominator;
  }

  /**
   * এক টাইম স্টেপ dt (ms)-এ NMDA রিসেপ্টর স্টেট আপডেট
   * 
   * @param postsynapticVm পোস্ট-সিন্যাপ্টিক মেমব্রেন বিভব (mV)
   * @param cleftGlutamateMm সিন্যাপ্টিক ক্লেফটে গ্লুটামেট ঘনত্ব (mM)
   * @param dtMs সময় ব্যবধান (ms)
   */
  public step(
    postsynapticVm: number,
    cleftGlutamateMm: number,
    dtMs: number
  ): NMDAReceptorState {
    // ১. গ্লুটামেট বাইন্ডিং ও ওপেনিং কাইনেটিক্স
    // ds/dt = α * [Glu] * (1 - s) - (s / τ_decay)
    const alpha = 2.0; // mM^-1 ms^-1
    const ds = (alpha * cleftGlutamateMm * (1.0 - this.openFraction) - (this.openFraction / this.config.decayTimeConstantMs)) * dtMs;
    this.openFraction = Math.max(0, Math.min(1.0, this.openFraction + ds));

    // ২. ম্যাগনেসিয়াম আনব্লক ফ্যাক্টর B(V)
    const bVoltage = this.calculateMagnesiumBlock(postsynapticVm);

    // ৩. নেট NMDA কারেন্ট ও ক্যালসিয়াম ফ্র্যাকশন
    // I_NMDA = g_NMDA * B(V) * s * (V - E_rev)
    const drivingForce = postsynapticVm - this.config.reversalPotentialMv;
    this.totalCurrentNa = this.config.maxConductanceUs * bVoltage * this.openFraction * drivingForce;
    this.calciumCurrentNa = this.totalCurrentNa * this.config.calciumFraction;

    const isCoincidenceDetected = this.openFraction > 0.1 && bVoltage > 0.4;

    return {
      openFraction: this.openFraction,
      magnesiumBlockFraction: bVoltage,
      totalCurrentNa: this.totalCurrentNa,
      calciumCurrentNa: this.calciumCurrentNa,
      isCoincidenceDetected,
    };
  }

  public getCalciumCurrent(): number {
    return this.calciumCurrentNa;
  }

  public getTotalCurrent(): number {
    return this.totalCurrentNa;
  }

  public reset(): void {
    this.openFraction = 0;
    this.totalCurrentNa = 0;
    this.calciumCurrentNa = 0;
  }
}
