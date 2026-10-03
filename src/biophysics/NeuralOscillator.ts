/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 11: NeuralOscillator — ব্রেন ওয়েভ ও নিউরাল অসিলেশন ইঞ্জিন (Gamma, Theta, Delta)
 * 
 * বায়োলজিক্যাল মেকানিজম:
 *   ১. PING (Pyramidal-Interneuron Network Gamma):
 *      - পিরামিডাল এক্সাইট্যাটরি নিউরন ও পারভালবুমিন (PV+) ফাস্ট-স্পাইকিং ইন্টারনিউরনের পারস্পরিক ফিডব্যাক।
 *      - PV+ ইন্টারনিউরন প্রতি ২৫ ms পর পর শক্তিশালী IPSP ইনহিবিশন ছুড়ে দেয়, যা ৪০ Hz গামা ওয়েভ (30-80 Hz) তৈরি করে।
 *   ২. থিটা অসিলেশন (Theta 4-8 Hz):
 *      - মিডিয়াল সেপ্টাল পেসমেকার দ্বারা হিপোক্যাম্পাসে ছন্দোময় ড্রাইভ।
 *   ৩. Theta-Gamma Phase-Amplitude Coupling (PAC):
 *      - ধীর থিটা ওয়েভের চূড়ায় দ্রুত গামা ওয়েভের বিস্তার বৃদ্ধি পায় (ওয়ার্কিং মেমরির জৈবিক ভিত্তি)।
 *   ৪. শার্প-ওয়েভ রিপল (SWR 150-250 Hz) ও স্লিপ ডেল্টা ওয়েভ (0.5-4 Hz):
 *      - ঘুমের সময় মেমরি কর্টেক্সে স্থায়ী কনসোলিডেশনের জন্য উচ্চ ফ্রিকোয়েন্সি রিপ্লে।
 */

export interface OscillatorState {
  timeMs: number;
  localFieldPotentialMv: number; // LFP সংকেত
  gammaPower: number;            // 40 Hz অসিলেশন তীব্রতা (0 - 1)
  thetaPower: number;            // 6 Hz অসিলেশন তীব্রতা (0 - 1)
  thetaPhaseRad: number;         // 0 to 2*PI
  isPingSynchronized: boolean;   // PV+ সিনক্রোনি
  pyramidalActivity: number;     // 0 to 1
  interneuronActivity: number;   // 0 to 1
  currentBand: 'Gamma (40Hz)' | 'Theta (6Hz)' | 'Delta (2Hz)' | 'SWR (200Hz)';
}

export class NeuralOscillator {
  private timeMs: number = 0;

  // PING মডেল পপুলেশন ভেরিয়েবলস (Wilson-Cowan / PING dynamics)
  private ePop: number = 0.2; // পিরামিডাল জনসংখ্যা সক্রিয়তা (0 - 1)
  private iPop: number = 0.1; // PV+ ইন্টারনিউরন জনসংখ্যা সক্রিয়তা (0 - 1)

  // স্থানীয় ফিল্ড পটেনশিয়াল (LFP)
  private lfpMv: number = 0;

  // মোড নির্বাচন: 'active' (জাগ্রত মনোযোগ = গামা), 'exploration' (অনুসন্ধান = থিটা), 'slowWaveSleep' (ঘুম = ডেল্টা)
  private mode: 'active' | 'exploration' | 'slowWaveSleep' = 'active';

  constructor() {
    this.reset();
  }

  public setMode(mode: 'active' | 'exploration' | 'slowWaveSleep'): void {
    this.mode = mode;
  }

  /**
   * মিলি-সেকেন্ড ভিত্তিক টাইম স্টেপ সমাধান
   * @param dt টাইম স্টেপ (ms)
   * @param externalExcitatoryDrive বহিঃস্থ উদ্দীপনা ড্রাইভ (0 থেকে 2.0)
   */
  public step(dt: number, externalExcitatoryDrive: number = 1.0): OscillatorState {
    const tSec = this.timeMs / 1000.0;

    // ১. থিটা পেসমেকার ড্রাইভ (৬ Hz):
    // T_theta = 1000 / 6 = 166.7 ms
    const thetaFreq = 6.0; // Hz
    const thetaPhase = (2.0 * Math.PI * thetaFreq * tSec) % (2.0 * Math.PI);
    const thetaOscillation = (Math.sin(thetaPhase) + 1.0) * 0.5; // 0 to 1

    // ২. ডেল্টা ওয়েভ ড্রাইভ (২ Hz - ঘুমের সময় কার্যকর):
    const deltaFreq = 2.0; // Hz
    const deltaOscillation = Math.sin(2.0 * Math.PI * deltaFreq * tSec);

    // ৩. PING (Pyramidal-Interneuron Network Gamma 40 Hz):
    // de/dt = (-e + S(w_ee*e - w_ei*i + drive)) / tau_e
    // di/dt = (-i + S(w_ie*e - w_ii*i)) / tau_i
    // tau_e = 8 ms, tau_i = 10 ms (PV+ ফাস্ট-স্পাইকিং গতি)
    const tauE = 8.0;
    const tauI = 10.0;

    const wEE = 1.8;
    const wEI = 2.2; // শক্তিশালী ইন্টারনিউরন ফিডব্যাক ইনহিবিশন
    const wIE = 2.4; // পিরামিডাল কোষে ইন্টারনিউরন স্টিমুলেশন
    const wII = 0.5;

    // থিটা-গামা ফেজ কাপলিং (PAC): থিটা ক্রেস্টে গামা ড্রাইভ সর্বোচ্চ
    const pacGain = this.mode === 'exploration' ? (0.6 + 0.8 * thetaOscillation) : 1.0;
    const totalDrive = externalExcitatoryDrive * pacGain;

    // সিগময়েড এক্টিভেশন ফাংশন
    const sigmoid = (x: number) => 1.0 / (1.0 + Math.exp(-x));

    const de = (-this.ePop + sigmoid(wEE * this.ePop - wEI * this.iPop + totalDrive - 1.2)) / tauE;
    const di = (-this.iPop + sigmoid(wIE * this.ePop - wII * this.iPop - 1.0)) / tauI;

    this.ePop = Math.max(0, Math.min(1.0, this.ePop + de * dt));
    this.iPop = Math.max(0, Math.min(1.0, this.iPop + di * dt));

    // ৪. লোকাল ফিল্ড পটেনশিয়াল (LFP) সমন্বয়:
    // পিরামিডাল এপিএসপি এবং ডেনড্রাইটিক কারেন্ট থেকে LFP উৎপন্ন হয়
    if (this.mode === 'active') {
      // ৪০ Hz গামা ডমিন্যান্ট
      this.lfpMv = (this.ePop - this.iPop) * 1.5 + 0.3 * Math.sin(2.0 * Math.PI * 40.0 * tSec);
    } else if (this.mode === 'exploration') {
      // থিটা-নেস্টেড গামা (PAC)
      this.lfpMv = (thetaOscillation - 0.5) * 1.8 + (this.ePop - this.iPop) * thetaOscillation * 1.2;
    } else {
      // গভীর ঘুম ডেল্টা ও শার্প-ওয়েভ রিপল (SWR)
      const ripple = (Math.sin(2.0 * Math.PI * 180.0 * tSec) * (Math.random() > 0.85 ? 1.5 : 0.05));
      this.lfpMv = deltaOscillation * 2.2 + ripple;
    }

    this.timeMs += dt;

    let currentBand: 'Gamma (40Hz)' | 'Theta (6Hz)' | 'Delta (2Hz)' | 'SWR (200Hz)' = 'Gamma (40Hz)';
    if (this.mode === 'exploration') currentBand = 'Theta (6Hz)';
    else if (this.mode === 'slowWaveSleep') currentBand = 'Delta (2Hz)';

    return {
      timeMs: this.timeMs,
      localFieldPotentialMv: this.lfpMv,
      gammaPower: Math.min(1.0, this.ePop * 1.4),
      thetaPower: thetaOscillation,
      thetaPhaseRad: thetaPhase,
      isPingSynchronized: this.iPop > 0.3 && this.ePop > 0.3,
      pyramidalActivity: this.ePop,
      interneuronActivity: this.iPop,
      currentBand,
    };
  }

  public getTime(): number {
    return this.timeMs;
  }

  public reset(): void {
    this.timeMs = 0;
    this.ePop = 0.2;
    this.iPop = 0.1;
    this.lfpMv = 0;
  }
}
