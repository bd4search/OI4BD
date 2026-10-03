/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 3: AxonTract — সম্পূর্ণ অ্যাক্সন নার্ভ ট্র‍্যাক্ট ও সল্টেটরি কন্ডাকশন ইঞ্জিন
 * 
 * অ্যাক্সন হিলক হতে অ্যাক্সন টার্মিনাল পর্যন্ত একাধিক স্থানিক সেগমেন্টের চেইন।
 * কেবল সমীকরণ (Cable Equation) অনুযায়ী সংলগ্ন সেগমেন্টের মধ্যে অক্ষীয় কারেন্ট (Axial Current)
 * পরিবহন এবং র‌্যানভিয়ারের পর্বে দ্রুত লাফিয়ে সিগন্যাল সঞ্চালন (Saltatory Conduction)।
 */

import { AxonSegment, type AxonSegmentState, type SegmentType } from './AxonSegment';

export interface AxonTractConfig {
  /** অক্ষীয় সাইটোপ্লাজমিক রোধ R_a (MΩ) - প্রমিত: 15.0 MΩ */
  axialResistanceMohm: number;
  /** মোট নোডের সংখ্যা (যেমন ৫টি Node of Ranvier) */
  numNodes: number;
  /** প্রতিটি নোডের মাঝে ইন্টারনোড সেগমেন্ট সংখ্যা */
  internodesPerNode: number;
  /** মায়েলিনেশন সক্রিয় কি না */
  isMyelinated: boolean;
}

export interface AxonTractState {
  timeMs: number;
  isMyelinated: boolean;
  totalLengthMicrons: number;
  segments: AxonSegmentState[];
  nodeVoltages: { nodeId: number; positionMicrons: number; voltage: number }[];
  transmissionVelocityMetersPerSec?: number;
}

export class AxonTract {
  private config: AxonTractConfig;
  private segments: AxonSegment[] = [];
  private timeMs: number = 0;
  private hillockInjectedCurrentNa: number = 0;
  private terminalVoltage: number = -65.0;
  private spikeQueue: { arrivalTimeMs: number }[] = [];
  private lastEnqueuedTimeMs: number = -999;

  constructor(customConfig?: Partial<AxonTractConfig>) {
    this.config = {
      axialResistanceMohm: 15.0,
      numNodes: 5,
      internodesPerNode: 2,
      isMyelinated: true,
      ...customConfig,
    };

    this.buildTract();
  }

  /**
   * জ্যামিতিক অ্যাক্সন ট্র‍্যাক্ট গঠন
   */
  private buildTract(): void {
    this.segments = [];
    let currentPosition = 0;
    let segmentId = 0;

    const segmentLengthMicrons = 50.0;

    for (let nodeIdx = 0; nodeIdx < this.config.numNodes; nodeIdx++) {
      // ১. Node of Ranvier (বা unmyelinated সক্রিয় নোড)
      this.segments.push(
        new AxonSegment({
          id: segmentId++,
          type: 'NodeOfRanvier',
          positionMicrons: currentPosition,
          Cm_nF: 1.0,
          gL_uS: 0.3,
          EL_mV: -54.4,
          Vrest_mV: -65.0,
          gNa_uS: 120.0,
          gK_uS: 36.0,
        })
      );
      currentPosition += segmentLengthMicrons;

      // ২. ইন্টারনোড অঞ্চল (যদি এটি শেষ নোড না হয়)
      if (nodeIdx < this.config.numNodes - 1) {
        for (let internodeIdx = 0; internodeIdx < this.config.internodesPerNode; internodeIdx++) {
          if (this.config.isMyelinated) {
            // মায়েলিনেটেড ইন্টারনোড: ৫০ গুণ কম ক্যাপাসিট্যান্স, উচ্চ রোধ, কোনো Na/K চ্যানেল নেই
            this.segments.push(
              new AxonSegment({
                id: segmentId++,
                type: 'MyelinatedInternode',
                positionMicrons: currentPosition,
                Cm_nF: 0.02,   // 0.02 nF (অতিদ্রুত চার্জিং)
                gL_uS: 0.005,  // 0.005 μS (উচ্চ ইনসুলেশন)
                EL_mV: -65.0,
                Vrest_mV: -65.0,
              })
            );
          } else {
            // মায়েলিনহীন ট্র‍্যাক্ট: অবিচ্ছিন্ন উচ্চ ক্যাপাসিট্যান্স ও লিক
            this.segments.push(
              new AxonSegment({
                id: segmentId++,
                type: 'NodeOfRanvier', // মায়েলিনহীন অবস্থায় প্রতিটি অংশেই চ্যানেল সক্রিয়
                positionMicrons: currentPosition,
                Cm_nF: 1.0,
                gL_uS: 0.3,
                EL_mV: -54.4,
                Vrest_mV: -65.0,
                gNa_uS: 60.0,
                gK_uS: 18.0,
              })
            );
          }
          currentPosition += segmentLengthMicrons;
        }
      }
    }
  }

  /**
   * অ্যাক্সন হিলকে (প্রথম সেগমেন্টে) কারেন্ট স্টিমুলাস ইনজেক্ট করা
   */
  public injectHillockCurrent(currentNa: number): void {
    this.hillockInjectedCurrentNa = currentNa;
  }

  /**
   * পুরো নার্ভ ট্র‍্যাক্ট boyunca এক টাইম স্টেপ dt (ms) পরিবহন সিমুলেশন
   */
  public step(dt: number): void {
    const N = this.segments.length;
    if (N === 0) return;

    // বর্তমান ভোল্টেজ স্ন্যাপশট
    const voltages = this.segments.map((s) => s.getVoltage());
    const axialCurrents = new Array<number>(N).fill(0);
    const Ra = this.config.axialResistanceMohm;

    // অক্ষীয় কারেন্ট (Axial Current Diffusion) গণনা:
    // I_axial,i = (V_{i-1} - V_i)/Ra + (V_{i+1} - V_i)/Ra
    for (let i = 0; i < N; i++) {
      let currentFromLeft = 0;
      let currentFromRight = 0;

      if (i > 0) {
        currentFromLeft = (voltages[i - 1] - voltages[i]) / Ra;
      }
      if (i < N - 1) {
        currentFromRight = (voltages[i + 1] - voltages[i]) / Ra;
      }

      axialCurrents[i] = currentFromLeft + currentFromRight;
    }

    // প্রতিটি সেগমেন্ট আপডেট করা
    for (let i = 0; i < N; i++) {
      const inj = i === 0 ? this.hillockInjectedCurrentNa : 0;
      this.segments[i].step(dt, axialCurrents[i], inj);
    }

    // টার্মিনাল স্পাইক রিলিজ ডায়নামিক্স
    let hasTerminalSpike = false;
    for (let i = this.spikeQueue.length - 1; i >= 0; i--) {
      const sp = this.spikeQueue[i];
      if (this.timeMs >= sp.arrivalTimeMs && this.timeMs <= sp.arrivalTimeMs + 1.2) {
        hasTerminalSpike = true;
      } else if (this.timeMs > sp.arrivalTimeMs + 1.2) {
        this.spikeQueue.splice(i, 1);
      }
    }
    this.terminalVoltage = hasTerminalSpike ? 35.0 : -65.0;

    this.timeMs += dt;
  }

  public getSegments(): AxonSegment[] {
    return this.segments;
  }

  public getNodeSegments(): AxonSegment[] {
    return this.segments.filter((s) => s.type === 'NodeOfRanvier');
  }

  public getTime(): number {
    return this.timeMs;
  }

  public getState(): AxonTractState {
    const segmentStates = this.segments.map((s) => s.getState());
    const nodeVoltages = this.segments
      .filter((s) => s.type === 'NodeOfRanvier')
      .map((s) => ({
        nodeId: s.id,
        positionMicrons: s.positionMicrons,
        voltage: s.getVoltage(),
      }));

    const totalLengthMicrons = this.segments.length > 0
      ? this.segments[this.segments.length - 1].positionMicrons
      : 0;

    return {
      timeMs: this.timeMs,
      isMyelinated: this.config.isMyelinated,
      totalLengthMicrons,
      segments: segmentStates,
      nodeVoltages,
    };
  }

  public getTerminalVoltage(): number {
    const segV = this.segments.length > 0 ? this.segments[this.segments.length - 1].getVoltage() : -65.0;
    return Math.max(this.terminalVoltage, segV);
  }

  public driveFromSomaVoltage(somaVm: number): void {
    if (this.segments.length === 0) return;
    const hillockVm = this.segments[0].getVoltage();
    // অক্ষীয় প্রবাহ: I_hillock = (V_soma - V_hillock) / R_axial (যখন সোমা ডিপোলারাইজড)
    if (somaVm > -45.0) {
      const driveCurrentNa = (somaVm - hillockVm) / this.config.axialResistanceMohm;
      this.hillockInjectedCurrentNa = Math.max(0, driveCurrentNa * 4.0); // স্পাইক প্রোপাগেশন ট্রिগার
    } else {
      this.hillockInjectedCurrentNa = 0;
    }

    // সল্টেটরি সিগন্যাল সঞ্চালন ও টার্মিনালে পৌঁছানোর লেটেন্সি
    if (somaVm > 0.0 && this.timeMs - this.lastEnqueuedTimeMs > 2.0) {
      this.lastEnqueuedTimeMs = this.timeMs;
      const latency = this.config.isMyelinated ? 1.5 : 4.5;
      this.spikeQueue.push({ arrivalTimeMs: this.timeMs + latency });
    }
  }

  public reset(): void {
    this.timeMs = 0;
    this.hillockInjectedCurrentNa = 0;
    this.terminalVoltage = -65.0;
    this.spikeQueue = [];
    this.lastEnqueuedTimeMs = -999;
    this.segments.forEach((s) => s.reset());
  }
}
