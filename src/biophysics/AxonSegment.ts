/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 3: AxonSegment — বিচ্ছিন্ন স্থানিক অ্যাক্সন কম্পার্টমেন্ট
 * 
 * দুটি স্বতন্ত্র জৈবিক সেগমেন্ট মডেল:
 *   ১. NodeOfRanvier (র‍্যানভিয়ারের পর্ব): উচ্চ ঘনত্বের Naᵥ ও Kᵥ চ্যানেল সমন্বিত সক্রিয় হাব।
 *   ২. MyelinatedInternode (মায়েলিনেটেড ইন্টারনোড): অলিগোডেনড্রোসাইট দ্বারা আবৃত,
 *      ৫০ গুণ কম ক্যাপাসিট্যান্স, ৬০ গুণ বেশি মেমব্রেন রোধ এবং কোনো সক্রিয় চ্যানেল নেই।
 */

import { IonGates, type GateState } from './IonGates';
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export type SegmentType = 'NodeOfRanvier' | 'MyelinatedInternode';

export interface AxonSegmentConfig {
  id: number;
  type: SegmentType;
  positionMicrons: number;
  Cm_nF: number;
  gL_uS: number;
  EL_mV: number;
  Vrest_mV: number;
  gNa_uS?: number;
  gK_uS?: number;
}

export interface AxonSegmentState {
  id: number;
  type: SegmentType;
  positionMicrons: number;
  voltage: number;
  leakCurrent: number;
  sodiumCurrent: number;
  potassiumCurrent: number;
  capacitance: number;
  gates?: GateState;
  isSpiking: boolean;
}

export class AxonSegment {
  public readonly id: number;
  public readonly type: SegmentType;
  public readonly positionMicrons: number;

  private Cm: number;
  private gL: number;
  private EL: number;
  private Vrest: number;
  private V: number;

  private ionGates: IonGates | null = null;

  constructor(config: AxonSegmentConfig) {
    this.id = config.id;
    this.type = config.type;
    this.positionMicrons = config.positionMicrons;
    this.Cm = config.Cm_nF;
    this.gL = config.gL_uS;
    this.EL = config.EL_mV;
    this.Vrest = config.Vrest_mV;
    this.V = this.Vrest;

    if (this.type === 'NodeOfRanvier') {
      this.ionGates = new IonGates(
        {
          ENa: 50.0,
          gNa: config.gNa_uS ?? 120.0,
          EK: -77.0,
          gK: config.gK_uS ?? 36.0,
        },
        this.V
      );
    }
  }

  public getVoltage(): number {
    return this.V;
  }

  /** All dynamic owners of this reduced segment, bound to its physical config. */
  public exportCheckpoint() {
    return {schema:'oi.axon-segment.v1' as const,
      config:{id:this.id,type:this.type,positionMicrons:this.positionMicrons,
        capacitanceNf:this.Cm,leakConductanceUs:this.gL,leakReversalMv:this.EL,restingMv:this.Vrest},
      voltageMv:this.V,gates:this.ionGates?[this.ionGates.exportCheckpoint()]:[]};
  }
  public validateCheckpoint(input:unknown):ReturnType<AxonSegment['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.exportCheckpoint().config);
    checkpointRange([cp.voltageMv],-200,150);
    if(this.ionGates){
      compatibleConfig(cp.gates[0].params,this.ionGates.getParams());
      const staged=new IonGates(this.ionGates.getParams());staged.importCheckpoint(cp.gates[0]);
    }
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    if(this.ionGates)this.ionGates.importCheckpoint(cp.gates[0]);
    this.V=cp.voltageMv;
  }

  public setVoltage(v: number): void {
    if (!Number.isFinite(v)) throw new Error('Axon voltage must be finite');
    this.V = v;
  }

  /** Frozen-gate terms for the coupled solve: uS*mV=nA, nF/ms=uS. */
  public getCableTerms(): { capacitanceNf: number; conductanceUs: number; reversalCurrentNa: number } {
    const gates = this.ionGates?.getState(this.V);
    const gNa = gates?.conductanceNa ?? 0, gK = gates?.conductanceK ?? 0;
    return { capacitanceNf: this.Cm, conductanceUs: this.gL + gNa + gK,
      reversalCurrentNa: this.gL * this.EL + gNa * 50 + gK * -77 };
  }

  public advanceCableGates(dt: number): void { this.ionGates?.step(this.V, dt); }

  public calculateLeakCurrent(v: number = this.V): number {
    return this.gL * (v - this.EL);
  }

  private sanitizeVoltage(v: number): number {
    if (!Number.isFinite(v)) return this.Vrest;
    // Hodgkin-Huxley rate equations are evaluated over a bounded
    // physiological numerical domain to prevent exponential overflow.
    return Math.min(80.0, Math.max(-120.0, v));
  }

  public calculateDerivative(
    v: number,
    axialCurrent: number,
    injectedCurrent: number
  ): number {
    const safeV = this.sanitizeVoltage(v);
    const safeAxialCurrent = Number.isFinite(axialCurrent) ? axialCurrent : 0;
    const safeInjectedCurrent = Number.isFinite(injectedCurrent) ? injectedCurrent : 0;
    const leak = this.calculateLeakCurrent(safeV);

    let iNa = 0;
    let iK = 0;
    if (this.ionGates) {
      iNa = this.ionGates.calculateSodiumCurrent(safeV);
      iK = this.ionGates.calculatePotassiumCurrent(safeV);
    }

    // dV/dt = (I_inj + I_axial - I_leak - I_Na - I_K) / C_m
    const netCurrent = safeInjectedCurrent + safeAxialCurrent - leak - iNa - iK; // nA
    return netCurrent / this.Cm; // mV/ms
  }

  /**
   * একটি নির্দিষ্ট টাইম স্টেপ dt (ms)-এ অক্ষীয় কারেন্টসহ সেগমেন্ট আপডেট (RK4)
   * 
   * @param dt টাইম স্টেপ (ms)
   * @param axialCurrent সংলগ্ন সেগমেন্ট হতে আগত অক্ষীয় কারেন্ট (nA)
   * @param injectedCurrent সরাসরি ইনজেক্টেড কারেন্ট (nA)
   */
  public step(dt: number, axialCurrent: number = 0, injectedCurrent: number = 0): number {
    const maxSubDt = 0.02;
    const subSteps = Math.max(1, Math.ceil(dt / maxSubDt));
    const subDt = dt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      const k1 = this.calculateDerivative(this.V, axialCurrent, injectedCurrent);
      const k2 = this.calculateDerivative(this.V + 0.5 * subDt * k1, axialCurrent, injectedCurrent);
      const k3 = this.calculateDerivative(this.V + 0.5 * subDt * k2, axialCurrent, injectedCurrent);
      const k4 = this.calculateDerivative(this.V + subDt * k3, axialCurrent, injectedCurrent);

      const dV = (subDt / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
      this.V = this.sanitizeVoltage(this.V + (Number.isFinite(dV) ? dV : 0));

      if (this.ionGates) {
        this.ionGates.step(this.V, subDt, 1.0);
      }
    }

    return this.V;
  }

  public getState(): AxonSegmentState {
    const leakCurrent = this.calculateLeakCurrent(this.V);
    const sodiumCurrent = this.ionGates ? this.ionGates.calculateSodiumCurrent(this.V) : 0;
    const potassiumCurrent = this.ionGates ? this.ionGates.calculatePotassiumCurrent(this.V) : 0;
    const gates = this.ionGates ? this.ionGates.getState(this.V) : undefined;

    return {
      id: this.id,
      type: this.type,
      positionMicrons: this.positionMicrons,
      voltage: this.V,
      leakCurrent,
      sodiumCurrent,
      potassiumCurrent,
      capacitance: this.Cm,
      gates,
      isSpiking: this.V > 0,
    };
  }

  public reset(): void {
    this.V = this.Vrest;
    if (this.ionGates) {
      this.ionGates.reset(this.Vrest);
    }
  }
}
