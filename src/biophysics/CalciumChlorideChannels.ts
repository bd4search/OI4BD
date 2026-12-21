/** Phase 1 Batch C — voltage-gated Ca2+ and Cl- membrane currents. */
export interface CalciumChlorideChannelConfig {
  calciumMaxConductanceUS: number;
  chlorideConductanceUS: number;
  calciumHalfActivationMv: number;
  calciumActivationSlopeMv: number;
  calciumActivationTauMs: number;
  calciumActivationPower: number;
}
export interface CalciumChlorideChannelState {
  calciumActivation: number;
  calciumCurrentNa: number;
  chlorideCurrentNa: number;
  calciumReversalPotentialMv: number;
  chlorideReversalPotentialMv: number;
}
import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class CalciumChlorideChannels {
  public exportCheckpoint() { return { config: { ...this.config }, calciumActivation: this.calciumActivation, calciumReversalPotentialMv: this.calciumReversalPotentialMv, chlorideReversalPotentialMv: this.chlorideReversalPotentialMv }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config);
    checkpointRange([cp.calciumActivation], 0, 1);
    this.calciumActivation = cp.calciumActivation;
    this.calciumReversalPotentialMv = cp.calciumReversalPotentialMv;
    this.chlorideReversalPotentialMv = cp.chlorideReversalPotentialMv;
  }
  private readonly config: CalciumChlorideChannelConfig;
  private calciumActivation = 0;
  private calciumReversalPotentialMv = 132;
  private chlorideReversalPotentialMv = -64;
  constructor(custom?: Partial<CalciumChlorideChannelConfig>) {
    this.config = {
      calciumMaxConductanceUS: 0.8,
      chlorideConductanceUS: 0.3,
      calciumHalfActivationMv: -20,
      calciumActivationSlopeMv: 6,
      calciumActivationTauMs: 1.5,
      calciumActivationPower: 2,
      ...custom,
    };
    if (this.config.calciumMaxConductanceUS < 0 || this.config.chlorideConductanceUS < 0) throw new Error('channel conductances must be non-negative');
    if (this.config.calciumActivationSlopeMv <= 0 || this.config.calciumActivationTauMs <= 0) throw new Error('calcium activation slope and time constant must be positive');
    if (!Number.isInteger(this.config.calciumActivationPower) || this.config.calciumActivationPower < 1) throw new Error('calcium activation power must be a positive integer');
  }
  public setReversalPotentials(calciumMv: number, chlorideMv: number): void {
    if (!Number.isFinite(calciumMv) || !Number.isFinite(chlorideMv)) throw new Error('calcium and chloride reversal potentials must be finite');
    this.calciumReversalPotentialMv = calciumMv;
    this.chlorideReversalPotentialMv = chlorideMv;
  }
  public step(membranePotentialMv: number, dtMs: number): void {
    if (!Number.isFinite(membranePotentialMv) || !Number.isFinite(dtMs) || dtMs < 0) throw new Error('membrane potential and dt must be finite; dt must be non-negative');
    const x = (membranePotentialMv - this.config.calciumHalfActivationMv) / this.config.calciumActivationSlopeMv;
    const steadyState = 1 / (1 + Math.exp(-x));
    const alpha = 1 - Math.exp(-dtMs / this.config.calciumActivationTauMs);
    this.calciumActivation += alpha * (steadyState - this.calciumActivation);
    this.calciumActivation = Math.min(1, Math.max(0, this.calciumActivation));
  }
  public calculateCalciumCurrent(membranePotentialMv: number): number {
    return this.config.calciumMaxConductanceUS * Math.pow(this.calciumActivation, this.config.calciumActivationPower) * (membranePotentialMv - this.calciumReversalPotentialMv);
  }
  public calculateChlorideCurrent(membranePotentialMv: number): number {
    return this.config.chlorideConductanceUS * (membranePotentialMv - this.chlorideReversalPotentialMv);
  }
  public getState(membranePotentialMv: number): CalciumChlorideChannelState {
    return { calciumActivation: this.calciumActivation, calciumCurrentNa: this.calculateCalciumCurrent(membranePotentialMv), chlorideCurrentNa: this.calculateChlorideCurrent(membranePotentialMv), calciumReversalPotentialMv: this.calciumReversalPotentialMv, chlorideReversalPotentialMv: this.chlorideReversalPotentialMv };
  }
  public reset(): void { this.calciumActivation = 0; }
  public setMaxConductances(calciumUs: number, chlorideUs: number): void {
    if (![calciumUs, chlorideUs].every(v => Number.isFinite(v) && v >= 0)) throw new Error('Finite non-negative channel conductances required');
    this.config.calciumMaxConductanceUS = calciumUs; this.config.chlorideConductanceUS = chlorideUs;
  }
}
