/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 16: Ca2+-dependent Hebbian LTP/LTD.
 *
 * High postsynaptic Ca2+ favors kinase/CaMKII-like potentiation and AMPA
 * gain. Lower sustained Ca2+ favors phosphatase-like depression. The engine
 * retains a continuous synaptic weight rather than a static memory table.
 *
 * This is a reduced-order plasticity rule, not an exact molecular simulation.
 */

export type PlasticityDirection = 'potentiation' | 'depression' | 'stable';

export interface SynapticPlasticityConfig {
  baselineWeight: number;
  minWeight: number;
  maxWeight: number;
  ltpCaThresholdMicroMolar: number;
  ltdCaThresholdMicroMolar: number;
  ltpRatePerMs: number;
  ltdRatePerMs: number;
  proteinSynthesisTauMs: number;
  metaplasticityTauMs: number;
}

export interface SynapticPlasticityInput {
  nmdaCalciumMicroMolar: number;
  postsynapticCalciumMicroMolar: number;
  retrogradeSuppression: number;
  dtMs: number;
}

export interface SynapticPlasticityResult {
  weight: number;
  weightChange: number;
  direction: PlasticityDirection;
  kinaseActivation: number;
  phosphataseActivation: number;
  ampaGain: number;
  proteinSynthesisFraction: number;
  retrogradeSuppression: number;
}

const DEFAULT_CONFIG: SynapticPlasticityConfig = {
  baselineWeight: 1,
  minWeight: 0.25,
  maxWeight: 3,
  ltpCaThresholdMicroMolar: 3,
  ltdCaThresholdMicroMolar: 0.7,
  ltpRatePerMs: 0.006,
  ltdRatePerMs: 0.0025,
  proteinSynthesisTauMs: 5000,
  metaplasticityTauMs: 10000,
};

import {checkpointTree,checkpointRange,compatibleConfig,checkpointChoice} from './checkpointValidation';

export class SynapticPlasticityEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.SynapticPlasticityEngine.v1' as const,config:{...this.config},runtime:structuredClone({weight:this.weight,proteinSynthesisFraction:this.proteinSynthesisFraction,plasticityThresholdShift:this.plasticityThresholdShift,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<SynapticPlasticityEngine['exportCheckpoint']> {
    const direction=checkpointChoice((input as ReturnType<SynapticPlasticityEngine['exportCheckpoint']>)?.runtime?.lastResult?.direction,['potentiation','depression','stable']);
    const template=this.exportCheckpoint();template.runtime.lastResult.direction=direction;
    const cp=checkpointTree(input,template);
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.weight],this.config.minWeight,this.config.maxWeight);checkpointRange([cp.runtime.proteinSynthesisFraction],0,1);checkpointRange([cp.runtime.plasticityThresholdShift],-.1,.15);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.weight=cp.runtime.weight;this.proteinSynthesisFraction=cp.runtime.proteinSynthesisFraction;this.plasticityThresholdShift=cp.runtime.plasticityThresholdShift;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: SynapticPlasticityConfig;
  private weight: number;
  private proteinSynthesisFraction = 0;
  private plasticityThresholdShift = 0;
  private lastResult: SynapticPlasticityResult;

  constructor(custom?: Partial<SynapticPlasticityConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.weight = this.config.baselineWeight;
    this.lastResult = this.createEmptyResult();
  }

  public getWeight(): number {
    return this.weight;
  }

  public getState(): SynapticPlasticityResult {
    return { ...this.lastResult };
  }

  public step(input: SynapticPlasticityInput): SynapticPlasticityResult {
    const { nmdaCalciumMicroMolar, postsynapticCalciumMicroMolar, retrogradeSuppression, dtMs } = input;
    if (!Number.isFinite(nmdaCalciumMicroMolar) || nmdaCalciumMicroMolar < 0) {
      throw new Error('nmdaCalciumMicroMolar must be finite and non-negative');
    }
    if (!Number.isFinite(postsynapticCalciumMicroMolar) || postsynapticCalciumMicroMolar < 0) {
      throw new Error('postsynapticCalciumMicroMolar must be finite and non-negative');
    }
    if (!Number.isFinite(retrogradeSuppression) || retrogradeSuppression < 0 || retrogradeSuppression > 1) {
      throw new Error('retrogradeSuppression must be between 0 and 1');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const effectiveLtpThreshold =
      this.config.ltpCaThresholdMicroMolar * (1 + this.plasticityThresholdShift);
    const effectiveLtdThreshold =
      this.config.ltdCaThresholdMicroMolar * (1 + this.plasticityThresholdShift);

    const kinaseActivation = this.hill(
      nmdaCalciumMicroMolar,
      effectiveLtpThreshold,
      4,
    );
    const phosphataseActivation = this.hill(
      nmdaCalciumMicroMolar,
      effectiveLtdThreshold,
      2,
    ) * (1 - kinaseActivation);

    let delta = 0;
    let direction: PlasticityDirection = 'stable';

    if (nmdaCalciumMicroMolar >= effectiveLtpThreshold) {
      delta = this.config.ltpRatePerMs * kinaseActivation * dtMs;
      direction = 'potentiation';
    } else if (nmdaCalciumMicroMolar >= effectiveLtdThreshold) {
      delta = -this.config.ltdRatePerMs * phosphataseActivation * dtMs;
      direction = 'depression';
    }

    const previousWeight = this.weight;
    this.weight = Math.min(
      this.config.maxWeight,
      Math.max(this.config.minWeight, this.weight + delta),
    );

    const weightChange = this.weight - previousWeight;

    const synthesisTarget = direction === 'potentiation'
      ? kinaseActivation
      : 0;
    const synthesisAlpha = 1 - Math.exp(-dtMs / this.config.proteinSynthesisTauMs);
    this.proteinSynthesisFraction +=
      (synthesisTarget - this.proteinSynthesisFraction) * synthesisAlpha;

    const shiftTarget =
      this.weight > this.config.baselineWeight * 1.25
        ? 0.15
        : this.weight < this.config.baselineWeight * 0.8
          ? -0.1
          : 0;
    const shiftAlpha = 1 - Math.exp(-dtMs / this.config.metaplasticityTauMs);
    this.plasticityThresholdShift +=
      (shiftTarget - this.plasticityThresholdShift) * shiftAlpha;

    this.lastResult = {
      weight: this.weight,
      weightChange,
      direction,
      kinaseActivation,
      phosphataseActivation,
      ampaGain: this.weight,
      proteinSynthesisFraction: this.proteinSynthesisFraction,
      retrogradeSuppression,
    };
    return this.getState();
  }

  public reset(): void {
    this.weight = this.config.baselineWeight;
    this.proteinSynthesisFraction = 0;
    this.plasticityThresholdShift = 0;
    this.lastResult = this.createEmptyResult();
  }

  private hill(value: number, half: number, n: number): number {
    const power = value ** n;
    return power / (half ** n + power);
  }

  private validateConfig(): void {
    if (
      !Number.isFinite(this.config.baselineWeight) ||
      !Number.isFinite(this.config.minWeight) ||
      !Number.isFinite(this.config.maxWeight) ||
      this.config.minWeight <= 0 ||
      this.config.maxWeight <= this.config.minWeight ||
      this.config.baselineWeight < this.config.minWeight ||
      this.config.baselineWeight > this.config.maxWeight
    ) {
      throw new Error('Invalid synaptic plasticity weight bounds');
    }
    const positive = [
      this.config.ltpCaThresholdMicroMolar,
      this.config.ltdCaThresholdMicroMolar,
      this.config.ltpRatePerMs,
      this.config.ltdRatePerMs,
      this.config.proteinSynthesisTauMs,
      this.config.metaplasticityTauMs,
    ];
    if (!positive.every((v) => Number.isFinite(v) && v > 0)) {
      throw new Error('Synaptic plasticity parameters must be positive and finite');
    }
  }

  private createEmptyResult(): SynapticPlasticityResult {
    return {
      weight: this.weight,
      weightChange: 0,
      direction: 'stable',
      kinaseActivation: 0,
      phosphataseActivation: 0,
      ampaGain: this.weight,
      proteinSynthesisFraction: 0,
      retrogradeSuppression: 0,
    };
  }
}
