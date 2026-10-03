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
    // ১. ভেসোডাইলেশন হিসাব: স্পাইকিং ও NO বাড়লে রক্তনালীর ব্যাস বৃদ্ধি
    const dilationSignal = localNeuronalActivity * 0.4 + nitricOxideLevel * 0.5;
    const targetDiameter = 6.0 + dilationSignal * 3.5;
    this.capillaryDiameter += (targetDiameter - this.capillaryDiameter) * 0.05 * (dt / 0.1);

    // ২. পোয়েসুলির সূত্র (Poiseuille's Law): প্রবাহ নালীর ব্যাসার্ধের চতুর্থ ঘাতের সমানুপাতিক (r^4)
    const flowMultiplier = Math.pow(this.capillaryDiameter / 6.0, 4);
    this.currentCBF = this.baselineCBF * Math.min(2.5, Math.max(0.7, flowMultiplier));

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

  public reset(): void {
    this.currentCBF = 50.0;
    this.capillaryDiameter = 6.0;
    this.tightJunctionIntegrity = 100.0;
  }
}
