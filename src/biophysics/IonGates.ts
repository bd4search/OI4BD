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

export class IonGates {
  private params: IonGatesParams;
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

    const { mInf, hInf, nInf } = this.calculateSteadyStates(initialVoltage);
    this.m = mInf;
    this.h = hInf;
    this.n = nInf;
  }

  public alphaM(v: number): number {
    const x = (v + 40.0) / 10.0;
    if (Math.abs(x) < 1e-5) return 1.0;
    return (0.1 * (v + 40.0)) / (1.0 - Math.exp(-x));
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
    if (Math.abs(x) < 1e-5) return 0.1;
    return (0.01 * (v + 55.0)) / (1.0 - Math.exp(-x));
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

  public step(v: number, dt: number, kineticSpeedFactor: number = 1.0): void {
    const speed = Math.max(0, kineticSpeedFactor);
    const am = this.alphaM(v) * speed;
    const bm = this.betaM(v) * speed;
    const ah = this.alphaH(v) * speed;
    const bh = this.betaH(v) * speed;
    const an = this.alphaN(v) * speed;
    const bn = this.betaN(v) * speed;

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

  public calculateSodiumCurrent(v: number): number {
    const gNaOpen = this.params.gNa * Math.pow(this.m, 3) * this.h;
    return gNaOpen * (v - this.params.ENa);
  }

  public calculatePotassiumCurrent(v: number): number {
    const gKOpen = this.params.gK * Math.pow(this.n, 4);
    return gKOpen * (v - this.params.EK);
  }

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

  public setReversalPotentials(ENa: number, EK: number): void {
    if (!Number.isFinite(ENa) || !Number.isFinite(EK)) {
      throw new Error('reversal potentials must be finite');
    }
    this.params.ENa = ENa;
    this.params.EK = EK;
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
