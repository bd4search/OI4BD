/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 4: SynapticJunction — ২০ ন্যানোমিটার কেমিক্যাল সিন্যাপ্স ও Ca²⁺ গেটিং
 * 
 * প্রি-সিন্যাপ্টিক অ্যাক্সন টার্মিনালকে পোস্ট-সিন্যাপ্টিক ডেনড্রাইটিক স্পাইনের সাথে যুক্ত করে।
 * মেকানিজম:
 *   ১. অ্যাকশন পটেনশিয়াল শীর্ষে পৌঁছালে Caᵥ চ্যানেল উন্মুক্ত হয়ে Ca²⁺ ইনফ্লাক্স ঘটায়।
 *   ২. সিন্যাপটোট্যাগমিনে ৪টি Ca²⁺ আয়ন যুক্ত হয়ে ভেসিকল ফিউশন ট্রিগার করে।
 *   ৩. ২০nm সিন্যাপ্টিক ক্লেফটে গ্লুটামেট বা GABA ক্ষরিত হয়।
 *   ৪. পোস্ট-সিন্যাপ্টিক AMPA রিসেপ্টরে বাইন্ড করে EPSP (ডিপোলারাইজেশন)
 *      অথবা GABA-A রিসেপ্টরে বাইন্ড করে IPSP (হাইপারপোলারাইজেশন) উৎপন্ন করে।
 *   ৫. রিয়াপটেক ট্রান্সপোর্টার ১-২ মিলিসেকেন্ডের মধ্যে ক্লেফট ক্লিয়ার করে।
 */

import { CellMembrane } from './CellMembrane';
import { NeurotransmitterPool, type PoolState } from './NeurotransmitterPool';

export type NeurotransmitterType = 'Glutamate' | 'GABA';

export interface SynapseConfig {
  type: NeurotransmitterType;
  cleftWidthNm: number;          // প্রমিত: 20 nm
  gCa_uS: number;                // Caᵥ কন্ডাকট্যান্স (μS) - প্রমিত: 15.0 μS
  ECa_mV: number;                // Ca²⁺ রিভার্সাল বিভব (mV) - প্রমিত: +120.0 mV
  gReceptor_uS: number;          // পোস্ট-সিন্যাপ্টিক রিসেপ্টর কন্ডাকট্যান্স (AMPA: 0.18, GABA: 0.15 μS)
  clearanceTimeConstantMs: number;// ক্লেফট ক্লিয়ারেন্স সময় (ms) - প্রমিত: 1.2 ms
}

export interface SynapseState {
  type: NeurotransmitterType;
  presynapticVoltageMv: number;
  calciumCurrentNa: number;
  intracellularCalciumMicroMolar: number;
  fusionProbability: number;
  cleftTransmitterMm: number;
  receptorOpenFraction: number;
  synapticCurrentNa: number;
  postsynapticVoltageMv: number;
  vesiclePool: PoolState;
  releasedMolecules: number;
}

export class SynapticJunction {
  private config: SynapseConfig;
  private postsynapticSpine: CellMembrane;
  private vesiclePool: NeurotransmitterPool;

  // গতিশীল বায়োকেমিক্যাল স্টেট
  private presynapticVoltage: number = -65.0;
  private mCa: number = 0;              // Ca_v অ্যাক্টিভেশন গেট
  private calciumCurrentNa: number = 0; // I_Ca (nA)
  private calciumConcUm: number = 0.1;  // বেসলাইন 100 nM = 0.1 μM
  private cleftTransmitterMm: number = 0;// ক্লেফটে ট্রান্সমিটার ঘনত্ব (mM)
  private receptorFraction: number = 0; // রিসেপ্টর উন্মুক্ত অনুপাত s (0 থেকে 1)

  // রিসেপ্টর রিভার্সাল বিভব
  private readonly Erev_mV: number;

  constructor(
    type: NeurotransmitterType = 'Glutamate',
    customConfig?: Partial<SynapseConfig>
  ) {
    this.config = {
      type,
      cleftWidthNm: 20.0,
      gCa_uS: 15.0,
      ECa_mV: 120.0,
      gReceptor_uS: type === 'Glutamate' ? 0.18 : 0.15,
      clearanceTimeConstantMs: 1.2,
      ...customConfig,
    };

    // AMPA: Na+/K+ মিক্সড রিভার্সাল 0 mV | GABA-A: Cl- রিভার্সাল -70 mV
    this.Erev_mV = this.config.type === 'Glutamate' ? 0.0 : -70.0;

    // পোস্ট-সিন্যাপ্টিক ডেনড্রাইটিক স্পাইন
    this.postsynapticSpine = new CellMembrane();
    this.vesiclePool = new NeurotransmitterPool();
  }

  /**
   * প্রি-সিন্যাপ্টিক ভোল্টেজ ও এটিপি অবস্থা সাপেক্ষে এক টাইম স্টেপ dt (ms) সিমুলেশন
   * 
   * @param presynapticVm অ্যাক্সন টার্মিনালের তাৎক্ষণিক ভোল্টেজ (mV)
   * @param dt টাইম স্টেপ (ms)
   * @param atpMultiplier এটিপি অনুপাত (0.1 থেকে 1.0)
   */
  public step(presynapticVm: number, dt: number, atpMultiplier: number = 1.0): SynapseState {
    this.presynapticVoltage = presynapticVm;

    // ১. ভোল্টেজ-গেটেড ক্যালসিয়াম চ্যানেল (Ca_v) এক্টিভেশন
    // V_half = -10 mV, k = 6.0 mV
    const mCaInf = 1.0 / (1.0 + Math.exp(-(presynapticVm - (-10.0)) / 6.0));
    const tauCa = 0.6; // ms
    this.mCa = mCaInf + (this.mCa - mCaInf) * Math.exp(-dt / tauCa);

    // ক্যালসিয়াম ইনফ্লাক্স: I_Ca = g_Ca * m_Ca^2 * (V - E_Ca)
    // যখন V > 0 mV, প্রচণ্ড ড্রাইভিং ফোর্সে ক্যালসিয়াম কোষে প্রবেশ করে (ইনওয়ার্ড কারেন্ট = ঋণাত্মক)
    this.calciumCurrentNa = this.config.gCa_uS * Math.pow(this.mCa, 2) * (presynapticVm - this.config.ECa_mV);

    // ২. অ্যাক্টিভ জোনে সাব-মেমব্রেন মাইক্রোডোমেইন [Ca²⁺] ডায়নামিক্স
    // ইনফ্লাক্সে ঘনত্ব বাড়ে এবং পাম্পিং/বাফারিংয়ে স্বাভাবিক ০.১ μM-এ ফিরে যায় (τ = 1.0 ms)
    const caInfluxRate = Math.max(0, -this.calciumCurrentNa) * 0.08; // μM / ms
    const caClearance = (this.calciumConcUm - 0.1) / 1.0;
    this.calciumConcUm += (caInfluxRate - caClearance) * dt;
    this.calciumConcUm = Math.max(0.1, this.calciumConcUm);

    // ৩. ভেসিকল ফিউশন কো-অপারেটিভিটি (সিন্যাপটোট্যাগমিনে ৪টি Ca²⁺ আয়ন)
    // Hill coefficient = 4, K_D = 12.0 μM
    const caRatio = this.calciumConcUm / (this.calciumConcUm + 12.0);
    // এটিপি ঘাটতিতে ফিউশন সক্ষমতা হ্রাস পায়
    const fusionProbability = Math.pow(caRatio, 4) * Math.min(1.0, atpMultiplier * 1.2);

    // ৪. কোয়ান্টাল রিলিজ ও ক্লেফটে ট্রান্সমিটার ব্যাপন (mM)
    let releasedMolecules = 0;
    if (fusionProbability > 0.05) {
      releasedMolecules = this.vesiclePool.triggerRelease(fusionProbability);
    }
    this.vesiclePool.replenish(dt, atpMultiplier);

    // ২০nm ক্লেফটে ট্রান্সমিটার ঘনত্ব বৃদ্ধি (যেমন প্রতি ভেসিকলে ~০.০৮ mM পিক)
    const addedTransmitterMm = (releasedMolecules / 3000) * 0.08;
    this.cleftTransmitterMm += addedTransmitterMm;

    // ক্লেফট ক্লিয়ারেন্স (রিআপটেক ট্রান্সপোর্টার দ্বারা পুনঃশোষণ): τ_clear = 1.2 ms
    const clearRate = this.cleftTransmitterMm / this.config.clearanceTimeConstantMs;
    this.cleftTransmitterMm = Math.max(0, this.cleftTransmitterMm - clearRate * dt);

    // ৫. পোস্ট-সিন্যাপ্টিক রিসেপ্টর বাইন্ডিং ও ওপেনিং ফ্র্যাকশন s
    // ds/dt = α * [NT] * (1 - s) - β * s
    // α = 5.0 mM^-1 ms^-1, β = 0.5 ms^-1
    const alpha = 5.0;
    const beta = 0.5;
    const ds = (alpha * this.cleftTransmitterMm * (1.0 - this.receptorFraction) - beta * this.receptorFraction) * dt;
    this.receptorFraction = Math.max(0, Math.min(1.0, this.receptorFraction + ds));

    // ৬. পোস্ট-সিন্যাপ্টিক সিন্যাপ্টিক কারেন্ট:
    // I_syn = g_receptor * s * (V_post - E_rev)
    const vPost = this.postsynapticSpine.getState().membranePotentialMv;
    const iSyn = this.config.gReceptor_uS * this.receptorFraction * (vPost - this.Erev_mV);

    // ৭. পোস্ট-সিন্যাপ্টিক নিউরনে কারেন্ট প্রয়োগ:
    // মেমব্রেন ডিফারেনশিয়ালে ইনজেক্টেড কারেন্ট = -I_syn
    this.postsynapticSpine.injectCurrent(-iSyn);
    this.postsynapticSpine.step(dt);

    return {
      type: this.config.type,
      presynapticVoltageMv: this.presynapticVoltage,
      calciumCurrentNa: this.calciumCurrentNa,
      intracellularCalciumMicroMolar: this.calciumConcUm,
      fusionProbability,
      cleftTransmitterMm: this.cleftTransmitterMm,
      receptorOpenFraction: this.receptorFraction,
      synapticCurrentNa: iSyn,
      postsynapticVoltageMv: this.postsynapticSpine.getState().membranePotentialMv,
      vesiclePool: this.vesiclePool.getState(),
      releasedMolecules,
    };
  }

  public getState(): SynapseState {
    const vPost = this.postsynapticSpine.getState().membranePotentialMv;
    const iSyn = this.config.gReceptor_uS * this.receptorFraction * (vPost - this.Erev_mV);

    return {
      type: this.config.type,
      presynapticVoltageMv: this.presynapticVoltage,
      calciumCurrentNa: this.calciumCurrentNa,
      intracellularCalciumMicroMolar: this.calciumConcUm,
      fusionProbability: Math.pow(this.calciumConcUm / (this.calciumConcUm + 12.0), 4),
      cleftTransmitterMm: this.cleftTransmitterMm,
      receptorOpenFraction: this.receptorFraction,
      synapticCurrentNa: iSyn,
      postsynapticVoltageMv: vPost,
      vesiclePool: this.vesiclePool.getState(),
      releasedMolecules: 0,
    };
  }

  public getPostsynapticSpine(): CellMembrane {
    return this.postsynapticSpine;
  }

  public getVesiclePool(): NeurotransmitterPool {
    return this.vesiclePool;
  }

  public reset(): void {
    this.presynapticVoltage = -65.0;
    this.mCa = 0;
    this.calciumCurrentNa = 0;
    this.calciumConcUm = 0.1;
    this.cleftTransmitterMm = 0;
    this.receptorFraction = 0;
    this.vesiclePool.reset();
    this.postsynapticSpine.reset();
  }
}
