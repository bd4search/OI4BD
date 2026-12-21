/**
 * OI4BD Phase 7 — ligand-driven GPCR receptor engine
 *
 * Ligand binding -> receptor occupancy -> active receptor conformation.
 * এটি একটি aggregate class-A-like GPCR mechanism; নির্দিষ্ট receptor isoform-এর
 * atomic conformational state বা measured kinetic constants হিসেবে ব্যবহার করা নয়।
 */

export interface GpcrReceptorConfig {
  ligandKonPerUmMs: number;
  ligandKoffPerMs: number;
  activationTauMs: number;
  basalActivityFraction: number;
  ligandEfficacy: number;
}

export interface GpcrReceptorResult {
  ligandConcentrationUm: number;
  ligandOccupancyFraction: number;
  occupancyChangeFraction: number;
  targetActiveFraction: number;
  activeFractionBefore: number;
  activeFractionAfter: number;
}

const DEFAULT_CONFIG: GpcrReceptorConfig = {
  ligandKonPerUmMs: 0.01,
  ligandKoffPerMs: 0.01,
  activationTauMs: 2,
  basalActivityFraction: 0.01,
  ligandEfficacy: 1,
};

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class GpcrReceptor {
  public exportCheckpoint() { return { config: { ...this.config }, ligandConcentrationUm: this.ligandConcentrationUm, ligandOccupancyFraction: this.ligandOccupancyFraction, activeFraction: this.activeFraction, lastResult: this.getLastResult() }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config);
    checkpointRange([cp.ligandConcentrationUm]); checkpointRange([cp.ligandOccupancyFraction, cp.activeFraction], 0, 1);
    this.ligandConcentrationUm = cp.ligandConcentrationUm; this.ligandOccupancyFraction = cp.ligandOccupancyFraction; this.activeFraction = cp.activeFraction; this.lastResult = cp.lastResult;
  }
  private readonly config: GpcrReceptorConfig;
  private ligandConcentrationUm = 0;
  private ligandOccupancyFraction = 0;
  private activeFraction: number;
  private lastResult: GpcrReceptorResult;

  constructor(custom?: Partial<GpcrReceptorConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.activeFraction = this.config.basalActivityFraction;
    this.lastResult = this.createEmptyResult();
  }

  public setLigandConcentrationUm(concentrationUm: number): void {
    if (!Number.isFinite(concentrationUm) || concentrationUm < 0) {
      throw new Error('GPCR ligand concentration must be finite and non-negative');
    }
    this.ligandConcentrationUm = concentrationUm;
  }

  public getLigandConcentrationUm(): number {
    return this.ligandConcentrationUm;
  }

  public getLigandOccupancyFraction(): number {
    return this.ligandOccupancyFraction;
  }

  public getActiveFraction(): number {
    return this.activeFraction;
  }

  public getConfig(): GpcrReceptorConfig {
    return { ...this.config };
  }

  public getLastResult(): GpcrReceptorResult {
    return { ...this.lastResult };
  }

  public estimateTargetActiveFraction(): number {
    return Math.min(
      1,
      Math.max(
        0,
        this.config.basalActivityFraction +
          this.config.ligandEfficacy * this.ligandOccupancyFraction,
      ),
    );
  }

  public step(
    substrate: {
      setGpcrLigandConcentrationUm(valueUm: number): void;
      setGpcrLigandOccupancyFraction(value: number): void;
      setGpcrActiveFraction(value: number): void;
    },
    dtMs: number,
  ): GpcrReceptorResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const occupancyBefore = this.ligandOccupancyFraction;
    const onRate = this.config.ligandKonPerUmMs * this.ligandConcentrationUm;
    const rate = onRate + this.config.ligandKoffPerMs;
    if (!Number.isFinite(rate)) throw new Error('GPCR binding rate outside representable numeric range');
    // Exact solution of dB/dt = kon*L*(1-B) - koff*B for fixed ligand.
    // Unlike clipped Euler, large steps do not fabricate full receptor occupancy.
    const equilibrium = rate === 0 ? 0 : onRate / rate;
    const occupancyDelta = (equilibrium - occupancyBefore) * -Math.expm1(-rate * dtMs);

    this.ligandOccupancyFraction += occupancyDelta;
    this.ligandOccupancyFraction = Math.min(
      1,
      Math.max(0, this.ligandOccupancyFraction),
    );

    const targetActiveFraction = this.estimateTargetActiveFraction();
    const activationAlpha =
      dtMs === 0 ? 0 : this.config.activationTauMs === 0
        ? 1
        : -Math.expm1(-dtMs / this.config.activationTauMs);

    const activeFractionBefore = this.activeFraction;
    this.activeFraction +=
      (targetActiveFraction - this.activeFraction) * activationAlpha;
    this.activeFraction = Math.min(1, Math.max(0, this.activeFraction));

    substrate.setGpcrLigandConcentrationUm(this.ligandConcentrationUm);
    substrate.setGpcrLigandOccupancyFraction(this.ligandOccupancyFraction);
    substrate.setGpcrActiveFraction(this.activeFraction);

    this.lastResult = {
      ligandConcentrationUm: this.ligandConcentrationUm,
      ligandOccupancyFraction: this.ligandOccupancyFraction,
      occupancyChangeFraction:
        this.ligandOccupancyFraction - occupancyBefore,
      targetActiveFraction,
      activeFractionBefore,
      activeFractionAfter: this.activeFraction,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.ligandConcentrationUm = 0;
    this.ligandOccupancyFraction = 0;
    this.activeFraction = this.config.basalActivityFraction;
    this.lastResult = this.createEmptyResult();
  }

  private createEmptyResult(): GpcrReceptorResult {
    return {
      ligandConcentrationUm: 0,
      ligandOccupancyFraction: 0,
      occupancyChangeFraction: 0,
      targetActiveFraction: this.config.basalActivityFraction,
      activeFractionBefore: this.config.basalActivityFraction,
      activeFractionAfter: this.config.basalActivityFraction,
    };
  }

  private validateConfig(): void {
    if (
      !Number.isFinite(this.config.ligandKonPerUmMs) ||
      this.config.ligandKonPerUmMs <= 0 ||
      !Number.isFinite(this.config.ligandKoffPerMs) ||
      this.config.ligandKoffPerMs <= 0 ||
      !Number.isFinite(this.config.activationTauMs) ||
      this.config.activationTauMs <= 0 ||
      !Number.isFinite(this.config.basalActivityFraction) ||
      this.config.basalActivityFraction < 0 ||
      this.config.basalActivityFraction > 1 ||
      !Number.isFinite(this.config.ligandEfficacy) ||
      this.config.ligandEfficacy < 0 ||
      this.config.ligandEfficacy > 1
    ) {
      throw new Error('Invalid GPCR receptor configuration');
    }
  }
}
