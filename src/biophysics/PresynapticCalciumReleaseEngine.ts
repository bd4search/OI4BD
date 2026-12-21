/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 9: presynaptic CaV → Ca2+ nanodomain → Synaptotagmin/SNARE fusion coupling.
 *
 * এটি P/Q- ও N-type presynaptic CaV2-family channel-এর aggregate kinetic model।
 * Synaptotagmin-1/2-এর Ca2+ sensor এবং SNARE priming/zippering-কে bounded
 * state variables হিসেবে রাখা হয়েছে।
 */

export interface PresynapticCalciumReleaseConfig {
  calciumConductanceUs: number;
  calciumReversalPotentialMv: number;
  activationHalfVoltageMv: number;
  activationSlopeMv: number;
  activationTauMs: number;
  baselineCalciumMicroMolar: number;
  calciumInfluxScaleMicroMolarPerNanoAmpMs: number;
  calciumClearanceTauMs: number;
  synaptotagminHalfActivationMicroMolar: number;
  synaptotagminHillCoefficient: number;
  snarePrimingRatePerMs: number;
  snareRecoveryRatePerMs: number;
  snareFusionCouplingFraction: number;
  minimumFusionProbability: number;
}

export interface PresynapticCalciumReleaseResult {
  presynapticVoltageMv: number;
  calciumChannelOpenFraction: number;
  calciumCurrentNa: number;
  calciumNanodomainMicroMolar: number;
  synaptotagminBoundFraction: number;
  snareReadyFraction: number;
  fusionProbability: number;
  fusionTriggered: boolean;
}

const DEFAULT_CONFIG: PresynapticCalciumReleaseConfig = {
  calciumConductanceUs: 15,
  calciumReversalPotentialMv: 120,
  activationHalfVoltageMv: -10,
  activationSlopeMv: 6,
  activationTauMs: 0.6,
  baselineCalciumMicroMolar: 0.1,
  calciumInfluxScaleMicroMolarPerNanoAmpMs: 0.08,
  calciumClearanceTauMs: 1,
  synaptotagminHalfActivationMicroMolar: 12,
  synaptotagminHillCoefficient: 4,
  snarePrimingRatePerMs: 0.35,
  snareRecoveryRatePerMs: 0.02,
  snareFusionCouplingFraction: 0.8,
  minimumFusionProbability: 0.05,
};

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class PresynapticCalciumReleaseEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.PresynapticCalciumReleaseEngine.v1' as const,config:{...this.config},runtime:structuredClone({calciumChannelOpenFraction:this.calciumChannelOpenFraction,calciumNanodomainMicroMolar:this.calciumNanodomainMicroMolar,snareReadyFraction:this.snareReadyFraction,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<PresynapticCalciumReleaseEngine['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.calciumChannelOpenFraction,cp.runtime.snareReadyFraction],0,1);checkpointRange([cp.runtime.calciumNanodomainMicroMolar],this.config.baselineCalciumMicroMolar);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.calciumChannelOpenFraction=cp.runtime.calciumChannelOpenFraction;this.calciumNanodomainMicroMolar=cp.runtime.calciumNanodomainMicroMolar;this.snareReadyFraction=cp.runtime.snareReadyFraction;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: PresynapticCalciumReleaseConfig;
  private calciumChannelOpenFraction = 0;
  private calciumNanodomainMicroMolar: number;
  private snareReadyFraction = 1;
  private lastResult: PresynapticCalciumReleaseResult;

  constructor(custom?: Partial<PresynapticCalciumReleaseConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.calciumNanodomainMicroMolar = this.config.baselineCalciumMicroMolar;
    this.lastResult = this.createEmptyResult(-65);
  }

  public getConfig(): PresynapticCalciumReleaseConfig {
    return { ...this.config };
  }

  public getState(): PresynapticCalciumReleaseResult {
    return { ...this.lastResult };
  }

  public step(
    presynapticVoltageMv: number,
    dtMs: number,
    atpMultiplier = 1,
  ): PresynapticCalciumReleaseResult {
    if (!Number.isFinite(presynapticVoltageMv)) {
      throw new Error('Presynaptic voltage must be finite');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }
    if (!Number.isFinite(atpMultiplier) || atpMultiplier < 0) {
      throw new Error('atpMultiplier must be finite and non-negative');
    }

    const activationInf =
      1 /
      (1 +
        Math.exp(
          -(presynapticVoltageMv - this.config.activationHalfVoltageMv) /
            this.config.activationSlopeMv,
        ));
    const activationAlpha =
      1 - Math.exp(-dtMs / this.config.activationTauMs);
    this.calciumChannelOpenFraction +=
      (activationInf - this.calciumChannelOpenFraction) * activationAlpha;

    const calciumCurrentNa =
      this.config.calciumConductanceUs *
      this.calciumChannelOpenFraction ** 2 *
      (presynapticVoltageMv - this.config.calciumReversalPotentialMv);

    const influxRate =
      Math.max(0, -calciumCurrentNa) *
      this.config.calciumInfluxScaleMicroMolarPerNanoAmpMs;
    const clearanceRate =
      (this.calciumNanodomainMicroMolar -
        this.config.baselineCalciumMicroMolar) /
      this.config.calciumClearanceTauMs;
    this.calciumNanodomainMicroMolar = Math.max(
      this.config.baselineCalciumMicroMolar,
      this.calciumNanodomainMicroMolar + (influxRate - clearanceRate) * dtMs,
    );

    const calciumPower = Math.pow(
      this.calciumNanodomainMicroMolar,
      this.config.synaptotagminHillCoefficient,
    );
    const halfPower = Math.pow(
      this.config.synaptotagminHalfActivationMicroMolar,
      this.config.synaptotagminHillCoefficient,
    );
    const synaptotagminBoundFraction =
      calciumPower / (halfPower + calciumPower);

    this.snareReadyFraction = Math.min(
      1,
      Math.max(
        0,
        this.snareReadyFraction +
          this.config.snarePrimingRatePerMs *
            (1 - this.snareReadyFraction) *
            dtMs -
          this.config.snareRecoveryRatePerMs *
            this.snareReadyFraction *
            dtMs,
      ),
    );

    const atpFactor = Math.min(1, Math.max(0, atpMultiplier));
    const fusionProbability = Math.min(
      1,
      synaptotagminBoundFraction *
        this.snareReadyFraction *
        atpFactor,
    );

    this.lastResult = {
      presynapticVoltageMv,
      calciumChannelOpenFraction: this.calciumChannelOpenFraction,
      calciumCurrentNa,
      calciumNanodomainMicroMolar: this.calciumNanodomainMicroMolar,
      synaptotagminBoundFraction,
      snareReadyFraction: this.snareReadyFraction,
      fusionProbability,
      fusionTriggered: fusionProbability >= this.config.minimumFusionProbability,
    };

    return this.getState();
  }

  public registerFusion(fusionFraction: number): void {
    if (!Number.isFinite(fusionFraction) || fusionFraction < 0 || fusionFraction > 1) {
      throw new Error('fusionFraction must be between 0 and 1');
    }
    this.snareReadyFraction = Math.max(
      0,
      this.snareReadyFraction -
        fusionFraction * this.config.snareFusionCouplingFraction,
    );
    this.lastResult = {
      ...this.lastResult,
      snareReadyFraction: this.snareReadyFraction,
      fusionProbability: Math.min(
        this.lastResult.fusionProbability,
        this.lastResult.fusionProbability * this.snareReadyFraction,
      ),
    };
  }

  public reset(): void {
    this.calciumChannelOpenFraction = 0;
    this.calciumNanodomainMicroMolar = this.config.baselineCalciumMicroMolar;
    this.snareReadyFraction = 1;
    this.lastResult = this.createEmptyResult(-65);
  }

  private createEmptyResult(presynapticVoltageMv: number): PresynapticCalciumReleaseResult {
    return {
      presynapticVoltageMv,
      calciumChannelOpenFraction: 0,
      calciumCurrentNa: 0,
      calciumNanodomainMicroMolar: this.config.baselineCalciumMicroMolar,
      synaptotagminBoundFraction: 0,
      snareReadyFraction: 1,
      fusionProbability: 0,
      fusionTriggered: false,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.calciumConductanceUs,
      this.config.activationSlopeMv,
      this.config.activationTauMs,
      this.config.calciumInfluxScaleMicroMolarPerNanoAmpMs,
      this.config.calciumClearanceTauMs,
      this.config.synaptotagminHalfActivationMicroMolar,
      this.config.synaptotagminHillCoefficient,
      this.config.snarePrimingRatePerMs,
      this.config.snareRecoveryRatePerMs,
      this.config.snareFusionCouplingFraction,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Presynaptic calcium-release parameters must be positive and finite');
    }
    if (
      !Number.isFinite(this.config.calciumReversalPotentialMv) ||
      !Number.isFinite(this.config.activationHalfVoltageMv) ||
      !Number.isFinite(this.config.baselineCalciumMicroMolar) ||
      this.config.baselineCalciumMicroMolar < 0 ||
      this.config.minimumFusionProbability < 0 ||
      this.config.minimumFusionProbability > 1
    ) {
      throw new Error('Presynaptic calcium-release parameters are invalid');
    }
  }
}
