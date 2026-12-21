/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 11: active-zone vesicle docking and molecular priming.
 *
 * এটি RRP-এর vesicle readiness-কে docking → priming → super-priming
 * হিসেবে aggregate kinetic state-এ প্রকাশ করে।
 */

export interface VesicleDockingPrimingConfig {
  dockingTauMs: number;
  primingTauMs: number;
  superPrimingTauMs: number;
  unprimingTauMs: number;
  maxDockedFraction: number;
  maxPrimedFraction: number;
  maxSuperPrimedFraction: number;
  atpSensitivity: number;
}

export interface VesicleDockingPrimingResult {
  availableRrpVesicles: number;
  dockedFraction: number;
  primedFraction: number;
  superPrimedFraction: number;
  dockingFlux: number;
  primingFlux: number;
  superPrimingFlux: number;
  unprimingFlux: number;
  fusionCompetence: number;
  dtMs: number;
  atpMultiplier: number;
}

const DEFAULT_CONFIG: VesicleDockingPrimingConfig = {
  dockingTauMs: 4,
  primingTauMs: 3,
  superPrimingTauMs: 8,
  unprimingTauMs: 120,
  maxDockedFraction: 1,
  maxPrimedFraction: 0.95,
  maxSuperPrimedFraction: 0.65,
  atpSensitivity: 1,
};

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export class VesicleDockingPrimingEngine {
  /** Actual dynamic owners, including cached outputs used by subsequent operations. */
  public exportCheckpoint() {
    return {schema:'oi.VesicleDockingPrimingEngine.v1' as const,config:{...this.config},runtime:structuredClone({dockedFraction:this.dockedFraction,primedFraction:this.primedFraction,superPrimedFraction:this.superPrimedFraction,lastResult:this.lastResult})};
  }
  public validateCheckpoint(input:unknown):ReturnType<VesicleDockingPrimingEngine['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);
    checkpointRange([cp.runtime.dockedFraction,cp.runtime.primedFraction,cp.runtime.superPrimedFraction],0,1);checkpointRange([cp.runtime.lastResult.availableRrpVesicles]);
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input);
    this.dockedFraction=cp.runtime.dockedFraction;this.primedFraction=cp.runtime.primedFraction;this.superPrimedFraction=cp.runtime.superPrimedFraction;this.lastResult=cp.runtime.lastResult;
  }
  private readonly config: VesicleDockingPrimingConfig;
  private dockedFraction = 0;
  private primedFraction = 0;
  private superPrimedFraction = 0;
  private lastResult: VesicleDockingPrimingResult;

  constructor(custom?: Partial<VesicleDockingPrimingConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createResult(0, 0, 1);
  }

  public getConfig(): VesicleDockingPrimingConfig {
    return { ...this.config };
  }

  public getState(): VesicleDockingPrimingResult {
    return { ...this.lastResult };
  }

  public step(
    availableRrpVesicles: number,
    dtMs: number,
    atpMultiplier = 1,
  ): VesicleDockingPrimingResult {
    if (!Number.isFinite(availableRrpVesicles) || availableRrpVesicles < 0) {
      throw new Error('availableRrpVesicles must be finite and non-negative');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }
    if (!Number.isFinite(atpMultiplier) || atpMultiplier < 0) {
      throw new Error('atpMultiplier must be finite and non-negative');
    }

    const boundedAtp = Math.max(0, Math.min(1, atpMultiplier));
    const energyFactor = boundedAtp ** this.config.atpSensitivity;

    const dockingFlux = this.transferToward(
      this.dockedFraction,
      this.config.maxDockedFraction,
      dtMs,
      this.config.dockingTauMs,
    );
    this.dockedFraction = this.clamp01(this.dockedFraction + dockingFlux);

    const primingTarget = Math.min(
      this.config.maxPrimedFraction,
      this.dockedFraction,
    );
    const primingFlux = this.transferToward(
      this.primedFraction,
      primingTarget,
      dtMs * energyFactor,
      this.config.primingTauMs,
    );
    this.primedFraction = this.clamp01(this.primedFraction + primingFlux);

    const superPrimingTarget = Math.min(
      this.config.maxSuperPrimedFraction,
      this.primedFraction,
    );
    const superPrimingFlux = this.transferToward(
      this.superPrimedFraction,
      superPrimingTarget,
      dtMs * energyFactor,
      this.config.superPrimingTauMs,
    );
    this.superPrimedFraction = this.clamp01(
      this.superPrimedFraction + superPrimingFlux,
    );

    const unprimingFlux = this.transferToward(
      this.primedFraction,
      0,
      dtMs,
      this.config.unprimingTauMs,
    );
    this.primedFraction = this.clamp01(this.primedFraction - unprimingFlux);
    this.superPrimedFraction = Math.min(
      this.superPrimedFraction,
      this.primedFraction,
    );

    const fusionCompetence = this.clamp01(
      0.2 * this.dockedFraction +
      0.6 * this.primedFraction +
      0.2 * this.superPrimedFraction,
    );

    this.lastResult = {
      availableRrpVesicles,
      dockedFraction: this.dockedFraction,
      primedFraction: this.primedFraction,
      superPrimedFraction: this.superPrimedFraction,
      dockingFlux,
      primingFlux,
      superPrimingFlux,
      unprimingFlux,
      fusionCompetence,
      dtMs,
      atpMultiplier: boundedAtp,
    };
    return { ...this.lastResult };
  }

  public registerFusion(releasedVesicles: number): void {
    if (!Number.isFinite(releasedVesicles) || releasedVesicles < 0) {
      throw new Error('releasedVesicles must be finite and non-negative');
    }
    const available = this.lastResult.availableRrpVesicles;
    const fraction = available > 0
      ? Math.min(1, releasedVesicles / available)
      : 1;
    this.primedFraction = this.clamp01(
      this.primedFraction * (1 - fraction),
    );
    this.superPrimedFraction = this.clamp01(
      this.superPrimedFraction * (1 - fraction),
    );

    const fusionCompetence = this.clamp01(
      0.2 * this.dockedFraction +
      0.6 * this.primedFraction +
      0.2 * this.superPrimedFraction,
    );

    this.lastResult = {
      ...this.lastResult,
      primedFraction: this.primedFraction,
      superPrimedFraction: this.superPrimedFraction,
      fusionCompetence,
    };
  }

  public reset(): void {
    this.dockedFraction = 0;
    this.primedFraction = 0;
    this.superPrimedFraction = 0;
    this.lastResult = this.createResult(0, 0, 1);
  }

  private transferToward(
    current: number,
    target: number,
    dtMs: number,
    tauMs: number,
  ): number {
    if (dtMs <= 0) return 0;
    const fraction = 1 - Math.exp(-dtMs / tauMs);
    return Math.abs(target - current) * Math.max(0, Math.min(1, fraction));
  }

  private createResult(
    availableRrpVesicles: number,
    dtMs: number,
    atpMultiplier: number,
  ): VesicleDockingPrimingResult {
    return {
      availableRrpVesicles,
      dockedFraction: this.dockedFraction,
      primedFraction: this.primedFraction,
      superPrimedFraction: this.superPrimedFraction,
      dockingFlux: 0,
      primingFlux: 0,
      superPrimingFlux: 0,
      unprimingFlux: 0,
      fusionCompetence: 0,
      dtMs,
      atpMultiplier,
    };
  }

  private clamp01(value: number): number {
    return Math.max(0, Math.min(1, value));
  }

  private validateConfig(): void {
    const positive = [
      this.config.dockingTauMs,
      this.config.primingTauMs,
      this.config.superPrimingTauMs,
      this.config.unprimingTauMs,
      this.config.atpSensitivity,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Vesicle docking/priming parameters must be positive and finite');
    }
    if (
      this.config.maxDockedFraction <= 0 ||
      this.config.maxPrimedFraction <= 0 ||
      this.config.maxPrimedFraction > 1 ||
      this.config.maxSuperPrimedFraction <= 0 ||
      this.config.maxSuperPrimedFraction > 1
    ) {
      throw new Error('Vesicle docking/priming fractions must be within valid bounds');
    }
  }
}
