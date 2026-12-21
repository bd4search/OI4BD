/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 18: NeurovascularUnit — ব্লাড-ব্রেন ব্যারিয়ার (BBB) ও নিউরোভাসকুলার কাপলিং (CBF)
 * 
 * উপাদানসমূহ:
 *   ১. মস্তিষ্কের ক্যাপি্লারি এন্ডোথেলিয়াল কোষ ও ক্লডিন-৫ টাইট জাংশন (Claudin-5 Tight Junctions)।
 *   ২. পেরিসাইট (Pericytes) ও ভাস্কুলার বেসমেন্ট মেমব্রেন।
 *   ৩. অ্যাস্ট্রোসাইটিক অ্যান্ড-ফিট (Astrocyte End-feet): রক্তনালীকে পুরোপুরি ঘিরে রাখে।
 *   ৪. নিউরোভাসকুলার কাপলিং (Functional Hyperemia):
 *      - নিউরন যখন অতিরিক্ত ফায়ার করে, তখন নিঃসৃত NO এবং K⁺ রক্তনালীকে প্রসারিত করে (Vasodilation)।
 *      - সেরিব্রাল ব্লাড ফ্লো (CBF) বৃদ্ধি পায় এবং GLUT1 ট্রান্সপোর্টার দিয়ে বেশি গ্লুকোজ ও অক্সিজেন সরবরাহ হয়।
 */

import {checkpointTree, checkpointRange, compatibleConfig} from './checkpointValidation';
export interface NeurovascularState {
  cerebralBloodFlowMlPerMin: number; // স্বাভাবিক: ৫০ মিলি/১০০ গ্রাম/মিনিট
  capillaryDiameterMicrons: number;   // স্বাভাবিক: ৫ হতে ৮ মাইক্রন
  tightJunctionIntegrityPercentage: number; // ৯৯-১০০% (নিরাপদ প্রাচীর)
  glucoseDeliveryRateMm: number;     // রক্ত থেকে কোষে গ্লুকোজ প্রবেশ
  oxygenSaturationPercentage: number;// ৯৫-৯৯%
}

export class NeurovascularUnit {
  private baselineCBF: number = 50.0;
  private currentCBF: number = 50.0;
  private capillaryDiameter: number = 6.0;
  private tightJunctionIntegrity: number = 100.0;

  constructor() {}

  /** Lagged engineering gain relative to this model's baseline, not a
   * measured conversion from ml/100g/min to an individual cell's molecules. */
  public getPerfusionGain(): number { return this.currentCBF / this.baselineCBF; }

  /**
   * নিউরোভাসকুলার রেসপন্স স্টেপ
   * @param localNeuronalActivity স্থানীয় নিউরনের স্পাইকিং তীব্রতা (০ হতে ১)
   * @param nitricOxideLevel নাইট্রিক অক্সাইড ভেসোডাইলেটর ঘনত্ব
   * @param dt সময় স্টেপ (ms)
   */
  public step(
    localNeuronalActivity: number,
    nitricOxideLevel: number = 0.05,
    dt: number = 0.1
  ): NeurovascularState {
    if (![localNeuronalActivity, nitricOxideLevel, dt].every(Number.isFinite) || dt < 0 ||
        localNeuronalActivity < 0 || localNeuronalActivity > 1 || nitricOxideLevel < 0 || nitricOxideLevel > 1) {
      throw new Error('Normalized vascular drives and finite non-negative dt required');
    }
    if (dt === 0) return this.getState();
    // ১. ভেসোডাইলেশন হিসাব: স্পাইকিং ও NO বাড়লে রক্তনালীর ব্যাস বৃদ্ধি
    const dilationSignal = localNeuronalActivity * 0.4 + nitricOxideLevel * 0.5;
    const targetDiameter = 6.0 + dilationSignal * 3.5;
    // Same 5% settling at 0.1 ms, stable at larger controller steps (no diameter overshoot).
    const alpha = -Math.expm1(Math.log1p(-0.05) * dt / 0.1);
    this.capillaryDiameter += (targetDiameter - this.capillaryDiameter) * alpha;

    // ২. পোয়েসুলির সূত্র (Poiseuille's Law): প্রবাহ নালীর ব্যাসার্ধের চতুর্থ ঘাতের সমানুপাতিক (r^4)
    const flowMultiplier = Math.pow(this.capillaryDiameter / 6.0, 4);
    this.currentCBF = this.baselineCBF * Math.min(2.5, Math.max(0.7, flowMultiplier));

    return this.getState();
  }

  /** Read-only derived report, including valid imported historical states. */
  public getState(): NeurovascularState {
    // ৩. গ্লুকোজ ও অক্সিজেন ডেলিভারি
    const glucoseDeliveryRate = (this.currentCBF / 50.0) * 4.5; // স্বাভাবিক ৪.৫ mM গ্লুকোজ
    const oxygenSaturation = Math.min(99.0, 94.0 + (this.currentCBF / 50.0) * 4.0);

    return {
      cerebralBloodFlowMlPerMin: this.currentCBF,
      capillaryDiameterMicrons: this.capillaryDiameter,
      tightJunctionIntegrityPercentage: this.tightJunctionIntegrity,
      glucoseDeliveryRateMm: glucoseDeliveryRate,
      oxygenSaturationPercentage: oxygenSaturation,
    };
  }

  /** Restore persisted vascular dynamics without advancing the simulation. */
  public importState(state: NeurovascularState): void {
    const values = [
      state?.cerebralBloodFlowMlPerMin,
      state?.capillaryDiameterMicrons,
      state?.tightJunctionIntegrityPercentage,
      state?.glucoseDeliveryRateMm,
      state?.oxygenSaturationPercentage,
    ];
    if (!values.every((value) => Number.isFinite(value))) {
      throw new Error('Neurovascular state must contain only finite values.');
    }
    if (state.cerebralBloodFlowMlPerMin <= 0 || state.cerebralBloodFlowMlPerMin > 125) {
      throw new Error('Neurovascular cerebral blood flow must be within (0, 125].');
    }
    if (state.capillaryDiameterMicrons <= 0) {
      throw new Error('Neurovascular capillary diameter must be positive and finite.');
    }
    if (state.tightJunctionIntegrityPercentage < 0 || state.tightJunctionIntegrityPercentage > 100) {
      throw new Error('Neurovascular tight-junction integrity must be within [0, 100].');
    }
    if (state.glucoseDeliveryRateMm < 0 || state.glucoseDeliveryRateMm > 11.25) {
      throw new Error('Neurovascular glucose delivery must be within [0, 11.25].');
    }
    if (state.oxygenSaturationPercentage < 0 || state.oxygenSaturationPercentage > 100) {
      throw new Error('Neurovascular oxygen saturation must be within [0, 100].');
    }

    this.currentCBF = state.cerebralBloodFlowMlPerMin;
    this.capillaryDiameter = state.capillaryDiameterMicrons;
    this.tightJunctionIntegrity = state.tightJunctionIntegrityPercentage;
  }

  public exportCheckpoint(){return {schema:'oi.neurovascular-unit.v1' as const,config:{baselineCBF:this.baselineCBF},
    runtime:{currentCBF:this.currentCBF,capillaryDiameter:this.capillaryDiameter,tightJunctionIntegrity:this.tightJunctionIntegrity}};}
  public validateCheckpoint(input:unknown):ReturnType<NeurovascularUnit['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());compatibleConfig(cp.config,{baselineCBF:this.baselineCBF});
    const s=cp.runtime;checkpointRange([s.currentCBF],0,125);checkpointRange([s.tightJunctionIntegrity],0,100);
    if(cp.config.baselineCBF<=0||s.currentCBF<=0||s.capillaryDiameter<=0)
      throw new Error('Invalid vascular dynamics');return cp;
  }
  public importCheckpoint(input:unknown):void{
    const s=this.validateCheckpoint(input).runtime;this.currentCBF=s.currentCBF;
    this.capillaryDiameter=s.capillaryDiameter;this.tightJunctionIntegrity=s.tightJunctionIntegrity;
  }

  public reset(): void {
    this.currentCBF = 50.0;
    this.capillaryDiameter = 6.0;
    this.tightJunctionIntegrity = 100.0;
  }
}
