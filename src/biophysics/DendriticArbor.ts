/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 10: DendriticArbor — মাল্টি-কম্পার্টমেন্ট ডেনড্রাইটিক ক্যাবল ও bAP ইঞ্জিন
 * 
 * পিরামিডাল নিউরনের স্থানিক ৪-কম্পার্টমেন্ট ক্যাবল আর্কিটেকচার:
 *   ১. সোমা (Soma / Axon Hillock): স্পাইক জেনারেটর (উচ্চ ঘনত্বের Naᵥ ও Kᵥ চ্যানেল)।
 *   ২. ব্যাসাল ডেনড্রাইট (Basal Dendrite): প্রক্সিমাল ফিড-ফরোয়ার্ড ইনপুট গ্রাহক।
 *   ৩. এপিক্যাল ট্রাঙ্ক (Apical Trunk): মূল ক্যাবল শ্যাফট (দুর্বল Naᵥ চ্যানেল দিয়ে bAP সঞ্চালন)।
 *   ৪. এপিক্যাল টাফট (Distal Apical Tuft): অ্যাসোসিয়েটিভ ফিডব্যাক, NMDA ও Caᵥ চ্যানেল।
 * 
 * মূল বৈশিষ্ট্য:
 *   - ক্যাবল সমীকরণ (Axial Resistance Diffusion between compartments)
 *   - ব্যাক-প্রোপাগেটিং অ্যাকশন পটেনশিয়াল (bAP): সোমাতে স্পাইক হলে তা উল্টো ডেনড্রাইটে ফিরে গিয়ে
 *     দূরবর্তী সিন্যাপ্সের NMDA রিসেপ্টরের Mg²⁺ ব্লক উন্মুক্ত করে।
 *   - ডেনড্রাইটিক ক্যালসিয়াম স্পাইক (Dendritic Ca²⁺ Plateau Potentials)।
 */

import {checkpointTree,checkpointRange} from './checkpointValidation';
import {PhysicalSignalDelay} from './PhysicalSignalDelay';

export interface DendriticCompartmentState {
  name: 'soma' | 'basal' | 'trunk' | 'tuft';
  voltageMv: number;
  capacitancePf: number;
  calciumConcUm: number;
  synapticInputPa: number;
  isBapActive: boolean;
}

export interface ArborState {
  timeMs: number;
  somaVoltageMv: number;
  basalVoltageMv: number;
  trunkVoltageMv: number;
  tuftVoltageMv: number;
  bapIntensity: number; // 0 to 1
  delayedBapIntensity:number;
  tuftCalciumUm: number;
  dendriticSpikeTriggered: boolean;
  compartments: DendriticCompartmentState[];
}

export class DendriticArbor {
  // কম্পার্টমেন্টের মেমব্রেন ভোল্টেজ (mV)
  private vSoma: number = -65.0;
  private vBasal: number = -65.0;
  private vTrunk: number = -65.0;
  private vTuft: number = -65.0;

  // কম্পার্টমেন্ট ক্যাপাসিট্যান্স (pF)
  private readonly capSoma: number = 100.0;
  private readonly capBasal: number = 40.0;
  private readonly capTrunk: number = 50.0;
  private readonly capTuft: number = 35.0;

  // লিক কন্ডাকট্যান্স (nS) ও রেস্টিং বিভব
  private readonly gLeak: number = 3.0; // nS
  private readonly eLeak: number = -65.0; // mV

  // অক্ষীয় সাইটোপ্লাজমিক রোধ (Axial Resistance MΩ)
  private readonly rAxialSomaBasal: number = 8.0;  // MΩ
  private readonly rAxialSomaTrunk: number = 10.0; // MΩ
  private readonly rAxialTrunkTuft: number = 14.0; // MΩ

  // ডেনড্রাইটিক ক্যালসিয়াম ঘনত্ব (μM)
  private tuftCaUm: number = 0.1;

  // bAP স্টেট
  private bapIntensity: number = 0; // 0 থেকে 1
  private readonly bapDelay:PhysicalSignalDelay;
  private delayedBapIntensity=0;
  private dendriticSpike: boolean = false;
  private timeMs: number = 0;

  constructor(options:{bapDelayMs?:number}={}) {
    // Explicit legacy reference: 3 slots * 0.1ms. Not measured human latency.
    const delay=options.bapDelayMs??.3;
    if(!Number.isFinite(delay)||delay<.02||delay>1000)throw new Error('bAP delay must be in [0.02, 1000] ms');
    this.bapDelay=new PhysicalSignalDelay(delay);
    this.reset();
  }

  /**
   * ক্যাবল সমীকরণ অনুযায়ী এক মিলি-সেকেন্ড বা উপ-মিলি-সেকেন্ড টাইম স্টেপ সমাধান
   * 
   * @param dt টাইম স্টেপ (ms)
   * @param somaDirectDriveMv সোমার প্রধান অ্যাকশন পটেনশিয়াল ভোল্টেজ (যদি সোমা নিজস্ব HH চালায়)
   * @param synBasalPa ব্যাসাল ডেনড্রাইটে সিন্যাপ্টিক কারেন্ট (pA)
   * @param synTuftPa এপিক্যাল টাফটে সিন্যাপ্টিক কারেন্ট (pA)
   */
  public step(
    dt: number,
    somaDirectDriveMv?: number,
    synBasalPa: number = 0,
    synTuftPa: number = 0
  ): ArborState {
    if(!Number.isFinite(dt)||dt<0||!Number.isFinite(this.timeMs+dt)||
      (somaDirectDriveMv!==undefined&&!Number.isFinite(somaDirectDriveMv))||
      !Number.isFinite(synBasalPa)||!Number.isFinite(synTuftPa))throw new Error('Invalid dendritic frame');
    if(dt>100)throw new Error('Bounded dendritic frame must be <=100ms');
    if(dt===0)return this.getState();
    if(this.timeMs+dt===this.timeMs)throw new Error('Unrepresentable dendritic interval');
    const count=Math.ceil(dt/.02),h=dt/count;
    if(this.timeMs+h===this.timeMs)throw new Error('Unrepresentable dendritic integration interval');
    this.bapDelay.assertCapacity(count);
    for(let i=0;i<count;i++)this.advanceInterval(h,somaDirectDriveMv,synBasalPa,synTuftPa);
    return this.getState();
  }

  private advanceInterval(dt:number,somaDirectDriveMv:number|undefined,synBasalPa:number,synTuftPa:number):void {
    // যদি সোমা ভোল্টেজ বাইরে থেকে দেওয়া হয় (যেমন CellMembrane HH solver থেকে)
    if (somaDirectDriveMv !== undefined) {
      this.vSoma = somaDirectDriveMv;
    }

    // ১. ব্যাক-প্রোপাগেটিং অ্যাকশন পটেনশিয়াল (bAP) ট্রিগার:
    // সোমাতে অ্যাকশন পটেনশিয়াল ফায়ার করলে (V_soma > 0 mV) bAP পালস উৎপন্ন হয়
    const startBap=this.vSoma>0?1:this.bapIntensity;
    this.bapIntensity=this.vSoma>0?1:Math.max(0,startBap-dt/2.5);
    // Read at the interval's LEFT edge: never integrate a future arrival early.
    const delayedBap=this.bapDelay.sampleAt(this.timeMs);
    this.delayedBapIntensity=delayedBap;
    this.bapDelay.append(dt,startBap,this.bapIntensity);

    // ২. অক্ষীয় ওমিক কারেন্ট আদান-প্রদান (Axial Currents in pA):
    // I_axial = (V_a - V_b) / R_axial [mV / MΩ = nA = 1000 pA]
    const iBasalToSomaPa = ((this.vBasal - this.vSoma) / this.rAxialSomaBasal) * 1000.0;
    const iTrunkToSomaPa = ((this.vTrunk - this.vSoma) / this.rAxialSomaTrunk) * 1000.0;
    const iTuftToTrunkPa = ((this.vTuft - this.vTrunk) / this.rAxialTrunkTuft) * 1000.0;

    // ৩. ব্যাসাল ডেনড্রাইট মেমব্রেন ডিফারেনশিয়াল:
    // C_m * dV/dt = -g_leak*(V - E_leak) - I_axial + I_syn
    const iLeakBasalPa = this.gLeak * (this.vBasal - this.eLeak);
    const dvBasal = ((-iLeakBasalPa - iBasalToSomaPa + synBasalPa) / this.capBasal) * dt;
    this.vBasal += dvBasal;

    // ৪. এপিক্যাল ট্রাঙ্ক মেমব্রেন ডিফারেনশিয়াল (দুর্বল Naᵥ সক্রিয় কন্ডাকশন + bAP প্রবাহ):
    const bapDriveTrunk = this.bapIntensity * 45.0; // bAP ডিপোলারাইজেশন
    const targetTrunkV = -65.0 + bapDriveTrunk;
    const iLeakTrunkPa = this.gLeak * (this.vTrunk - targetTrunkV);
    const dvTrunk = ((-iLeakTrunkPa - iTrunkToSomaPa + iTuftToTrunkPa) / this.capTrunk) * dt;
    this.vTrunk += dvTrunk;

    // ৫. এপিক্যাল টাফট মেমব্রেন ডিফারেনশিয়াল ও ক্যালসিয়াম স্পাইক:
    // যখন bAP এবং স্থানীয় সিন্যাপ্টিক ইনপুট একসাথে আসে, টাফটে ক্যালসিয়াম স্পাইক ঘটে
    const localTuftDepol = this.vTuft - this.eLeak;
    let caChannelCurrentPa = 0;

    if (this.vTuft > -35.0 || (delayedBap > 0.4 && synTuftPa > 20.0)) {
      // হাই-ভোল্টেজ এক্টিভেটেড Ca_v চ্যানেল খোলা
      caChannelCurrentPa = 80.0; // ইনওয়ার্ড কারেন্ট
      this.dendriticSpike = true;
      this.tuftCaUm = Math.min(15.0, this.tuftCaUm + 0.8 * dt);
    } else {
      this.dendriticSpike = false;
      this.tuftCaUm = Math.max(0.1, this.tuftCaUm - (dt / 15.0) * (this.tuftCaUm - 0.1));
    }

    const bapTuftDrive = delayedBap * 28.0; // দূরবর্তী টাফটে bAP সামান্য ম্লান হয়ে পৌঁছায়
    const iLeakTuftPa = this.gLeak * (this.vTuft - (-65.0 + bapTuftDrive));
    const dvTuft = ((-iLeakTuftPa - iTuftToTrunkPa + synTuftPa + caChannelCurrentPa) / this.capTuft) * dt;
    this.vTuft += dvTuft;

    // সোমা নিজস্ব ডিফারেনশিয়াল (যদি ড্রাইভ না থাকে):
    if (somaDirectDriveMv === undefined) {
      const iLeakSomaPa = this.gLeak * (this.vSoma - this.eLeak);
      const dvSoma = ((-iLeakSomaPa + iBasalToSomaPa + iTrunkToSomaPa) / this.capSoma) * dt;
      this.vSoma += dvSoma;
    }

    this.timeMs += dt;

  }

  /**
   * দূরবর্তী এপিক্যাল টাফটে NMDA রিসেপ্টরের ম্যাগনেসিয়াম আনব্লক ফ্যাক্টর
   * bAP পৌঁছালে টাফট ডিপোলারাইজড হয় এবং Mg2+ আয়ন মুক্ত হয়ে NMDA তীব্র সংবেদনশীল হয়।
   */
  public getNMDAUnblockFactor(): number {
    // 0 থেকে 1 (টাফট ভোল্টেজ সাপেক্ষে)
    return 1.0 / (1.0 + Math.exp(-0.062 * this.vTuft) * (1.2 / 3.57));
  }

  public getSomaVoltage(): number {
    return this.vSoma;
  }

  public getTuftVoltage(): number {
    return this.vTuft;
  }

  public getBasalVoltage(): number {
    return this.vBasal;
  }

  public getTuftCalciumUm(): number {
    return this.tuftCaUm;
  }

  public getState(): ArborState {
    return {
      timeMs: this.timeMs,
      somaVoltageMv: this.vSoma,
      basalVoltageMv: this.vBasal,
      trunkVoltageMv: this.vTrunk,
      tuftVoltageMv: this.vTuft,
      bapIntensity: this.bapIntensity,
      delayedBapIntensity:this.delayedBapIntensity,
      tuftCalciumUm: this.tuftCaUm,
      dendriticSpikeTriggered: this.dendriticSpike,
      compartments: [
        {
          name: 'soma',
          voltageMv: this.vSoma,
          capacitancePf: this.capSoma,
          calciumConcUm: 0.1,
          synapticInputPa: 0,
          isBapActive: this.bapIntensity > 0.5,
        },
        {
          name: 'basal',
          voltageMv: this.vBasal,
          capacitancePf: this.capBasal,
          calciumConcUm: 0.1,
          synapticInputPa: 0,
          isBapActive: false,
        },
        {
          name: 'trunk',
          voltageMv: this.vTrunk,
          capacitancePf: this.capTrunk,
          calciumConcUm: 0.2,
          synapticInputPa: 0,
          isBapActive: this.bapIntensity > 0.2,
        },
        {
          name: 'tuft',
          voltageMv: this.vTuft,
          capacitancePf: this.capTuft,
          calciumConcUm: this.tuftCaUm,
          synapticInputPa: 0,
          isBapActive: this.dendriticSpike,
        },
      ],
    };
  }

  public exportCheckpoint() {
    return {schema:'oi.dendritic-arbor.v2' as const,model:'four-compartment-physical-bap-v2' as const,
      timeMs:this.timeMs,vSoma:this.vSoma,vBasal:this.vBasal,vTrunk:this.vTrunk,vTuft:this.vTuft,
      tuftCaUm:this.tuftCaUm,bapIntensity:this.bapIntensity,delayedBapIntensity:this.delayedBapIntensity,bapDelay:this.bapDelay.exportCheckpoint(),
      dendriticSpike:this.dendriticSpike};
  }
  public validateCheckpoint(input:unknown):ReturnType<DendriticArbor['exportCheckpoint']> {
    const candidate=input as ReturnType<DendriticArbor['exportCheckpoint']>;
    if((input as {schema?:string})?.schema==='oi.dendritic-arbor.v1')throw new Error('Legacy call-indexed bAP queue requires explicit migration; physical timestamps cannot be inferred');
    const delay=this.bapDelay.validateCheckpoint(candidate?.bapDelay);
    const template=this.exportCheckpoint();template.bapDelay=delay;
    const cp=checkpointTree(input,template);
    checkpointRange([cp.timeMs]);checkpointRange([cp.tuftCaUm],.1,15);
    checkpointRange([cp.bapIntensity,cp.delayedBapIntensity],0,1);
    if(cp.bapDelay.timeMs!==cp.timeMs||cp.bapDelay.segments.length&&cp.bapDelay.segments.at(-1)!.endValue!==cp.bapIntensity)throw new Error('Dendritic delay clock/envelope mismatch');
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.timeMs=cp.timeMs;this.vSoma=cp.vSoma;this.vBasal=cp.vBasal;this.vTrunk=cp.vTrunk;this.vTuft=cp.vTuft;
    this.tuftCaUm=cp.tuftCaUm;this.bapIntensity=cp.bapIntensity;this.delayedBapIntensity=cp.delayedBapIntensity;this.bapDelay.importCheckpoint(cp.bapDelay);
    this.dendriticSpike=cp.dendriticSpike;
  }

  public reset(): void {
    this.vSoma = -65.0;
    this.vBasal = -65.0;
    this.vTrunk = -65.0;
    this.vTuft = -65.0;
    this.tuftCaUm = 0.1;
    this.bapIntensity = 0;
    this.bapDelay.reset();this.delayedBapIntensity=0;
    this.dendriticSpike = false;
    this.timeMs = 0;
  }
}
