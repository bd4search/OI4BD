/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Voltage-gated Na+ and K+ channel kinetics.
 * Reversal potentials can be updated from the cell's live ionic state.
 */

export interface IonGatesParams {
  ENa: number;
  gNa: number;
  EK: number;
  gK: number;
}

export interface GateState {
  m: number;
  h: number;
  n: number;
  ina: number;
  ik: number;
  conductanceNa: number;
  conductanceK: number;
}

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

function relaxGate(gate:number,equilibrium:number,tau:number,dt:number,speed:number):number{
  return equilibrium+(gate-equilibrium)*Math.exp(-(dt/tau)*speed);
}

// Wilbers et al., DataverseNL L5J0SD v3, file 318627, k_human_h1.mod.
// Use the analytic limit at v = threshold for the trap rate.
export type HumanPotassiumGateProfile='wilbers-human-k-h1'|'wilbers-human-k-h1-h2';
function humanPotassiumRates(voltage:number,temperatureCelsius:number,slow:boolean){
  const trap=(v:number,threshold:number,rate:number,slope:number)=>{
    const x=(v-threshold)/slope;
    return rate*slope*(x===0?1:x/-Math.expm1(-x));
  };
  const temperatureFactor=2.3**((temperatureCelsius-34)/10);
  const open=trap(voltage,-29.961798016904638,.018459250585411965,6.590405688881463);
  const close=trap(-voltage,29.961798016904638,.018459250585411965,6.590405688881463);
  // The two-gate source is file 318647, k_human.mod.
  const inactivate=slow?trap(voltage,40.5659148938157,.0016901435659310753,26.773929244740913)
    :trap(voltage,20.386620488986296,.0009968112992653684,25.748310780322146);
  const recover=slow?trap(-voltage,75.93822659307075,.0004968791312639546,.40183382749400054)
    :trap(-voltage,84.16487679230283,.0004388884380488172,6.809126450666186);
  return { nInf:1/(1+Math.exp((-18.406163539758502-voltage)/19.199550273441083)),
    hKInf:1/(1+Math.exp((voltage+(slow?52.61:59.9))/(slow?13.09:10.8))),
    tauN:1/(temperatureFactor*(open+close)),tauHK:1/(temperatureFactor*(inactivate+recover)) };
}

export class IonGates {
  public exportCheckpoint() { return { params: { ...this.params }, m: this.m, h: this.h, n: this.n, ...(this.hK===undefined?{}:{hK:this.hK}), ...(this.hKSlow===undefined?{}:{hKSlow:this.hKSlow}) }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    checkpointRange([cp.m, cp.h, cp.n], 0, 1);
    checkpointRange([cp.params.gNa, cp.params.gK]);
    if(cp.hK!==undefined)checkpointRange([cp.hK],0,1);
    if(cp.hKSlow!==undefined)checkpointRange([cp.hKSlow],0,1);
    this.hK=cp.hK; this.hKSlow=cp.hKSlow;
    this.params = { ...cp.params }; this.m = cp.m; this.h = cp.h; this.n = cp.n;
  }
  private params: IonGatesParams;
  private m: number;
  private h: number;
  private n: number;
  private hK?: number;
  private hKSlow?:number;

  constructor(customParams?: Partial<IonGatesParams>, initialVoltage: number = -65.0, private readonly humanPotassiumTemperatureCelsius?:number,
    private readonly humanPotassiumProfile:HumanPotassiumGateProfile='wilbers-human-k-h1') {
    if(humanPotassiumTemperatureCelsius!==undefined&&!Number.isFinite(humanPotassiumTemperatureCelsius))throw Error('Finite potassium profile temperature required');
    this.params = {
      ENa: 50.0,
      gNa: 120.0,
      EK: -77.0,
      gK: 36.0,
      ...customParams,
    };
    this.setReversalPotentials(this.params.ENa, this.params.EK);
    this.setMaxConductances(this.params.gNa, this.params.gK);

    const { mInf, hInf, nInf, hKInf } = this.calculateSteadyStates(initialVoltage);
    this.m = mInf;
    this.h = hInf;
    this.n = nInf;
    this.hK=hKInf;
    if(this.humanPotassiumProfile==='wilbers-human-k-h1-h2')this.hKSlow=hKInf;
  }

  public alphaM(v: number): number {
    const x = (v + 40.0) / 10.0;
    if (x === 0) return 1.0;
    return x / -Math.expm1(-x);
  }

  public betaM(v: number): number {
    return 4.0 * Math.exp(-(v + 65.0) / 18.0);
  }

  public alphaH(v: number): number {
    return 0.07 * Math.exp(-(v + 65.0) / 20.0);
  }

  public betaH(v: number): number {
    return 1.0 / (1.0 + Math.exp(-(v + 35.0) / 10.0));
  }

  public alphaN(v: number): number {
    const x = (v + 55.0) / 10.0;
    if (x === 0) return 0.1;
    return 0.1 * x / -Math.expm1(-x);
  }

  public betaN(v: number): number {
    return 0.125 * Math.exp(-(v + 65.0) / 80.0);
  }

  public calculateSteadyStates(v: number): {
    mInf: number;
    hInf: number;
    nInf: number;
    tauM: number;
    tauH: number;
    tauN: number;
    hKInf?:number;
    tauHK?:number;
  } {
    if (!Number.isFinite(v)) throw new Error('Channel voltage must be finite');
    const am = this.alphaM(v);
    const bm = this.betaM(v);
    const ah = this.alphaH(v);
    const bh = this.betaH(v);
    const an = this.alphaN(v);
    const bn = this.betaN(v);

    const sumM = am + bm;
    const sumH = ah + bh;
    const sumN = an + bn;
    if (![am, bm, ah, bh, an, bn].every(rate => Number.isFinite(rate) && rate >= 0) ||
        ![sumM, sumH, sumN].every(sum => Number.isFinite(sum) && sum > 0)) {
      throw new Error('Channel kinetics outside representable numeric range');
    }

    return {
      mInf: am / sumM,
      hInf: ah / sumH,
      nInf: an / sumN,
      tauM: 1.0 / sumM,
      tauH: 1.0 / sumH,
      tauN: 1.0 / sumN,
      ...(this.humanPotassiumTemperatureCelsius===undefined?{}:humanPotassiumRates(v,this.humanPotassiumTemperatureCelsius,this.humanPotassiumProfile==='wilbers-human-k-h1-h2')),
    };
  }

  public step(v: number, dt: number, kineticSpeedFactor: number = 1.0): void {
    if (!Number.isFinite(v) || ![dt, kineticSpeedFactor].every(x => Number.isFinite(x) && x >= 0)) {
      throw new Error('Finite voltage and non-negative finite dt/channel speed required');
    }
    if (dt === 0 || kineticSpeedFactor === 0) return;
    // Scale time, not both rates: zero speed must freeze gates, not produce 0 * Infinity.
    const s = this.calculateSteadyStates(v);
    const next = [relaxGate(this.m,s.mInf,s.tauM,dt,kineticSpeedFactor),
      relaxGate(this.h,s.hInf,s.tauH,dt,kineticSpeedFactor),relaxGate(this.n,s.nInf,s.tauN,dt,kineticSpeedFactor)];
    const nextHK=this.hK===undefined?undefined:relaxGate(this.hK,s.hKInf!,s.tauHK!,dt,kineticSpeedFactor);
    const nextSlow=this.hKSlow===undefined?undefined:relaxGate(this.hKSlow,s.hKInf!,
      s.hKInf!>this.hKSlow?2789.7929428108187:450,dt,kineticSpeedFactor);
    for(const gate of [nextHK,nextSlow]){
      if(gate!==undefined&&(!Number.isFinite(gate)||gate<0||gate>1))throw Error('Invalid potassium inactivation update');
    }
    if (!next.every(x => Number.isFinite(x) && x >= 0 && x <= 1)) throw new Error('Invalid channel gate update');
    [this.m, this.h, this.n] = next;
    this.hK=nextHK; this.hKSlow=nextSlow;
  }

  public calculateSodiumCurrent(v: number): number {
    const gNaOpen = this.params.gNa * Math.pow(this.m, 3) * this.h;
    return gNaOpen * (v - this.params.ENa);
  }

  private potassiumConductance():number{
    if(this.hK===undefined)return this.params.gK*this.n**4;
    const available=this.hKSlow===undefined?.28+.72*this.hK:.15+.85*(.6*this.hK+.4*this.hKSlow);
    return this.params.gK*this.n**2*available;
  }

  public calculatePotassiumCurrent(v: number): number {
    const gKOpen = this.potassiumConductance();
    return gKOpen * (v - this.params.EK);
  }

  public getState(v: number): GateState {
    const gNaOpen = this.params.gNa * Math.pow(this.m, 3) * this.h;
    const gKOpen = this.potassiumConductance();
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

  public setReversalPotentials(ENa: number, EK: number): void {
    if (!Number.isFinite(ENa) || !Number.isFinite(EK)) {
      throw new Error('reversal potentials must be finite');
    }
    this.params.ENa = ENa;
    this.params.EK = EK;
  }

  public reset(restingVoltage: number = -65.0): void {
    const { mInf, hInf, nInf, hKInf } = this.calculateSteadyStates(restingVoltage);
    this.hK=hKInf;
    this.hKSlow=this.humanPotassiumProfile==='wilbers-human-k-h1-h2'?hKInf:undefined;
    this.m = mInf;
    this.h = hInf;
    this.n = nInf;
  }

  public getParams(): IonGatesParams {
    return { ...this.params };
  }

  public setMaxConductances(gNa: number, gK: number): void {
    if (![gNa, gK].every(v => Number.isFinite(v) && v >= 0)) throw new Error('Finite non-negative channel conductances required');
    this.params.gNa = gNa; this.params.gK = gK;
  }
}
