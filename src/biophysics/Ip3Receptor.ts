/**
 * OI4BD Phase 2 — IP3 receptor / ER calcium release channel
 *
 * Aggregate deterministic model of an IP3-gated ER Ca2+ release channel.
 * IP3 primes the receptor; cytosolic Ca2+ provides biphasic activation/inhibition.
 *
 * This is a phenomenological channel-level model, not an isoform-specific
 * molecular kinetic reconstruction.
 */

import { hillOccupancy } from './kinetics';

export interface Ip3ReceptorConfig {
  /** Fully open release rate at the reference concentration difference. */
  maxReleaseMoleculesPerMs: number;
  ip3HalfActivationUm: number;
  ip3HillCoefficient: number;
  calciumActivationHalfMm: number;
  calciumInhibitionHalfMm: number;
  calciumActivationHillCoefficient: number;
  calciumInhibitionHillCoefficient: number;
}

export interface Ip3ReceptorResult {
  ip3ConcentrationUm: number;
  cytosolicCalciumMm: number;
  endoplasmicReticulumCalciumMm: number;
  ip3ActivationFraction: number;
  calciumActivationFraction: number;
  calciumInhibitionFraction: number;
  openProbability: number;
  requestedReleaseMolecules: number;
  releasedCalciumMolecules: number;
  cytosolicCalciumDeltaMm: number;
  endoplasmicReticulumCalciumDeltaMm: number;
}

const REFERENCE_CALCIUM_GRADIENT_MM = 0.5;

const DEFAULT_CONFIG: Ip3ReceptorConfig = {
  maxReleaseMoleculesPerMs: 2_000_000,
  ip3HalfActivationUm: 0.5,
  ip3HillCoefficient: 2,
  calciumActivationHalfMm: 0.0002,
  calciumInhibitionHalfMm: 0.0015,
  calciumActivationHillCoefficient: 1,
  calciumInhibitionHillCoefficient: 2,
};

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class Ip3Receptor {
  public exportCheckpoint() { return { config: { ...this.config }, ip3ConcentrationUm: this.ip3ConcentrationUm, lastResult: this.getLastResult() }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config); checkpointRange([cp.ip3ConcentrationUm]);
    this.ip3ConcentrationUm = cp.ip3ConcentrationUm; this.lastResult = cp.lastResult;
  }
  private readonly config: Ip3ReceptorConfig;
  private ip3ConcentrationUm = 0;
  private lastResult: Ip3ReceptorResult;

  constructor(custom?: Partial<Ip3ReceptorConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public setIp3ConcentrationUm(valueUm: number): void {
    if (!Number.isFinite(valueUm) || valueUm < 0) {
      throw new Error('IP3 concentration must be finite and non-negative');
    }
    this.ip3ConcentrationUm = valueUm;
  }

  public getIp3ConcentrationUm(): number {
    return this.ip3ConcentrationUm;
  }

  public getConfig(): Ip3ReceptorConfig {
    return { ...this.config };
  }

  public getLastResult(): Ip3ReceptorResult {
    return { ...this.lastResult };
  }

  public estimateOpenProbability(cytosolicCalciumMm: number): {
    ip3ActivationFraction: number;
    calciumActivationFraction: number;
    calciumInhibitionFraction: number;
    openProbability: number;
  } {
    if (!Number.isFinite(cytosolicCalciumMm) || cytosolicCalciumMm < 0) {
      throw new Error('cytosolic calcium must be finite and non-negative');
    }

    const ip3ActivationFraction = hillOccupancy(this.ip3ConcentrationUm, this.config.ip3HalfActivationUm, this.config.ip3HillCoefficient);
    const calciumActivationFraction = hillOccupancy(cytosolicCalciumMm, this.config.calciumActivationHalfMm, this.config.calciumActivationHillCoefficient);
    // Reciprocal Hill ratio avoids cancellation from 1 - occupancy.
    const calciumInhibitionFraction = cytosolicCalciumMm === 0 ? 1 :
      hillOccupancy(this.config.calciumInhibitionHalfMm, cytosolicCalciumMm, this.config.calciumInhibitionHillCoefficient);

    const openProbability = Math.min(
      1,
      Math.max(
        0,
        ip3ActivationFraction *
          calciumActivationFraction *
          calciumInhibitionFraction,
      ),
    );

    return {
      ip3ActivationFraction,
      calciumActivationFraction,
      calciumInhibitionFraction,
      openProbability,
    };
  }

  public step(
    substrate: {
      getState(): {
        intracellular: { Ca: number };
        endoplasmicReticulumCalciumMm: number;
        ip3ConcentrationUm: number;
      };
      releaseCalciumFromEndoplasmicReticulum(calciumMolecules: number): {
        transferredMolecules: number;
        cytosolicCalciumDeltaMm: number;
        endoplasmicReticulumCalciumDeltaMm: number;
      };
    },
    dtMs: number,
  ): Ip3ReceptorResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const state = substrate.getState();
    this.ip3ConcentrationUm = state.ip3ConcentrationUm;
    const gating = this.estimateOpenProbability(state.intracellular.Ca);
    // The reduced ER model has no transmembrane voltage state.
    const gradientMm = Math.max(0, state.endoplasmicReticulumCalciumMm - state.intracellular.Ca);
    const requestedReleaseMolecules =
      this.config.maxReleaseMoleculesPerMs *
      gating.openProbability *
      dtMs *
      (gradientMm / REFERENCE_CALCIUM_GRADIENT_MM);

    const transfer = substrate.releaseCalciumFromEndoplasmicReticulum(
      requestedReleaseMolecules,
    );

    this.lastResult = {
      ip3ConcentrationUm: this.ip3ConcentrationUm,
      cytosolicCalciumMm: state.intracellular.Ca,
      endoplasmicReticulumCalciumMm:
        state.endoplasmicReticulumCalciumMm,
      ...gating,
      requestedReleaseMolecules,
      releasedCalciumMolecules: transfer.transferredMolecules,
      cytosolicCalciumDeltaMm: transfer.cytosolicCalciumDeltaMm,
      endoplasmicReticulumCalciumDeltaMm:
        transfer.endoplasmicReticulumCalciumDeltaMm,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.ip3ConcentrationUm = 0;
    this.lastResult = this.createEmptyResult();
  }

  private createEmptyResult(): Ip3ReceptorResult {
    return {
      ip3ConcentrationUm: 0,
      cytosolicCalciumMm: 0,
      endoplasmicReticulumCalciumMm: 0,
      ip3ActivationFraction: 0,
      calciumActivationFraction: 0,
      calciumInhibitionFraction: 1,
      openProbability: 0,
      requestedReleaseMolecules: 0,
      releasedCalciumMolecules: 0,
      cytosolicCalciumDeltaMm: 0,
      endoplasmicReticulumCalciumDeltaMm: 0,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.maxReleaseMoleculesPerMs,
      this.config.ip3HalfActivationUm,
      this.config.ip3HillCoefficient,
      this.config.calciumActivationHalfMm,
      this.config.calciumInhibitionHalfMm,
      this.config.calciumActivationHillCoefficient,
      this.config.calciumInhibitionHillCoefficient,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('IP3 receptor configuration must contain positive finite values');
    }
  }
}
