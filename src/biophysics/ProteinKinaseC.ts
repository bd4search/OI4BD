/**
 * OI4BD Phase 4 — Conventional Protein Kinase C (cPKC)
 *
 * Aggregate DAG/Ca2+-gated Ser/Thr kinase:
 * cytosolic Ca2+ + membrane DAG -> membrane recruitment -> catalytic activity
 * -> ATP-dependent phosphorylation of an abstract cellular substrate pool.
 *
 * This models the causal biochemical layer without claiming isoform-specific
 * human PKC kinetics or a particular neuronal substrate.
 */

import { hillOccupancy } from './kinetics';

export interface ProteinKinaseCConfig {
  calciumHalfActivationMm: number;
  dagHalfActivationUm: number;
  activationHillCoefficient: number;
  maxCatalyticCyclesPerMs: number;
  substrateSiteCapacity: number;
  atpMoleculesPerUnit: number;
}

export interface ProteinKinaseCResult {
  cytosolicCalciumMm: number;
  dagConcentrationUm: number;
  calciumBindingFraction: number;
  dagBindingFraction: number;
  membraneRecruitmentFraction: number;
  activeFraction: number;
  requestedCatalyticCycles: number;
  completedCatalyticCycles: number;
  phosphorylationEvents: number;
  atpUnitsConsumed: number;
  phosphorylatedSubstrateSites: number;
}

const DEFAULT_CONFIG: ProteinKinaseCConfig = {
  calciumHalfActivationMm: 0.0003,
  dagHalfActivationUm: 0.5,
  activationHillCoefficient: 2,
  maxCatalyticCyclesPerMs: 0.5,
  substrateSiteCapacity: 1000,
  atpMoleculesPerUnit: 10000,
};

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class ProteinKinaseC {
  public exportCheckpoint() { return { config: { ...this.config }, lastResult: this.getLastResult() }; }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config); this.lastResult = cp.lastResult;
  }
  private readonly config: ProteinKinaseCConfig;
  private lastResult: ProteinKinaseCResult;

  constructor(custom?: Partial<ProteinKinaseCConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public getConfig(): ProteinKinaseCConfig {
    return { ...this.config };
  }

  public getLastResult(): ProteinKinaseCResult {
    return { ...this.lastResult };
  }

  public estimateActivation(
    cytosolicCalciumMm: number,
    dagConcentrationUm: number,
  ): {
    calciumBindingFraction: number;
    dagBindingFraction: number;
    membraneRecruitmentFraction: number;
    activeFraction: number;
  } {
    this.validateSignal(cytosolicCalciumMm, dagConcentrationUm);

    const calciumBindingFraction = this.hillOccupancy(
      cytosolicCalciumMm,
      this.config.calciumHalfActivationMm,
    );
    const dagBindingFraction = this.hillOccupancy(
      dagConcentrationUm,
      this.config.dagHalfActivationUm,
    );

    // Conventional PKC activation requires the Ca2+-dependent membrane
    // recruitment step and DAG-dependent release of autoinhibition.
    const membraneRecruitmentFraction = calciumBindingFraction;
    const activeFraction =
      membraneRecruitmentFraction * dagBindingFraction;

    return {
      calciumBindingFraction,
      dagBindingFraction,
      membraneRecruitmentFraction,
      activeFraction,
    };
  }

  public step(
    substrate: {
      getState(): {
        intracellular: { Ca: number };
        dagConcentrationUm: number;
        pkcPhosphorylatedSubstrateSites: number;
      };
      consumeAtp(units: number): number;
      recordProteinKinaseCPhosphorylation(events: number): number;
    },
    dtMs: number,
  ): ProteinKinaseCResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const state = substrate.getState();
    const activation = this.estimateActivation(
      state.intracellular.Ca,
      state.dagConcentrationUm,
    );

    const requestedCatalyticCycles =
      this.config.maxCatalyticCyclesPerMs *
      activation.activeFraction *
      dtMs;

    const availableSites = Math.max(
      0,
      this.config.substrateSiteCapacity -
        state.pkcPhosphorylatedSubstrateSites,
    );

    const requestedEvents = Math.min(
      requestedCatalyticCycles,
      availableSites,
    );

    const requestedAtpUnits =
      requestedEvents / this.config.atpMoleculesPerUnit;
    const consumedAtpUnits = substrate.consumeAtp(requestedAtpUnits);
    const completedEvents =
      consumedAtpUnits * this.config.atpMoleculesPerUnit;

    const phosphorylationEvents =
      substrate.recordProteinKinaseCPhosphorylation(completedEvents);

    this.lastResult = {
      cytosolicCalciumMm: state.intracellular.Ca,
      dagConcentrationUm: state.dagConcentrationUm,
      calciumBindingFraction: activation.calciumBindingFraction,
      dagBindingFraction: activation.dagBindingFraction,
      membraneRecruitmentFraction: activation.membraneRecruitmentFraction,
      activeFraction: activation.activeFraction,
      requestedCatalyticCycles,
      completedCatalyticCycles: phosphorylationEvents,
      phosphorylationEvents,
      atpUnitsConsumed: consumedAtpUnits,
      phosphorylatedSubstrateSites:
        substrate.getState().pkcPhosphorylatedSubstrateSites,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.lastResult = this.createEmptyResult();
  }

  private hillOccupancy(value: number, halfActivation: number): number {
    return hillOccupancy(value, halfActivation, this.config.activationHillCoefficient);
  }

  private validateSignal(calciumMm: number, dagUm: number): void {
    if (
      !Number.isFinite(calciumMm) ||
      !Number.isFinite(dagUm) ||
      calciumMm < 0 ||
      dagUm < 0
    ) {
      throw new Error(
        'PKC calcium and DAG signals must be finite and non-negative',
      );
    }
  }

  private validateConfig(): void {
    const positive = [
      this.config.calciumHalfActivationMm,
      this.config.dagHalfActivationUm,
      this.config.activationHillCoefficient,
      this.config.maxCatalyticCyclesPerMs,
      this.config.substrateSiteCapacity,
      this.config.atpMoleculesPerUnit,
    ];

    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('PKC configuration must contain positive finite values');
    }
  }

  private createEmptyResult(): ProteinKinaseCResult {
    return {
      cytosolicCalciumMm: 0,
      dagConcentrationUm: 0,
      calciumBindingFraction: 0,
      dagBindingFraction: 0,
      membraneRecruitmentFraction: 0,
      activeFraction: 0,
      requestedCatalyticCycles: 0,
      completedCatalyticCycles: 0,
      phosphorylationEvents: 0,
      atpUnitsConsumed: 0,
      phosphorylatedSubstrateSites: 0,
    };
  }
}
