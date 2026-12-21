/**
 * OI4BD Phase 8 — GPCR homologous desensitization engine
 *
 * Activated GPCR -> GRK-like phosphorylation -> beta-arrestin recruitment
 * -> reduced G-protein coupling.
 *
 * এটি একটি aggregate regulatory mechanism; নির্দিষ্ট GPCR/GRK/arrestin isoform,
 * phosphorylation barcode বা endosomal trafficking-এর পূর্ণ molecular model নয়।
 */

export interface GpcrDesensitizationConfig {
  maxPhosphorylationPerMs: number;
  dephosphorylationPerMs: number;
  arrestinAssociationPerMs: number;
  arrestinDissociationPerMs: number;
  arrestinPhosphorylationHalfFraction: number;
  arrestinHillCoefficient: number;
}

export interface GpcrDesensitizationResult {
  receptorActiveFraction: number;
  phosphorylationFractionBefore: number;
  phosphorylationFractionAfter: number;
  phosphorylationChangeFraction: number;
  arrestinTargetFraction: number;
  arrestinBoundFractionBefore: number;
  arrestinBoundFractionAfter: number;
  gProteinCouplingFractionBefore: number;
  gProteinCouplingFractionAfter: number;
}

const DEFAULT_CONFIG: GpcrDesensitizationConfig = {
  maxPhosphorylationPerMs: 0.8,
  dephosphorylationPerMs: 0.02,
  arrestinAssociationPerMs: 1.5,
  arrestinDissociationPerMs: 0.03,
  arrestinPhosphorylationHalfFraction: 0.35,
  arrestinHillCoefficient: 2,
};

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class GpcrDesensitization {
  public exportCheckpoint() { return { config: { ...this.config }, phosphorylationFraction: this.phosphorylationFraction, arrestinBoundFraction: this.arrestinBoundFraction, lastResult: this.getLastResult() }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config); checkpointRange([cp.phosphorylationFraction, cp.arrestinBoundFraction], 0, 1);
    this.phosphorylationFraction = cp.phosphorylationFraction; this.arrestinBoundFraction = cp.arrestinBoundFraction; this.lastResult = cp.lastResult;
  }
  private readonly config: GpcrDesensitizationConfig;
  private phosphorylationFraction = 0;
  private arrestinBoundFraction = 0;
  private lastResult: GpcrDesensitizationResult;

  constructor(custom?: Partial<GpcrDesensitizationConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult(0);
  }

  public getConfig(): GpcrDesensitizationConfig {
    return { ...this.config };
  }

  public getPhosphorylationFraction(): number {
    return this.phosphorylationFraction;
  }

  public getArrestinBoundFraction(): number {
    return this.arrestinBoundFraction;
  }

  public getLastResult(): GpcrDesensitizationResult {
    return { ...this.lastResult };
  }

  public getGProteinCouplingFraction(receptorActiveFraction: number): number {
    this.validateFraction(receptorActiveFraction, 'receptor active fraction');
    return receptorActiveFraction * (1 - this.arrestinBoundFraction);
  }

  public step(
    substrate: {
      setGpcrPhosphorylationFraction(value: number): void;
      setGpcrArrestinBoundFraction(value: number): void;
      setGpcrGProteinCouplingFraction(value: number): void;
    },
    receptorActiveFraction: number,
    dtMs: number,
  ): GpcrDesensitizationResult {
    this.validateFraction(receptorActiveFraction, 'receptor active fraction');
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const phosphorylationBefore = this.phosphorylationFraction;
    const arrestinBefore = this.arrestinBoundFraction;
    const couplingBefore = this.getGProteinCouplingFraction(receptorActiveFraction);

    const phosphorylationGain =
      this.config.maxPhosphorylationPerMs *
      receptorActiveFraction *
      (1 - this.phosphorylationFraction) *
      dtMs;
    const phosphorylationLoss =
      this.config.dephosphorylationPerMs *
      this.phosphorylationFraction *
      (1 - receptorActiveFraction) *
      dtMs;

    this.phosphorylationFraction = Math.min(
      1,
      Math.max(
        0,
        this.phosphorylationFraction + phosphorylationGain - phosphorylationLoss,
      ),
    );

    const half = this.config.arrestinPhosphorylationHalfFraction;
    const p = Math.pow(this.phosphorylationFraction, this.config.arrestinHillCoefficient);
    const h = Math.pow(half, this.config.arrestinHillCoefficient);
    const arrestinTargetFraction = p / (h + p);

    const arrestinGain =
      this.config.arrestinAssociationPerMs *
      receptorActiveFraction *
      arrestinTargetFraction *
      (1 - this.arrestinBoundFraction) *
      dtMs;
    const arrestinLoss =
      this.config.arrestinDissociationPerMs *
      this.arrestinBoundFraction *
      dtMs;

    this.arrestinBoundFraction = Math.min(
      1,
      Math.max(0, this.arrestinBoundFraction + arrestinGain - arrestinLoss),
    );

    const couplingAfter = this.getGProteinCouplingFraction(receptorActiveFraction);

    substrate.setGpcrPhosphorylationFraction(this.phosphorylationFraction);
    substrate.setGpcrArrestinBoundFraction(this.arrestinBoundFraction);
    substrate.setGpcrGProteinCouplingFraction(couplingAfter);

    this.lastResult = {
      receptorActiveFraction,
      phosphorylationFractionBefore: phosphorylationBefore,
      phosphorylationFractionAfter: this.phosphorylationFraction,
      phosphorylationChangeFraction:
        this.phosphorylationFraction - phosphorylationBefore,
      arrestinTargetFraction,
      arrestinBoundFractionBefore: arrestinBefore,
      arrestinBoundFractionAfter: this.arrestinBoundFraction,
      gProteinCouplingFractionBefore: couplingBefore,
      gProteinCouplingFractionAfter: couplingAfter,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.phosphorylationFraction = 0;
    this.arrestinBoundFraction = 0;
    this.lastResult = this.createEmptyResult(0);
  }

  private createEmptyResult(receptorActiveFraction: number): GpcrDesensitizationResult {
    return {
      receptorActiveFraction,
      phosphorylationFractionBefore: 0,
      phosphorylationFractionAfter: 0,
      phosphorylationChangeFraction: 0,
      arrestinTargetFraction: 0,
      arrestinBoundFractionBefore: 0,
      arrestinBoundFractionAfter: 0,
      gProteinCouplingFractionBefore: receptorActiveFraction,
      gProteinCouplingFractionAfter: receptorActiveFraction,
    };
  }

  private validateFraction(value: number, label: string): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error(label + ' must be between 0 and 1');
    }
  }

  private validateConfig(): void {
    const positive = [
      this.config.maxPhosphorylationPerMs,
      this.config.dephosphorylationPerMs,
      this.config.arrestinAssociationPerMs,
      this.config.arrestinDissociationPerMs,
      this.config.arrestinPhosphorylationHalfFraction,
      this.config.arrestinHillCoefficient,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('GPCR desensitization configuration must contain positive finite values');
    }
    if (this.config.arrestinPhosphorylationHalfFraction > 1) {
      throw new Error('Arrestin phosphorylation half-fraction must be between 0 and 1');
    }
  }
}
