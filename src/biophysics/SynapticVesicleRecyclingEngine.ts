/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 10: synaptic vesicle retrieval, uncoating, refilling and pool recovery.
 *
 * এটি clathrin-mediated synaptic vesicle recycling-এর aggregate kinetic engine।
 * Dynamin-like fission, ATP-dependent uncoating এবং proton-gradient-dependent
 * neurotransmitter refilling-কে আলাদা ধারাবাহিক state হিসেবে রাখা হয়েছে।
 */

export interface SynapticVesicleRecyclingConfig {
  endocytosisTauMs: number;
  scissionTauMs: number;
  uncoatingTauMs: number;
  refillingTauMs: number;
  energySensitivity: number;
}

export interface SynapticVesicleRecyclingState {
  fusedVesiclesPending: number;
  clathrinCoatedVesicles: number;
  uncoatingVesicles: number;
  refillingVesicles: number;
  recycledVesiclesReady: number;
  completedRecyclingVesicles: number;
  energyFactor: number;
}

export interface SynapticVesicleRecyclingResult extends SynapticVesicleRecyclingState {
  dtMs: number;
  atpMultiplier: number;
  endocytosedVesicles: number;
  scissionCompletedVesicles: number;
  uncoatedVesicles: number;
  refilledVesicles: number;
}

const DEFAULT_CONFIG: SynapticVesicleRecyclingConfig = {
  endocytosisTauMs: 20,
  scissionTauMs: 5,
  uncoatingTauMs: 20,
  refillingTauMs: 40,
  energySensitivity: 1,
};

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class SynapticVesicleRecyclingEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.SynapticVesicleRecyclingEngine.v1' as const,config:{...this.config},runtime:structuredClone({fusedVesiclesPending:this.fusedVesiclesPending,clathrinCoatedVesicles:this.clathrinCoatedVesicles,uncoatingVesicles:this.uncoatingVesicles,refillingVesicles:this.refillingVesicles,recycledVesiclesReady:this.recycledVesiclesReady,completedRecyclingVesicles:this.completedRecyclingVesicles,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<SynapticVesicleRecyclingEngine['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.fusedVesiclesPending,cp.runtime.clathrinCoatedVesicles,cp.runtime.uncoatingVesicles,cp.runtime.refillingVesicles,cp.runtime.recycledVesiclesReady,cp.runtime.completedRecyclingVesicles]);checkpointRange([cp.runtime.lastResult.energyFactor],0,1);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.fusedVesiclesPending=cp.runtime.fusedVesiclesPending;this.clathrinCoatedVesicles=cp.runtime.clathrinCoatedVesicles;this.uncoatingVesicles=cp.runtime.uncoatingVesicles;this.refillingVesicles=cp.runtime.refillingVesicles;this.recycledVesiclesReady=cp.runtime.recycledVesiclesReady;this.completedRecyclingVesicles=cp.runtime.completedRecyclingVesicles;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: SynapticVesicleRecyclingConfig;
  private fusedVesiclesPending = 0;
  private clathrinCoatedVesicles = 0;
  private uncoatingVesicles = 0;
  private refillingVesicles = 0;
  private recycledVesiclesReady = 0;
  private completedRecyclingVesicles = 0;
  private lastResult: SynapticVesicleRecyclingResult;

  constructor(custom?: Partial<SynapticVesicleRecyclingConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult(0, 1);
  }

  public getConfig(): SynapticVesicleRecyclingConfig {
    return { ...this.config };
  }

  public getState(): SynapticVesicleRecyclingState {
    return {
      fusedVesiclesPending: this.fusedVesiclesPending,
      clathrinCoatedVesicles: this.clathrinCoatedVesicles,
      uncoatingVesicles: this.uncoatingVesicles,
      refillingVesicles: this.refillingVesicles,
      recycledVesiclesReady: this.recycledVesiclesReady,
      completedRecyclingVesicles: this.completedRecyclingVesicles,
      energyFactor: this.lastResult.energyFactor,
    };
  }

  public registerFusion(vesicleCount: number): void {
    if (!Number.isFinite(vesicleCount) || vesicleCount < 0) {
      throw new Error('vesicleCount must be finite and non-negative');
    }
    this.fusedVesiclesPending += vesicleCount;
  }

  public step(dtMs: number, atpMultiplier = 1): SynapticVesicleRecyclingResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }
    if (!Number.isFinite(atpMultiplier) || atpMultiplier < 0) {
      throw new Error('atpMultiplier must be finite and non-negative');
    }

    const boundedAtp = Math.min(1, Math.max(0, atpMultiplier));
    const energyFactor = boundedAtp ** this.config.energySensitivity;

    const endocytosedVesicles = this.transfer(
      this.fusedVesiclesPending,
      dtMs,
      this.config.endocytosisTauMs,
    );
    this.fusedVesiclesPending -= endocytosedVesicles;
    this.clathrinCoatedVesicles += endocytosedVesicles;

    const scissionCompletedVesicles = this.transfer(
      this.clathrinCoatedVesicles,
      dtMs,
      this.config.scissionTauMs,
    );
    this.clathrinCoatedVesicles -= scissionCompletedVesicles;
    this.uncoatingVesicles += scissionCompletedVesicles;

    const uncoatedVesicles = this.transfer(
      this.uncoatingVesicles,
      dtMs * energyFactor,
      this.config.uncoatingTauMs,
    );
    this.uncoatingVesicles -= uncoatedVesicles;
    this.refillingVesicles += uncoatedVesicles;

    const refilledVesicles = this.transfer(
      this.refillingVesicles,
      dtMs * energyFactor,
      this.config.refillingTauMs,
    );
    this.refillingVesicles -= refilledVesicles;
    this.recycledVesiclesReady += refilledVesicles;
    this.completedRecyclingVesicles += refilledVesicles;

    this.lastResult = {
      dtMs,
      atpMultiplier: boundedAtp,
      ...this.getState(),
      energyFactor,
      endocytosedVesicles,
      scissionCompletedVesicles,
      uncoatedVesicles,
      refilledVesicles,
    };
    return { ...this.lastResult };
  }

  public consumeReadyVesicles(maxVesicles = Number.POSITIVE_INFINITY): number {
    if (!Number.isFinite(maxVesicles) && maxVesicles !== Number.POSITIVE_INFINITY) {
      throw new Error('maxVesicles must be finite or positive infinity');
    }
    if (maxVesicles < 0) {
      throw new Error('maxVesicles must be non-negative');
    }
    const consumed = Math.min(this.recycledVesiclesReady, maxVesicles);
    this.recycledVesiclesReady -= consumed;
    return consumed;
  }

  public reset(): void {
    this.fusedVesiclesPending = 0;
    this.clathrinCoatedVesicles = 0;
    this.uncoatingVesicles = 0;
    this.refillingVesicles = 0;
    this.recycledVesiclesReady = 0;
    this.completedRecyclingVesicles = 0;
    this.lastResult = this.createEmptyResult(0, 1);
  }

  private transfer(available: number, dtMs: number, tauMs: number): number {
    if (available <= 0 || dtMs <= 0) {
      return 0;
    }
    const fraction = 1 - Math.exp(-dtMs / tauMs);
    return Math.min(available, available * Math.max(0, Math.min(1, fraction)));
  }

  private createEmptyResult(dtMs: number, atpMultiplier: number): SynapticVesicleRecyclingResult {
    return {
      dtMs,
      atpMultiplier,
      fusedVesiclesPending: this.fusedVesiclesPending,
      clathrinCoatedVesicles: this.clathrinCoatedVesicles,
      uncoatingVesicles: this.uncoatingVesicles,
      refillingVesicles: this.refillingVesicles,
      recycledVesiclesReady: this.recycledVesiclesReady,
      completedRecyclingVesicles: this.completedRecyclingVesicles,
      energyFactor: Math.max(0, Math.min(1, atpMultiplier)),
      endocytosedVesicles: 0,
      scissionCompletedVesicles: 0,
      uncoatedVesicles: 0,
      refilledVesicles: 0,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.endocytosisTauMs,
      this.config.scissionTauMs,
      this.config.uncoatingTauMs,
      this.config.refillingTauMs,
      this.config.energySensitivity,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Synaptic vesicle recycling parameters must be positive and finite');
    }
  }
}
