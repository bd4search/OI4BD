/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 17: activity-dependent homeostatic synaptic scaling.
 *
 * Prolonged deviation of postsynaptic firing from a target set point
 * produces multiplicative scaling of synaptic weight. Multiplicative scaling
 * preserves relative synaptic differences while counteracting runaway LTP or
 * prolonged silencing.
 */

export interface HomeostaticSynapticScalingConfig {
  targetFiringRateHz: number;
  activityTauMs: number;
  scalingTauMs: number;
  maxScalingRatePerMs: number;
  minScale: number;
  maxScale: number;
}

export interface HomeostaticSynapticScalingResult {
  estimatedFiringRateHz: number;
  targetFiringRateHz: number;
  activityError: number;
  scaleFactor: number;
  weightScale: number;
  direction: 'upscale' | 'downscale' | 'stable';
}

const DEFAULT_CONFIG: HomeostaticSynapticScalingConfig = {
  targetFiringRateHz: 5,
  activityTauMs: 1000,
  scalingTauMs: 5000,
  maxScalingRatePerMs: 0.00008,
  minScale: 0.5,
  maxScale: 2,
};

import {checkpointTree,checkpointRange,compatibleConfig,checkpointChoice} from './checkpointValidation';

export class HomeostaticSynapticScalingEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.HomeostaticSynapticScalingEngine.v1' as const,config:{...this.config},runtime:structuredClone({estimatedFiringRateHz:this.estimatedFiringRateHz,scaleFactor:this.scaleFactor,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<HomeostaticSynapticScalingEngine['exportCheckpoint']> {
    const direction=checkpointChoice((input as ReturnType<HomeostaticSynapticScalingEngine['exportCheckpoint']>)?.runtime?.lastResult?.direction,['upscale','downscale','stable']);
    const template=this.exportCheckpoint();template.runtime.lastResult.direction=direction;
    const cp=checkpointTree(input,template);
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.estimatedFiringRateHz]);checkpointRange([cp.runtime.scaleFactor],Math.min(1,this.config.minScale),Math.max(1,this.config.maxScale));
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.estimatedFiringRateHz=cp.runtime.estimatedFiringRateHz;this.scaleFactor=cp.runtime.scaleFactor;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: HomeostaticSynapticScalingConfig;
  private estimatedFiringRateHz = 0;
  private scaleFactor = 1;
  private lastResult: HomeostaticSynapticScalingResult;

  constructor(custom?: Partial<HomeostaticSynapticScalingConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public getScaleFactor(): number {
    return this.scaleFactor;
  }

  public getState(): HomeostaticSynapticScalingResult {
    return { ...this.lastResult };
  }

  public step(firingRateHz: number, dtMs: number): HomeostaticSynapticScalingResult {
    if (!Number.isFinite(firingRateHz) || firingRateHz < 0) {
      throw new Error('firingRateHz must be finite and non-negative');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const activityAlpha = 1 - Math.exp(-dtMs / this.config.activityTauMs);
    this.estimatedFiringRateHz +=
      (firingRateHz - this.estimatedFiringRateHz) * activityAlpha;

    const activityError =
      (this.config.targetFiringRateHz - this.estimatedFiringRateHz) /
      this.config.targetFiringRateHz;

    const direction =
      activityError > 0.05
        ? 'upscale'
        : activityError < -0.05
          ? 'downscale'
          : 'stable';

    const signedRate = Math.max(-1, Math.min(1, activityError));
    const scaleDelta =
      signedRate * this.config.maxScalingRatePerMs * dtMs;
    this.scaleFactor = Math.min(
      this.config.maxScale,
      Math.max(this.config.minScale, this.scaleFactor + scaleDelta),
    );

    this.lastResult = {
      estimatedFiringRateHz: this.estimatedFiringRateHz,
      targetFiringRateHz: this.config.targetFiringRateHz,
      activityError,
      scaleFactor: this.scaleFactor,
      weightScale: this.scaleFactor,
      direction,
    };
    return this.getState();
  }

  public reset(): void {
    this.estimatedFiringRateHz = 0;
    this.scaleFactor = 1;
    this.lastResult = this.createEmptyResult();
  }

  private validateConfig(): void {
    const positive = [
      this.config.targetFiringRateHz,
      this.config.activityTauMs,
      this.config.scalingTauMs,
      this.config.maxScalingRatePerMs,
    ];
    if (!positive.every((v) => Number.isFinite(v) && v > 0)) {
      throw new Error('Homeostatic scaling parameters must be positive and finite');
    }
    if (
      !Number.isFinite(this.config.minScale) ||
      !Number.isFinite(this.config.maxScale) ||
      this.config.minScale <= 0 ||
      this.config.maxScale < this.config.minScale
    ) {
      throw new Error('Invalid homeostatic scaling bounds');
    }
  }

  private createEmptyResult(): HomeostaticSynapticScalingResult {
    return {
      estimatedFiringRateHz: this.estimatedFiringRateHz,
      targetFiringRateHz: this.config.targetFiringRateHz,
      activityError: this.config.targetFiringRateHz / this.config.targetFiringRateHz,
      scaleFactor: this.scaleFactor,
      weightScale: this.scaleFactor,
      direction: 'stable',
    };
  }
}
