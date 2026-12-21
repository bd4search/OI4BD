/**
 * OI4BD Phase 5 — Ser/Thr protein phosphatase
 *
 * Aggregate dephosphorylation mechanism paired with the Phase 4 PKC
 * phosphorylation pool:
 * phosphorylated substrate -> phosphatase activity -> dephosphorylated substrate.
 *
 * This is an aggregate PP1/PP2A-like Ser/Thr phosphatase model. It does not
 * claim isoform-specific holoenzyme composition, substrate recognition or
 * measured human kinetic constants.
 */

export interface ProteinPhosphataseConfig {
  baselineActivityFraction: number;
  maxDephosphorylationCyclesPerMs: number;
  substrateSiteCapacity: number;
}

export interface ProteinPhosphataseResult {
  activitySignal: number;
  activeFraction: number;
  requestedDephosphorylationCycles: number;
  completedDephosphorylationCycles: number;
  dephosphorylationEvents: number;
  phosphorylatedSubstrateSites: number;
}

const DEFAULT_CONFIG: ProteinPhosphataseConfig = {
  baselineActivityFraction: 0.5,
  maxDephosphorylationCyclesPerMs: 2,
  substrateSiteCapacity: 1000,
};

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class ProteinPhosphatase {
  public exportCheckpoint() { return { config: { ...this.config }, activitySignal: this.activitySignal, lastResult: this.getLastResult() }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config); checkpointRange([cp.activitySignal], 0, 1);
    this.activitySignal = cp.activitySignal; this.lastResult = cp.lastResult;
  }
  private readonly config: ProteinPhosphataseConfig;
  private activitySignal = 1;
  private lastResult: ProteinPhosphataseResult;

  constructor(custom?: Partial<ProteinPhosphataseConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public getConfig(): ProteinPhosphataseConfig {
    return { ...this.config };
  }

  public getActivitySignal(): number {
    return this.activitySignal;
  }

  public setActivitySignal(signal: number): void {
    if (!Number.isFinite(signal) || signal < 0 || signal > 1) {
      throw new Error('phosphatase activity signal must be between 0 and 1');
    }
    this.activitySignal = signal;
  }

  public getLastResult(): ProteinPhosphataseResult {
    return { ...this.lastResult };
  }

  public step(
    substrate: {
      getState(): {
        pkcPhosphorylatedSubstrateSites: number;
      };
      dephosphorylateProteinKinaseCSubstrates(events: number): number;
    },
    dtMs: number,
  ): ProteinPhosphataseResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const state = substrate.getState();
    const activeFraction =
      this.config.baselineActivityFraction * this.activitySignal;
    const requestedDephosphorylationCycles =
      this.config.maxDephosphorylationCyclesPerMs *
      activeFraction *
      dtMs;

    const availableSites = Math.max(
      0,
      Math.min(
        this.config.substrateSiteCapacity,
        state.pkcPhosphorylatedSubstrateSites,
      ),
    );

    const requestedEvents = Math.min(
      requestedDephosphorylationCycles,
      availableSites,
    );
    const dephosphorylationEvents =
      substrate.dephosphorylateProteinKinaseCSubstrates(requestedEvents);

    this.lastResult = {
      activitySignal: this.activitySignal,
      activeFraction,
      requestedDephosphorylationCycles,
      completedDephosphorylationCycles: dephosphorylationEvents,
      dephosphorylationEvents,
      phosphorylatedSubstrateSites:
        substrate.getState().pkcPhosphorylatedSubstrateSites,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.activitySignal = 1;
    this.lastResult = this.createEmptyResult();
  }

  private validateConfig(): void {
    const positive = [
      this.config.baselineActivityFraction,
      this.config.maxDephosphorylationCyclesPerMs,
      this.config.substrateSiteCapacity,
    ];

    if (
      !positive.every((value) => Number.isFinite(value) && value > 0) ||
      this.config.baselineActivityFraction > 1
    ) {
      throw new Error(
        'phosphatase configuration must contain positive finite values and baseline activity <= 1',
      );
    }
  }

  private createEmptyResult(): ProteinPhosphataseResult {
    return {
      activitySignal: this.activitySignal,
      activeFraction: 0,
      requestedDephosphorylationCycles: 0,
      completedDephosphorylationCycles: 0,
      dephosphorylationEvents: 0,
      phosphorylatedSubstrateSites: 0,
    };
  }
}
