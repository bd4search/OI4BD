/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 14: closed neurotransmitter lifecycle for Glutamate and GABA.
 *
 * Synthesis -> vesicle loading/storage -> release -> cleft -> reuptake ->
 * degradation/recycling -> precursor pool.
 *
 * Transporters and enzymes are represented as aggregate kinetic states rather
 * than individual molecular structures or isoform-specific simulations.
 */

export type LifecycleTransmitter = 'Glutamate' | 'GABA';

export interface NeurotransmitterLifecycleConfig {
  transmitter: LifecycleTransmitter;
  moleculesPerVesicle: number;
  synthesisTauMs: number;
  loadingTauMs: number;
  reuptakeTauMs: number;
  degradationTauMs: number;
  cleftVolumeScale: number;
  precursorSupplyPerMs: number;
  atpSensitivity: number;
}

export interface NeurotransmitterLifecycleResult {
  transmitter: LifecycleTransmitter;
  precursorPoolMolecules: number;
  synthesizedMolecules: number;
  vesicleStoredMolecules: number;
  loadedFraction: number;
  releasedMolecules: number;
  cleftConcentrationMm: number;
  reuptakeFluxMolecules: number;
  degradationFluxMolecules: number;
  recycledPrecursorMolecules: number;
  dtMs: number;
  atpMultiplier: number;
}

const DEFAULTS: Record<LifecycleTransmitter, Omit<NeurotransmitterLifecycleConfig, 'transmitter'>> = {
  Glutamate: {
    moleculesPerVesicle: 3000,
    synthesisTauMs: 40,
    loadingTauMs: 8,
    reuptakeTauMs: 1.8,
    degradationTauMs: 250,
    cleftVolumeScale: 0.0000267,
    precursorSupplyPerMs: 120,
    atpSensitivity: 1,
  },
  GABA: {
    moleculesPerVesicle: 3000,
    synthesisTauMs: 50,
    loadingTauMs: 10,
    reuptakeTauMs: 2.2,
    degradationTauMs: 180,
    cleftVolumeScale: 0.0000267,
    precursorSupplyPerMs: 100,
    atpSensitivity: 1,
  },
};

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class NeurotransmitterLifecycleEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.NeurotransmitterLifecycleEngine.v1' as const,config:{...this.config},runtime:structuredClone({precursorPoolMolecules:this.precursorPoolMolecules,vesicleStoredMolecules:this.vesicleStoredMolecules,loadedFraction:this.loadedFraction,cleftConcentrationMm:this.cleftConcentrationMm,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<NeurotransmitterLifecycleEngine['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.precursorPoolMolecules],0,180000);checkpointRange([cp.runtime.vesicleStoredMolecules],0,120000);checkpointRange([cp.runtime.loadedFraction],0,1);checkpointRange([cp.runtime.cleftConcentrationMm]);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.precursorPoolMolecules=cp.runtime.precursorPoolMolecules;this.vesicleStoredMolecules=cp.runtime.vesicleStoredMolecules;this.loadedFraction=cp.runtime.loadedFraction;this.cleftConcentrationMm=cp.runtime.cleftConcentrationMm;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: NeurotransmitterLifecycleConfig;
  private precursorPoolMolecules = 90000;
  private vesicleStoredMolecules = 90000;
  private loadedFraction = 1;
  private cleftConcentrationMm = 0;
  private lastResult: NeurotransmitterLifecycleResult;

  constructor(
    transmitter: LifecycleTransmitter = 'Glutamate',
    custom?: Partial<NeurotransmitterLifecycleConfig>,
  ) {
    this.config = { transmitter, ...DEFAULTS[transmitter], ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult(0, 1);
  }

  public getConfig(): NeurotransmitterLifecycleConfig {
    return { ...this.config };
  }

  public getState(): NeurotransmitterLifecycleResult {
    return { ...this.lastResult };
  }

  public step(
    dtMs: number,
    releasedMolecules = 0,
    atpMultiplier = 1,
  ): NeurotransmitterLifecycleResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }
    if (!Number.isFinite(releasedMolecules) || releasedMolecules < 0) {
      throw new Error('releasedMolecules must be finite and non-negative');
    }
    if (!Number.isFinite(atpMultiplier) || atpMultiplier < 0) {
      throw new Error('atpMultiplier must be finite and non-negative');
    }

    const atp = Math.min(1, Math.max(0, atpMultiplier));
    const energyFactor = atp ** this.config.atpSensitivity;

    const synthesisFlux = Math.min(
      this.config.precursorSupplyPerMs * energyFactor * dtMs,
      Math.max(0, 180000 - this.precursorPoolMolecules),
    );
    this.precursorPoolMolecules += synthesisFlux;

    const loadingCapacity = Math.max(
      0,
      120000 - this.vesicleStoredMolecules,
    );
    const loadingFlux = Math.min(
      loadingCapacity,
      this.precursorPoolMolecules *
        (1 - Math.exp(-(dtMs * Math.max(0.05, energyFactor)) / this.config.loadingTauMs)),
    );
    this.precursorPoolMolecules -= loadingFlux;
    this.vesicleStoredMolecules += loadingFlux;
    this.loadedFraction = Math.min(
      1,
      this.vesicleStoredMolecules / 120000,
    );

    const release = Math.min(releasedMolecules, this.vesicleStoredMolecules);
    this.vesicleStoredMolecules -= release;

    const cleftAddition =
      release * this.config.cleftVolumeScale;
    this.cleftConcentrationMm += cleftAddition;

    const reuptakeFlux = Math.min(
      this.cleftConcentrationMm,
      this.cleftConcentrationMm *
        (1 - Math.exp(-dtMs / this.config.reuptakeTauMs)),
    );
    this.cleftConcentrationMm = Math.max(
      0,
      this.cleftConcentrationMm - reuptakeFlux,
    );

    const degradationFlux = Math.min(
      this.precursorPoolMolecules,
      this.precursorPoolMolecules *
        (1 - Math.exp(-dtMs / this.config.degradationTauMs)) *
        0.02,
    );
    this.precursorPoolMolecules -= degradationFlux;
    const recycledPrecursorMolecules = reuptakeFlux * 1000;
    this.precursorPoolMolecules = Math.min(
      180000,
      this.precursorPoolMolecules + recycledPrecursorMolecules,
    );

    const refillFlux = Math.min(
      120000 - this.vesicleStoredMolecules,
      this.precursorPoolMolecules *
        (1 - Math.exp(-dtMs / this.config.synthesisTauMs)),
    );
    this.precursorPoolMolecules -= refillFlux;
    this.vesicleStoredMolecules += refillFlux;
    this.loadedFraction = Math.min(
      1,
      this.vesicleStoredMolecules / 120000,
    );

    this.lastResult = {
      transmitter: this.config.transmitter,
      precursorPoolMolecules: this.precursorPoolMolecules,
      synthesizedMolecules: synthesisFlux,
      vesicleStoredMolecules: this.vesicleStoredMolecules,
      loadedFraction: this.loadedFraction,
      releasedMolecules: release,
      cleftConcentrationMm: this.cleftConcentrationMm,
      reuptakeFluxMolecules: reuptakeFlux,
      degradationFluxMolecules: degradationFlux,
      recycledPrecursorMolecules,
      dtMs,
      atpMultiplier: atp,
    };
    return this.getState();
  }

  public reset(): void {
    this.precursorPoolMolecules = 90000;
    this.vesicleStoredMolecules = 90000;
    this.loadedFraction = 1;
    this.cleftConcentrationMm = 0;
    this.lastResult = this.createEmptyResult(0, 1);
  }

  private createEmptyResult(
    dtMs: number,
    atpMultiplier: number,
  ): NeurotransmitterLifecycleResult {
    return {
      transmitter: this.config.transmitter,
      precursorPoolMolecules: this.precursorPoolMolecules,
      synthesizedMolecules: 0,
      vesicleStoredMolecules: this.vesicleStoredMolecules,
      loadedFraction: this.loadedFraction,
      releasedMolecules: 0,
      cleftConcentrationMm: this.cleftConcentrationMm,
      reuptakeFluxMolecules: 0,
      degradationFluxMolecules: 0,
      recycledPrecursorMolecules: 0,
      dtMs,
      atpMultiplier,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.moleculesPerVesicle,
      this.config.synthesisTauMs,
      this.config.loadingTauMs,
      this.config.reuptakeTauMs,
      this.config.degradationTauMs,
      this.config.cleftVolumeScale,
      this.config.precursorSupplyPerMs,
      this.config.atpSensitivity,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Neurotransmitter lifecycle parameters must be positive and finite');
    }
  }
}
