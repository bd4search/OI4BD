/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 6: PlasticityEngine — হেবিয়ান মেমরি, মিলি-সেকেন্ড STDP, LTP/LTD ও সিন্যাপ্টিক স্কেলিং ইঞ্জিন
 * 
 * ডাটাবেসবিহীন সম্পূর্ণ জৈবিক মেমরি স্টোরেজ:
 *   ১. Spike-Timing Dependent Plasticity (STDP - Bi & Poo 1998):
 *      - প্রি-স্পাইক পোস্টের ১-৪০ ms আগে এলে (Δt > 0) -> Long-Term Potentiation (LTP / কজাল সংযোগ বৃদ্ধি)।
 *      - পোস্ট-স্পাইক প্রির আগে এলে (Δt < 0) -> Long-Term Depression (LTD / অ-কজাল সংযোগ বিলোপ)।
 *   ২. ক্যালসিয়াম-নির্ভর মেমরি একত্রীকরণ (Ca²⁺ / NMDA Signaling):
 *      - উচ্চ Ca²⁺ (> ৫.০ μM) CaMKII সক্রিয় করে ও ওজন w বৃদ্ধি করে।
 *      - মৃদু Ca²⁺ (১.২ - ৪.০ μM) ক্যালসিনিউরিন সক্রিয় করে ও ওজন w হ্রাস করে।
 *   ৩. Homeostatic Synaptic Scaling (Turrigiano Rule):
 *      - নেটওয়ার্কের অতিরিক্ত উত্তেজনা প্রতিরোধে গ্লোবাল ওয়েট স্কেলিং।
 */

import { NMDAReceptor } from './NMDAReceptor';
import {checkpointTree,checkpointRange,checkpointChoice,compatibleConfig} from './checkpointValidation';

export interface PlasticityConfig {
  initialWeight: number;          // প্রমিত: 1.0
  minWeight: number;              // প্রমিত: 0.2
  maxWeight: number;              // প্রমিত: 2.5
  thetaLTP_uM: number;            // LTP থ্রেশহোল্ড (μM) - প্রমিত: 5.0
  thetaLTD_uM: number;            // LTD থ্রেশহোল্ড (μM) - প্রমিত: 1.2
  learningRateLTP: number;        // প্রমিত: 0.04
  learningRateLTD: number;        // প্রমিত: 0.02
  calciumDecayTauMs: number;      // প্রমিত: 20.0 ms
  // STDP প্যারামিটার্স
  stdpA_plus: number;             // LTP বিস্তার A+ (প্রমিত: 0.08)
  stdpA_minus: number;            // LTD বিস্তার A- (প্রমিত: 0.065)
  stdpTau_plusMs: number;         // LTP টাইম কনস্ট্যান্ট τ+ (প্রমিত: 17.0 ms)
  stdpTau_minusMs: number;        // LTD টাইম কনস্ট্যান্ট τ- (প্রমিত: 22.0 ms)
}

export interface PlasticityState {
  synapticWeight: number;         // w (0.2 থেকে 2.5)
  effectiveAmpaConductanceUs: number;
  spineCalciumUm: number;         // [Ca²⁺]_spine (μM)
  lastPlasticityEvent: 'LTP' | 'LTD' | 'Neutral';
  lastDeltaTMs: number;
  totalLTPAccumulated: number;
  totalLTDAccumulated: number;
}

export class PlasticityEngine {
  public exportCheckpoint(){return {schema:'oi.edge-plasticity.v1' as const,config:{...this.config},baselineAmpaUs:this.baselineAmpaUs,
    runtime:{weight:this.weight,spineCalciumUm:this.spineCalciumUm,lastEvent:this.lastEvent,totalLTP:this.totalLTP,totalLTD:this.totalLTD,
      lastPreSpikeTimeMs:this.lastPreSpikeTimeMs,lastPostSpikeTimeMs:this.lastPostSpikeTimeMs,lastDeltaTMs:this.lastDeltaTMs,
      causalLtpProtectionMs:this.causalLtpProtectionMs}};}
  public validateCheckpoint(input:unknown):ReturnType<PlasticityEngine['exportCheckpoint']>{
    const lastEvent=checkpointChoice((input as ReturnType<PlasticityEngine['exportCheckpoint']>)?.runtime?.lastEvent,['LTP','LTD','Neutral']);
    const template=this.exportCheckpoint();template.runtime.lastEvent=lastEvent;
    const cp=checkpointTree(input,template);compatibleConfig(cp.config,this.config);
    if(cp.baselineAmpaUs!==this.baselineAmpaUs)throw new Error('Incompatible AMPA baseline');
    checkpointRange([cp.runtime.weight],this.config.minWeight,this.config.maxWeight);
    checkpointRange([cp.runtime.spineCalciumUm],.1);checkpointRange([cp.runtime.totalLTP,cp.runtime.totalLTD,cp.runtime.causalLtpProtectionMs]);
    return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input).runtime;this.weight=cp.weight;this.spineCalciumUm=cp.spineCalciumUm;this.lastEvent=cp.lastEvent;
    this.totalLTP=cp.totalLTP;this.totalLTD=cp.totalLTD;this.lastPreSpikeTimeMs=cp.lastPreSpikeTimeMs;
    this.lastPostSpikeTimeMs=cp.lastPostSpikeTimeMs;this.lastDeltaTMs=cp.lastDeltaTMs;this.causalLtpProtectionMs=cp.causalLtpProtectionMs;
  }
  private config: PlasticityConfig;
  private weight: number;
  private baselineAmpaUs: number = 0.18; // বেসলাইন AMPA কন্ডাকট্যান্স
  private spineCalciumUm: number = 0.1;  // বেসলাইন 100 nM
  private lastEvent: 'LTP' | 'LTD' | 'Neutral' = 'Neutral';
  private totalLTP: number = 0;
  private totalLTD: number = 0;

  // STDP স্পাইক টাইমিং ট্র্যাকার
  private lastPreSpikeTimeMs: number = -9999;
  private lastPostSpikeTimeMs: number = -9999;
  private lastDeltaTMs: number = 0;
  /** Consolidation window during which a causal STDP LTP trace is protected from immediate LTD. */
  private causalLtpProtectionMs: number = 0;

  constructor(customConfig?: Partial<PlasticityConfig>) {
    this.config = {
      initialWeight: 1.0,
      minWeight: 0.2,
      maxWeight: 2.5,
      thetaLTP_uM: 5.0,
      thetaLTD_uM: 1.2,
      learningRateLTP: 0.04,
      learningRateLTD: 0.02,
      calciumDecayTauMs: 20.0,
      stdpA_plus: 0.10,
      stdpA_minus: 0.065,
      stdpTau_plusMs: 17.0,
      stdpTau_minusMs: 22.0,
      ...customConfig,
    };
    this.weight = this.config.initialWeight;
  }

  /**
   * মিলি-সেকেন্ড সিমেট্রিক/অ্যাসিমেট্রিক STDP প্লাস্টিসিটি প্রয়োগ
   * Δt = t_post - t_pre
   */
  public applySTDP(deltaTMs: number, dopamineMultiplier: number = 1.0): number {
    this.lastDeltaTMs = deltaTMs;
    let dW = 0;

    if (deltaTMs >= 0 && deltaTMs <= 60.0) {
      // Causal Hebbian LTP & Synchronous Pairing: Pre ও Post যুগপৎ ফায়ার করলে সর্বোচ্চ LTP
      const amplitude = this.config.stdpA_plus * Math.max(0.2, dopamineMultiplier);
      dW = amplitude * Math.exp(-deltaTMs / this.config.stdpTau_plusMs);
      const prev = this.weight;
      this.weight = Math.min(this.config.maxWeight, this.weight + dW);
      this.totalLTP += (this.weight - prev);
      this.lastEvent = 'LTP';
      // Keep the causal eligibility trace long enough to survive the brief recurrent
      // reverberation that follows a paired pre->post event. This prevents a later
      // anti-causal echo from erasing the same causal association immediately.
      this.causalLtpProtectionMs = Math.max(this.causalLtpProtectionMs, 60.0);
    } else if (deltaTMs < 0 && deltaTMs >= -60.0) {
      // Anti-causal LTD: Post ফায়ারের পর Pre ফায়ার (কোনো কার্যকারণ নেই, সংযোগ অপ্রয়োজনীয়)
      const amplitude = this.config.stdpA_minus;
      dW = -amplitude * Math.exp(deltaTMs / this.config.stdpTau_minusMs);
      const prev = this.weight;
      this.weight = Math.max(this.config.minWeight, this.weight + dW);
      this.totalLTD += (prev - this.weight);
      this.lastEvent = 'LTD';
    }

    return dW;
  }

  /**
   * প্রি-সিন্যাপ্টিক স্পাইক নিবন্ধন
   */
  public registerPreSpike(timeMs: number, dopamineMultiplier: number = 1.0): number {
    this.lastPreSpikeTimeMs = timeMs;
    const deltaT = this.lastPostSpikeTimeMs - timeMs;
    if (deltaT < 0 && deltaT >= -60.0) {
      // A causal LTP event creates an eligibility/consolidation trace. Ignore a
      // short-lived anti-causal echo while that trace is active; otherwise recurrent
      // feedback can immediately cancel the association we just learned.
      if (this.causalLtpProtectionMs > 0) return 0;
      return this.applySTDP(deltaT, dopamineMultiplier);
    }
    return 0;
  }

  /**
   * পোস্ট-সিন্যাপ্টিক স্পাইক নিবন্ধন
   */
  public registerPostSpike(timeMs: number, dopamineMultiplier: number = 1.0): number {
    this.lastPostSpikeTimeMs = timeMs;
    const deltaT = timeMs - this.lastPreSpikeTimeMs;
    if (deltaT >= 0 && deltaT <= 60.0) {
      return this.applySTDP(deltaT, dopamineMultiplier);
    }
    return 0;
  }

  /**
   * পোস্ট-সিন্যাপ্টিক ডেনড্রাইটিক স্পাইনে ক্যালসিয়াম বৃদ্ধি ও অবিচ্ছিন্ন প্লাস্টিসিটি আপডেট
   * 
   * @param nmdaCalciumCurrentNa NMDA রিসেপ্টর থেকে আগত ইনওয়ার্ড ক্যালসিয়াম কারেন্ট (nA)
   * @param dtMs টাইম স্টেপ (ms)
   */
  public step(nmdaCalciumCurrentNa: number, dtMs: number): PlasticityState {
    this.causalLtpProtectionMs = Math.max(0, this.causalLtpProtectionMs - Math.max(0, dtMs));
    // ১. স্পাইনে ক্যালসিয়াম সঞ্চয় ও বাফারিং
    const influx = Math.max(0, -nmdaCalciumCurrentNa) * 12.0; // μM / ms (স্পাইন ন্যানোডোমেন স্কেল)
    const clearance = (this.spineCalciumUm - 0.1) / this.config.calciumDecayTauMs;
    this.spineCalciumUm += (influx - clearance) * dtMs;
    this.spineCalciumUm = Math.max(0.1, this.spineCalciumUm);

    // ২. অবিচ্ছিন্ন ক্যালসিয়াম থ্রেশহোল্ড প্লাস্টিসিটি
    if (this.spineCalciumUm >= this.config.thetaLTP_uM) {
      const deltaW = this.config.learningRateLTP * (this.spineCalciumUm - this.config.thetaLTP_uM) * (dtMs / 10.0);
      const previousWeight = this.weight;
      this.weight = Math.min(this.config.maxWeight, this.weight + deltaW);
      this.totalLTP += (this.weight - previousWeight);
      this.lastEvent = 'LTP';
    } else if (this.causalLtpProtectionMs <= 0 && this.spineCalciumUm >= this.config.thetaLTD_uM && this.spineCalciumUm < 2.5) {
      const deltaW = this.config.learningRateLTD * (this.spineCalciumUm - this.config.thetaLTD_uM) * (dtMs / 10.0);
      const previousWeight = this.weight;
      this.weight = Math.max(this.config.minWeight, this.weight - deltaW);
      this.totalLTD += (previousWeight - this.weight);
      this.lastEvent = 'LTD';
    }

    return this.getState();
  }

  /**
   * Homeostatic Synaptic Scaling (Turrigiano et al. Rule):
   * নেটওয়ার্কের কোনো নির্দিষ্ট টার্গেট ওজনের সাপেক্ষে গুণিতকীয় নর্মালাইজেশন।
   */
  public applyHomeostaticScaling(targetWeight: number = 1.0, scalingStrength: number = 0.05): void {
    const error = targetWeight - this.weight;
    this.weight = Math.max(
      this.config.minWeight,
      Math.min(this.config.maxWeight, this.weight + error * scalingStrength)
    );
  }

  public getWeight(): number {
    return this.weight;
  }

  public setWeight(w: number): void {
    this.weight = Math.max(this.config.minWeight, Math.min(this.config.maxWeight, w));
  }

  public getEffectiveAmpaConductance(): number {
    return this.baselineAmpaUs * this.weight;
  }

  public getState(): PlasticityState {
    return {
      synapticWeight: this.weight,
      effectiveAmpaConductanceUs: this.getEffectiveAmpaConductance(),
      spineCalciumUm: this.spineCalciumUm,
      lastPlasticityEvent: this.lastEvent,
      lastDeltaTMs: this.lastDeltaTMs,
      totalLTPAccumulated: this.totalLTP,
      totalLTDAccumulated: this.totalLTD,
    };
  }

  public reset(): void {
    this.weight = this.config.initialWeight;
    this.spineCalciumUm = 0.1;
    this.lastEvent = 'Neutral';
    this.totalLTP = 0;
    this.totalLTD = 0;
    this.lastPreSpikeTimeMs = -9999;
    this.lastPostSpikeTimeMs = -9999;
    this.lastDeltaTMs = 0;
    this.causalLtpProtectionMs = 0;
  }
}
