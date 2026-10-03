/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 2: Voltage-Gated Ion Channels (Na+, K+) Engine
 * 
 * হজকিন-হাক্সলি (Hodgkin-Huxley) বায়োফিজিক্যাল গেটিং ভেরিয়েবলস:
 *   - সোডিয়াম চ্যানেল (Na_v): m (অ্যাক্টিভেশন - ৩টি সাবইউনিট), h (ইনঅ্যাক্টিভেশন)
 *   - পটাশিয়াম চ্যানেল (K_v): n (অ্যাক্টিভেশন - ৪টি সাবইউনিট)
 */

export interface IonGatesParams {
  /** সোডিয়াম রিভার্সাল পটেনশিয়াল E_Na (mV) - প্রমিত: +50.0 mV */
  ENa: number;
  /** সর্বোচ্চ সোডিয়াম পরিবাহিতা g_Na (μS) - প্রমিত: 120.0 μS */
  gNa: number;
  /** পটাশিয়াম রিভার্সাল পটেনশিয়াল E_K (mV) - প্রমিত: -77.0 mV */
  EK: number;
  /** সর্বোচ্চ পটাশিয়াম পরিবাহিতা g_K (μS) - প্রমিত: 36.0 μS */
  gK: number;
}

export interface GateState {
  m: number; // Na+ activation (0 to 1)
  h: number; // Na+ inactivation (0 to 1)
  n: number; // K+ activation (0 to 1)
  ina: number; // Na+ current (nA)
  ik: number;  // K+ current (nA)
  conductanceNa: number; // g_Na * m^3 * h (μS)
  conductanceK: number;  // g_K * n^4 (μS)
}

function safeExpDiv(numerator: number, denominatorArgument: number): number {
  if (Math.abs(denominatorArgument) < 1e-6) {
    // L'Hôpital's rule limit
    return 1.0;
  }
  return numerator / (1.0 - Math.exp(-denominatorArgument));
}

export class IonGates {
  private params: IonGatesParams;

  // গেটিং ভেরিয়েবল (০ থেকে ১)
  private m: number;
  private h: number;
  private n: number;

  constructor(customParams?: Partial<IonGatesParams>, initialVoltage: number = -65.0) {
    this.params = {
      ENa: 50.0,
      gNa: 120.0,
      EK: -77.0,
      gK: 36.0,
      ...customParams,
    };

    // আদি ভোল্টেজে রেস্টিং গেটিং মান নির্ধারণ
    const { mInf, hInf, nInf } = this.calculateSteadyStates(initialVoltage);
    this.m = mInf;
    this.h = hInf;
    this.n = nInf;
  }

  /**
   * ভোল্টেজ সাপেক্ষে সোডিয়াম m-গেটের আলফা রেট সমীকরণ
   */
  public alphaM(v: number): number {
    const x = (v + 40.0) / 10.0;
    if (Math.abs(x) < 1e-5) return 1.0;
    return (0.1 * (v + 40.0)) / (1.0 - Math.exp(-x));
  }

  /**
   * ভোল্টেজ সাপেক্ষে সোডিয়াম m-গেটের বিটা রেট সমীকরণ
   */
  public betaM(v: number): number {
    return 4.0 * Math.exp(-(v + 65.0) / 18.0);
  }

  /**
   * ভোল্টেজ সাপেক্ষে সোডিয়াম h-গেটের আলফা রেট সমীকরণ
   */
  public alphaH(v: number): number {
    return 0.07 * Math.exp(-(v + 65.0) / 20.0);
  }

  /**
   * ভোল্টেজ সাপেক্ষে সোডিয়াম h-গেটের বিটা রেট সমীকরণ
   */
  public betaH(v: number): number {
    return 1.0 / (1.0 + Math.exp(-(v + 35.0) / 10.0));
  }

  /**
   * ভোল্টেজ সাপেক্ষে পটাশিয়াম n-গেটের আলফা রেট সমীকরণ
   */
  public alphaN(v: number): number {
    const x = (v + 55.0) / 10.0;
    if (Math.abs(x) < 1e-5) return 0.1;
    return (0.01 * (v + 55.0)) / (1.0 - Math.exp(-x));
  }

  /**
   * ভোল্টেজ সাপেক্ষে পটাশিয়াম n-গেটের বিটা রেট সমীকরণ
   */
  public betaN(v: number): number {
    return 0.125 * Math.exp(-(v + 65.0) / 80.0);
  }

  /**
   * নির্দিষ্ট ভোল্টেজে গেটগুলোর স্থায়ী সাম্যাবস্থা (steady state values)
   */
  public calculateSteadyStates(v: number): {
    mInf: number;
    hInf: number;
    nInf: number;
    tauM: number;
    tauH: number;
    tauN: number;
  } {
    const am = this.alphaM(v);
    const bm = this.betaM(v);
    const ah = this.alphaH(v);
    const bh = this.betaH(v);
    const an = this.alphaN(v);
    const bn = this.betaN(v);

    const sumM = am + bm;
    const sumH = ah + bh;
    const sumN = an + bn;

    return {
      mInf: am / sumM,
      hInf: ah / sumH,
      nInf: an / sumN,
      tauM: 1.0 / sumM,
      tauH: 1.0 / sumH,
      tauN: 1.0 / sumN,
    };
  }

  /**
   * সময় স্টেপ dt (ms)-এ গেটিং ভেরিয়েবল আপডেট করা
   * @param v বর্তমান মেমব্রেন ভোল্টেজ (mV)
   * @param dt টাইম স্টেপ (ms)
   * @param kineticSpeedFactor মেটাবলিক ফ্যাক্টর (স্বাভাবিক: 1.0, এটিপি ঘাটতিতে < 1.0)
   */
  public step(v: number, dt: number, kineticSpeedFactor: number = 1.0): void {
    const am = this.alphaM(v) * kineticSpeedFactor;
    const bm = this.betaM(v) * kineticSpeedFactor;
    const ah = this.alphaH(v) * kineticSpeedFactor;
    const bh = this.betaH(v) * kineticSpeedFactor;
    const an = this.alphaN(v) * kineticSpeedFactor;
    const bn = this.betaN(v) * kineticSpeedFactor;

    // এক্সপোনেনশিয়াল ইন্টিগ্রেশন (সুপার-স্টেবল নিউমেরিক্যাল মেথড)
    const tauM = 1.0 / (am + bm);
    const mInf = am * tauM;
    this.m = mInf + (this.m - mInf) * Math.exp(-dt / tauM);

    const tauH = 1.0 / (ah + bh);
    const hInf = ah * tauH;
    this.h = hInf + (this.h - hInf) * Math.exp(-dt / tauH);

    const tauN = 1.0 / (an + bn);
    const nInf = an * tauN;
    this.n = nInf + (this.n - nInf) * Math.exp(-dt / tauN);
  }

  /**
   * সক্রিয় সোডিয়াম আয়ন কারেন্ট I_Na গণনা:
   * I_Na = g_Na * m^3 * h * (V - E_Na) (nanoAmps)
   */
  public calculateSodiumCurrent(v: number): number {
    const gNaOpen = this.params.gNa * Math.pow(this.m, 3) * this.h;
    return gNaOpen * (v - this.params.ENa);
  }

  /**
   * সক্রিয় পটাশিয়াম আয়ন কারেন্ট I_K গণনা:
   * I_K = g_K * n^4 * (V - E_K) (nanoAmps)
   */
  public calculatePotassiumCurrent(v: number): number {
    const gKOpen = this.params.gK * Math.pow(this.n, 4);
    return gKOpen * (v - this.params.EK);
  }

  /**
   * বর্তমান সম্পূর্ণ গেটিং স্টেট প্রাপ্তি
   */
  public getState(v: number): GateState {
    const gNaOpen = this.params.gNa * Math.pow(this.m, 3) * this.h;
    const gKOpen = this.params.gK * Math.pow(this.n, 4);
    const ina = gNaOpen * (v - this.params.ENa);
    const ik = gKOpen * (v - this.params.EK);

    return {
      m: this.m,
      h: this.h,
      n: this.n,
      ina,
      ik,
      conductanceNa: gNaOpen,
      conductanceK: gKOpen,
    };
  }

  public reset(restingVoltage: number = -65.0): void {
    const { mInf, hInf, nInf } = this.calculateSteadyStates(restingVoltage);
    this.m = mInf;
    this.h = hInf;
    this.n = nInf;
  }

  public getParams(): IonGatesParams {
    return { ...this.params };
  }
}
