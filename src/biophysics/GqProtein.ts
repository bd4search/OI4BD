/**
 * OI4BD Phase 6 — GPCR / Gαq nucleotide-cycle engine
 *
 * Aggregate Gαq switch:
 * receptor activation -> GDP/GTP exchange -> active GTP-bound Gαq
 * -> intrinsic/GAP-like GTP hydrolysis -> inactive GDP-bound state.
 *
 * The active fraction is a bounded cellular signaling state, not a claim
 * of isoform-specific human molecular counts.
 */

import { hillOccupancy } from './kinetics';

export interface GqProteinConfig {
  activationHalfSignal: number;
  activationHillCoefficient: number;
  maxActivationPerMs: number;
  gtpHydrolysisPerMs: number;
}

export interface GqProteinResult {
  receptorActivationSignal: number;
  activationFraction: number;
  activeFractionBefore: number;
  /** Integrated population turnover, which may exceed one during repeated cycles. */
  gtpLoadingFraction: number;
  /** Integrated population turnover, which may exceed one during repeated cycles. */
  gtpHydrolysisFraction: number;
  activeFractionAfter: number;
}

const DEFAULT_CONFIG: GqProteinConfig = {
  activationHalfSignal: 0.5,
  activationHillCoefficient: 2,
  maxActivationPerMs: 8,
  gtpHydrolysisPerMs: 0.08,
};

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class GqProtein {
  public exportCheckpoint() { return { config: { ...this.config }, receptorActivationSignal: this.receptorActivationSignal, activeFraction: this.activeFraction, lastResult: this.getLastResult() }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config); checkpointRange([cp.receptorActivationSignal, cp.activeFraction], 0, 1);
    this.receptorActivationSignal = cp.receptorActivationSignal; this.activeFraction = cp.activeFraction; this.lastResult = cp.lastResult;
  }
  private readonly config: GqProteinConfig;
  private receptorActivationSignal = 0;
  private activeFraction = 0;
  private lastResult: GqProteinResult;

  constructor(custom?: Partial<GqProteinConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public setReceptorActivationSignal(signal: number): void {
    if (!Number.isFinite(signal) || signal < 0 || signal > 1) {
      throw new Error('Gq receptor activation signal must be between 0 and 1');
    }
    this.receptorActivationSignal = signal;
  }

  public getReceptorActivationSignal(): number {
    return this.receptorActivationSignal;
  }

  public getActiveFraction(): number {
    return this.activeFraction;
  }

  public getConfig(): GqProteinConfig {
    return { ...this.config };
  }

  public getLastResult(): GqProteinResult {
    return { ...this.lastResult };
  }

  public estimateActivationFraction(signal = this.receptorActivationSignal): number {
    if (!Number.isFinite(signal) || signal < 0 || signal > 1) {
      throw new Error('Gq activation signal must be between 0 and 1');
    }
    return hillOccupancy(signal, this.config.activationHalfSignal, this.config.activationHillCoefficient);
  }

  public step(
    substrate: {
      setGqActiveFraction(value: number): void;
    },
    dtMs: number,
  ): GqProteinResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const activeBefore = this.activeFraction;
    const activationFraction = this.estimateActivationFraction();

    const loadingRate = this.config.maxActivationPerMs * activationFraction;
    const hydrolysisRate = this.config.gtpHydrolysisPerMs;
    const totalRate = loadingRate + hydrolysisRate;
    if (!Number.isFinite(totalRate)) throw new Error('Gq turnover rate outside representable numeric range');
    const equilibrium = loadingRate / totalRate;
    const relaxed = -Math.expm1(-totalRate * dtMs);
    const activeAfter = activeBefore * (1 - relaxed) + equilibrium * relaxed;
    // Integrate both reaction fluxes over the same interval, including repeated cycles.
    const activeIntegral = equilibrium * dtMs + (activeBefore - equilibrium) * relaxed / totalRate;
    const inactiveIntegral = (1 - equilibrium) * dtMs - (activeBefore - equilibrium) * relaxed / totalRate;
    const gtpLoadingFraction = Math.max(0, loadingRate * inactiveIntegral);
    const gtpHydrolysisFraction = Math.max(0, hydrolysisRate * activeIntegral);
    if (![activeAfter, gtpLoadingFraction, gtpHydrolysisFraction].every(Number.isFinite)) {
      throw new Error('Gq turnover outside representable numeric range');
    }
    this.activeFraction = activeAfter;

    substrate.setGqActiveFraction(this.activeFraction);

    this.lastResult = {
      receptorActivationSignal: this.receptorActivationSignal,
      activationFraction,
      activeFractionBefore: activeBefore,
      gtpLoadingFraction,
      gtpHydrolysisFraction,
      activeFractionAfter: this.activeFraction,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.receptorActivationSignal = 0;
    this.activeFraction = 0;
    this.lastResult = this.createEmptyResult();
  }

  private createEmptyResult(): GqProteinResult {
    return {
      receptorActivationSignal: 0,
      activationFraction: 0,
      activeFractionBefore: 0,
      gtpLoadingFraction: 0,
      gtpHydrolysisFraction: 0,
      activeFractionAfter: 0,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.activationHalfSignal,
      this.config.activationHillCoefficient,
      this.config.maxActivationPerMs,
      this.config.gtpHydrolysisPerMs,
    ];

    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Gq configuration must contain positive finite values');
    }
  }
}
