/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 15: postsynaptic-to-presynaptic retrograde signaling.
 *
 * 2-AG and NO are represented as aggregate diffusible state variables.
 * 2-AG synthesis is driven by postsynaptic Ca2+/Gq-like activation and
 * suppresses presynaptic release through a CB1-like aggregate response.
 * NO is modeled as a parallel diffusible retrograde signal.
 *
 * This is a reduced-order biochemical model, not molecular dynamics.
 */

export interface RetrogradeSignalingConfig {
  endocannabinoidCaHalfMicroMolar: number;
  endocannabinoidGqHalfFraction: number;
  synthesisTauMs: number;
  clearanceTauMs: number;
  cb1SuppressionMax: number;
  noCaHalfMicroMolar: number;
  noProductionPerMs: number;
  noClearanceTauMs: number;
  noPresynapticModulationMax: number;
}

export interface RetrogradeSignalingInput {
  postsynapticCalciumMicroMolar: number;
  postsynapticGqActiveFraction: number;
  dtMs: number;
}

export interface RetrogradeSignalingResult {
  endocannabinoidSynthesisSignal: number;
  twoAgFraction: number;
  noFraction: number;
  cb1SuppressionFraction: number;
  noPresynapticModulationFraction: number;
  totalPresynapticReleaseSuppression: number;
}

const DEFAULT_CONFIG: RetrogradeSignalingConfig = {
  endocannabinoidCaHalfMicroMolar: 0.7,
  endocannabinoidGqHalfFraction: 0.35,
  synthesisTauMs: 20,
  clearanceTauMs: 80,
  cb1SuppressionMax: 0.8,
  noCaHalfMicroMolar: 1,
  noProductionPerMs: 0.08,
  noClearanceTauMs: 50,
  noPresynapticModulationMax: 0.25,
};

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class RetrogradeSignalingEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.RetrogradeSignalingEngine.v1' as const,config:{...this.config},runtime:structuredClone({twoAgFraction:this.twoAgFraction,noFraction:this.noFraction,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<RetrogradeSignalingEngine['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.twoAgFraction,cp.runtime.noFraction,cp.runtime.lastResult.totalPresynapticReleaseSuppression],0,1);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.twoAgFraction=cp.runtime.twoAgFraction;this.noFraction=cp.runtime.noFraction;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: RetrogradeSignalingConfig;
  private twoAgFraction = 0;
  private noFraction = 0;
  private lastResult: RetrogradeSignalingResult;

  constructor(custom?: Partial<RetrogradeSignalingConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public getState(): RetrogradeSignalingResult {
    return { ...this.lastResult };
  }

  public step(input: RetrogradeSignalingInput): RetrogradeSignalingResult {
    const { postsynapticCalciumMicroMolar, postsynapticGqActiveFraction, dtMs } = input;
    if (!Number.isFinite(postsynapticCalciumMicroMolar) || postsynapticCalciumMicroMolar < 0) {
      throw new Error('postsynapticCalciumMicroMolar must be finite and non-negative');
    }
    if (!Number.isFinite(postsynapticGqActiveFraction) || postsynapticGqActiveFraction < 0 || postsynapticGqActiveFraction > 1) {
      throw new Error('postsynapticGqActiveFraction must be between 0 and 1');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const caSignal = this.hill(
      postsynapticCalciumMicroMolar,
      this.config.endocannabinoidCaHalfMicroMolar,
      2,
    );
    const gqSignal = this.hill(
      postsynapticGqActiveFraction,
      this.config.endocannabinoidGqHalfFraction,
      2,
    );
    const synthesisSignal = Math.min(1, 0.65 * caSignal + 0.35 * gqSignal);

    const synthesisAlpha = 1 - Math.exp(-dtMs / this.config.synthesisTauMs);
    const clearanceAlpha = 1 - Math.exp(-dtMs / this.config.clearanceTauMs);
    this.twoAgFraction +=
      (synthesisSignal - this.twoAgFraction) * synthesisAlpha -
      this.twoAgFraction * clearanceAlpha * 0.35;
    this.twoAgFraction = this.clamp(this.twoAgFraction);

    const noProduction = this.config.noProductionPerMs *
      this.hill(postsynapticCalciumMicroMolar, this.config.noCaHalfMicroMolar, 2) * dtMs;
    const noClearance = this.noFraction *
      (1 - Math.exp(-dtMs / this.config.noClearanceTauMs));
    this.noFraction = this.clamp(this.noFraction + noProduction - noClearance);

    const cb1SuppressionFraction =
      this.config.cb1SuppressionMax * this.twoAgFraction;
    const noPresynapticModulationFraction =
      this.config.noPresynapticModulationMax * this.noFraction;
    const totalPresynapticReleaseSuppression = this.clamp(
      cb1SuppressionFraction + noPresynapticModulationFraction,
    );

    this.lastResult = {
      endocannabinoidSynthesisSignal: synthesisSignal,
      twoAgFraction: this.twoAgFraction,
      noFraction: this.noFraction,
      cb1SuppressionFraction,
      noPresynapticModulationFraction,
      totalPresynapticReleaseSuppression,
    };
    return this.getState();
  }

  public reset(): void {
    this.twoAgFraction = 0;
    this.noFraction = 0;
    this.lastResult = this.createEmptyResult();
  }

  private hill(value: number, half: number, n: number): number {
    const power = value ** n;
    return power / (half ** n + power);
  }

  private clamp(value: number): number {
    return Math.min(1, Math.max(0, value));
  }

  private validateConfig(): void {
    const positive = [
      this.config.endocannabinoidCaHalfMicroMolar,
      this.config.endocannabinoidGqHalfFraction,
      this.config.synthesisTauMs,
      this.config.clearanceTauMs,
      this.config.noCaHalfMicroMolar,
      this.config.noProductionPerMs,
      this.config.noClearanceTauMs,
    ];
    if (!positive.every((v) => Number.isFinite(v) && v > 0)) {
      throw new Error('Retrograde signaling configuration must be positive and finite');
    }
    if (
      !Number.isFinite(this.config.cb1SuppressionMax) ||
      this.config.cb1SuppressionMax < 0 ||
      this.config.cb1SuppressionMax > 1 ||
      !Number.isFinite(this.config.noPresynapticModulationMax) ||
      this.config.noPresynapticModulationMax < 0 ||
      this.config.noPresynapticModulationMax > 1
    ) {
      throw new Error('Retrograde modulation limits must be between 0 and 1');
    }
  }

  private createEmptyResult(): RetrogradeSignalingResult {
    return {
      endocannabinoidSynthesisSignal: 0,
      twoAgFraction: 0,
      noFraction: 0,
      cb1SuppressionFraction: 0,
      noPresynapticModulationFraction: 0,
      totalPresynapticReleaseSuppression: 0,
    };
  }
}
