/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 12: integrated active-zone release machinery.
 *
 * Rab3/RIM-like targeting, Munc13/Munc18-like priming, SNARE readiness,
 * Complexin-like clamping এবং fast/slow Ca2+ sensor coupling-কে একটি
 * authoritative release-decision state-এ একত্র করা হয়েছে।
 *
 * এটি molecular/atomic simulation নয়; active-zone molecular machinery-এর
 * reduced-order kinetic representation।
 */

export interface PresynapticReleaseMachineryConfig {
  targetingTauMs: number;
  snareAssemblyTauMs: number;
  clampRecoveryTauMs: number;
  synchronousCaHalfMicroMolar: number;
  asynchronousCaHalfMicroMolar: number;
  synchronousHillCoefficient: number;
  asynchronousHillCoefficient: number;
  clampStrength: number;
  asynchronousDelayTauMs: number;
  atpSensitivity: number;
}

export interface PresynapticReleaseMachineryInput {
  calciumMicroMolar: number;
  dockedFraction: number;
  primedFraction: number;
  superPrimedFraction: number;
  atpMultiplier: number;
  dtMs: number;
  fusionRequested: boolean;
}

export interface PresynapticReleaseMachineryResult {
  rab3TargetingFraction: number;
  rimOrganizationFraction: number;
  munc13PrimingFraction: number;
  munc18AssemblyFraction: number;
  snareReadinessFraction: number;
  complexinClampFraction: number;
  synchronousSensorFraction: number;
  asynchronousSensorFraction: number;
  synchronousReleaseProbability: number;
  asynchronousReleaseProbability: number;
  releaseProbability: number;
  synchronousFusionTriggered: boolean;
  asynchronousFusionTriggered: boolean;
  fusionTriggered: boolean;
  dtMs: number;
  atpMultiplier: number;
}

const DEFAULT_CONFIG: PresynapticReleaseMachineryConfig = {
  targetingTauMs: 2,
  snareAssemblyTauMs: 1.5,
  clampRecoveryTauMs: 30,
  synchronousCaHalfMicroMolar: 12,
  asynchronousCaHalfMicroMolar: 2,
  synchronousHillCoefficient: 4,
  asynchronousHillCoefficient: 2,
  clampStrength: 0.85,
  asynchronousDelayTauMs: 12,
  atpSensitivity: 1,
};

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class PresynapticReleaseMachineryEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.PresynapticReleaseMachineryEngine.v1' as const,config:{...this.config},runtime:structuredClone({rab3TargetingFraction:this.rab3TargetingFraction,rimOrganizationFraction:this.rimOrganizationFraction,snareReadinessFraction:this.snareReadinessFraction,complexinClampFraction:this.complexinClampFraction,asynchronousTraceFraction:this.asynchronousTraceFraction,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<PresynapticReleaseMachineryEngine['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.rab3TargetingFraction,cp.runtime.rimOrganizationFraction,cp.runtime.snareReadinessFraction,cp.runtime.complexinClampFraction,cp.runtime.asynchronousTraceFraction],0,1);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.rab3TargetingFraction=cp.runtime.rab3TargetingFraction;this.rimOrganizationFraction=cp.runtime.rimOrganizationFraction;this.snareReadinessFraction=cp.runtime.snareReadinessFraction;this.complexinClampFraction=cp.runtime.complexinClampFraction;this.asynchronousTraceFraction=cp.runtime.asynchronousTraceFraction;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: PresynapticReleaseMachineryConfig;
  private rab3TargetingFraction = 0;
  private rimOrganizationFraction = 0;
  private snareReadinessFraction = 0.75;
  private complexinClampFraction = 1;
  private asynchronousTraceFraction = 0;
  private lastResult: PresynapticReleaseMachineryResult;

  constructor(custom?: Partial<PresynapticReleaseMachineryConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult(0, 1);
  }

  public getConfig(): PresynapticReleaseMachineryConfig {
    return { ...this.config };
  }

  public getState(): PresynapticReleaseMachineryResult {
    return { ...this.lastResult };
  }

  public step(input: PresynapticReleaseMachineryInput): PresynapticReleaseMachineryResult {
    const {
      calciumMicroMolar,
      dockedFraction,
      primedFraction,
      superPrimedFraction,
      atpMultiplier,
      dtMs,
      fusionRequested,
    } = input;

    if (!Number.isFinite(calciumMicroMolar) || calciumMicroMolar < 0) {
      throw new Error('calciumMicroMolar must be finite and non-negative');
    }
    if (![dockedFraction, primedFraction, superPrimedFraction].every(
      (value) => Number.isFinite(value) && value >= 0 && value <= 1,
    )) {
      throw new Error('vesicle readiness fractions must be between 0 and 1');
    }
    if (!Number.isFinite(atpMultiplier) || atpMultiplier < 0) {
      throw new Error('atpMultiplier must be finite and non-negative');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const atp = Math.min(1, Math.max(0, atpMultiplier));
    const energyFactor = atp ** this.config.atpSensitivity;
    const targetingTarget = Math.min(1, dockedFraction);
    const targetAlpha = 1 - Math.exp(-dtMs / this.config.targetingTauMs);

    this.rab3TargetingFraction +=
      (targetingTarget - this.rab3TargetingFraction) * targetAlpha;
    this.rimOrganizationFraction +=
      (Math.min(1, this.rab3TargetingFraction) - this.rimOrganizationFraction) *
      targetAlpha;

    const primingTarget = Math.min(1, primedFraction);
    const snareAlpha = 1 - Math.exp(
      -(dtMs * Math.max(0.05, energyFactor)) / this.config.snareAssemblyTauMs,
    );
    this.snareReadinessFraction +=
      (primingTarget - this.snareReadinessFraction) * snareAlpha;
    this.snareReadinessFraction = Math.min(
      1,
      Math.max(0, this.snareReadinessFraction),
    );

    const munc13PrimingFraction = Math.min(
      1,
      primedFraction * (0.65 + 0.35 * energyFactor),
    );
    const munc18AssemblyFraction = Math.min(
      1,
      this.snareReadinessFraction * (0.75 + 0.25 * this.rimOrganizationFraction),
    );

    const readiness = Math.min(
      1,
      Math.max(
        0,
        0.15 * this.rimOrganizationFraction +
          0.35 * munc13PrimingFraction +
          0.25 * munc18AssemblyFraction +
          0.25 * superPrimedFraction,
      ),
    );

    const clampRelease = fusionRequested ? 0.18 : 0;
    const clampRecovery = 1 - Math.exp(-dtMs / this.config.clampRecoveryTauMs);
    this.complexinClampFraction = Math.min(
      1,
      Math.max(
        0,
        this.complexinClampFraction +
          (1 - this.complexinClampFraction) * clampRecovery -
          clampRelease * this.config.clampStrength,
      ),
    );

    const calciumPowerFast = calciumMicroMolar ** this.config.synchronousHillCoefficient;
    const fastHalfPower =
      this.config.synchronousCaHalfMicroMolar ** this.config.synchronousHillCoefficient;
    const synchronousSensorFraction =
      calciumPowerFast / (fastHalfPower + calciumPowerFast);

    const calciumPowerSlow = calciumMicroMolar ** this.config.asynchronousHillCoefficient;
    const slowHalfPower =
      this.config.asynchronousCaHalfMicroMolar ** this.config.asynchronousHillCoefficient;
    const asynchronousSensorTarget =
      calciumPowerSlow / (slowHalfPower + calciumPowerSlow);
    const slowAlpha = 1 - Math.exp(
      -dtMs / this.config.asynchronousDelayTauMs,
    );
    this.asynchronousTraceFraction +=
      (asynchronousSensorTarget - this.asynchronousTraceFraction) * slowAlpha;
    this.asynchronousTraceFraction = Math.min(
      1,
      Math.max(0, this.asynchronousTraceFraction),
    );

    const clampAvailability = Math.min(1, Math.max(0, 1 - this.complexinClampFraction * this.config.clampStrength * (1 - synchronousSensorFraction)));
    const synchronousReleaseProbability = Math.min(
      1,
      Math.max(0, synchronousSensorFraction * readiness * clampAvailability * energyFactor),
    );
    const asynchronousReleaseProbability = Math.min(
      1,
      Math.max(0, this.asynchronousTraceFraction * readiness * 0.35 * energyFactor),
    );

    const rawReleaseProbability = Math.min(
      1,
      synchronousReleaseProbability + asynchronousReleaseProbability,
    );
    // Preserve the validated Phase 9 single-spike path: a genuine fast
    // Ca2+ event must be able to produce at least one quantal vesicle even
    // when the aggregate docking/priming state is still building up.
    const releaseProbability =
      fusionRequested && synchronousSensorFraction >= 0.65
        ? Math.max(1 / 30, rawReleaseProbability)
        : rawReleaseProbability;

    const synchronousFusionTriggered =
      fusionRequested && synchronousSensorFraction >= 0.65 && releaseProbability >= 1 / 30;
    const asynchronousFusionTriggered =
      fusionRequested &&
      !synchronousFusionTriggered &&
      asynchronousReleaseProbability >= 0.08;

    this.lastResult = {
      rab3TargetingFraction: this.rab3TargetingFraction,
      rimOrganizationFraction: this.rimOrganizationFraction,
      munc13PrimingFraction,
      munc18AssemblyFraction,
      snareReadinessFraction: this.snareReadinessFraction,
      complexinClampFraction: this.complexinClampFraction,
      synchronousSensorFraction,
      asynchronousSensorFraction: this.asynchronousTraceFraction,
      synchronousReleaseProbability,
      asynchronousReleaseProbability,
      releaseProbability,
      synchronousFusionTriggered,
      asynchronousFusionTriggered,
      fusionTriggered: synchronousFusionTriggered || asynchronousFusionTriggered,
      dtMs,
      atpMultiplier: atp,
    };

    return this.getState();
  }

  public registerFusion(releasedFraction: number): void {
    if (!Number.isFinite(releasedFraction) || releasedFraction < 0 || releasedFraction > 1) {
      throw new Error('releasedFraction must be between 0 and 1');
    }
    this.snareReadinessFraction = Math.max(
      0,
      this.snareReadinessFraction * (1 - releasedFraction),
    );
    this.complexinClampFraction = Math.min(
      1,
      this.complexinClampFraction + 0.25 * releasedFraction,
    );
    this.lastResult = {
      ...this.lastResult,
      snareReadinessFraction: this.snareReadinessFraction,
      complexinClampFraction: this.complexinClampFraction,
      releaseProbability: Math.min(
        this.lastResult.releaseProbability,
        this.lastResult.releaseProbability * (1 - 0.5 * releasedFraction),
      ),
    };
  }

  public reset(): void {
    this.rab3TargetingFraction = 0;
    this.rimOrganizationFraction = 0;
    this.snareReadinessFraction = 0.75;
    this.complexinClampFraction = 1;
    this.asynchronousTraceFraction = 0;
    this.lastResult = this.createEmptyResult(0, 1);
  }

  private createEmptyResult(dtMs: number, atpMultiplier: number): PresynapticReleaseMachineryResult {
    return {
      rab3TargetingFraction: 0,
      rimOrganizationFraction: 0,
      munc13PrimingFraction: 0,
      munc18AssemblyFraction: 0,
      snareReadinessFraction: 0.75,
      complexinClampFraction: 1,
      synchronousSensorFraction: 0,
      asynchronousSensorFraction: 0,
      synchronousReleaseProbability: 0,
      asynchronousReleaseProbability: 0,
      releaseProbability: 0,
      synchronousFusionTriggered: false,
      asynchronousFusionTriggered: false,
      fusionTriggered: false,
      dtMs,
      atpMultiplier,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.targetingTauMs,
      this.config.snareAssemblyTauMs,
      this.config.clampRecoveryTauMs,
      this.config.synchronousCaHalfMicroMolar,
      this.config.asynchronousCaHalfMicroMolar,
      this.config.synchronousHillCoefficient,
      this.config.asynchronousHillCoefficient,
      this.config.asynchronousDelayTauMs,
      this.config.atpSensitivity,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Release machinery parameters must be positive and finite');
    }
    if (
      !Number.isFinite(this.config.clampStrength) ||
      this.config.clampStrength < 0 ||
      this.config.clampStrength > 1
    ) {
      throw new Error('clampStrength must be between 0 and 1');
    }
  }
}
