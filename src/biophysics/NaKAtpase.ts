/**
 * OI4BD Phase 1 — Na+/K+ ATPase
 *
 * Stoichiometric active transport:
 *   1 ATP -> 3 Na+ out + 2 K+ in
 *
 * Ion movement is represented as actual molecular turnover and converted
 * to concentration changes with Avogadro's constant and compartment volume.
 * ATP units remain the substrate's normalized energy ledger; therefore the
 * pump exposes its physical turnover separately from the energy-unit scale.
 */

import type { CellularSubstrate } from './CellularSubstrate';

const AVOGADRO = 6.02214076e23;
const FARADAY_C_PER_MOL = 96485.33212;
const FEMTOLITER_TO_LITER = 1e-15;

export interface NaKAtpaseConfig {
  /** ATP molecules represented by one normalized substrate ATP unit. */
  atpMoleculesPerUnit: number;
  /** Maximum aggregate pump turnover for this modeled cell in cycles/ms. */
  maxCyclesPerMs: number;
  /** Baseline turnover that remains active without recent channel flux. */
  baselineCyclesPerMs: number;
  /** Fraction of recent Na/K channel ion demand that recruits extra turnover. */
  activityCouplingFraction: number;
}

export interface NaKAtpaseResult {
  requestedCycles: number;
  completedCycles: number;
  atpUnitsConsumed: number;
  sodiumExportedMolecules: number;
  potassiumImportedMolecules: number;
  sodiumIntracellularDeltaMm: number;
  potassiumIntracellularDeltaMm: number;
  /** Positive conventional charge exported by completed 3:2 cycles (pC). */
  outwardChargePicoCoulombs: number;
  /** Mean outward pump current over this call; zero for dt = 0 (nA). */
  outwardCurrentNanoAmps: number;
}

export class NaKAtpase {
  private readonly config: NaKAtpaseConfig;

  constructor(custom?: Partial<NaKAtpaseConfig>) {
    this.config = {
      atpMoleculesPerUnit: 10000,
      maxCyclesPerMs: 2200,
      baselineCyclesPerMs: 0.02,
      activityCouplingFraction: 0.05,
      ...custom,
    };

    if (
      !Number.isFinite(this.config.atpMoleculesPerUnit) ||
      this.config.atpMoleculesPerUnit <= 0
    ) {
      throw new Error('atpMoleculesPerUnit must be finite and positive');
    }
    if (
      !Number.isFinite(this.config.maxCyclesPerMs) ||
      this.config.maxCyclesPerMs < 0
    ) {
      throw new Error('maxCyclesPerMs must be finite and non-negative');
    }
    if (
      !Number.isFinite(this.config.baselineCyclesPerMs) ||
      this.config.baselineCyclesPerMs < 0
    ) {
      throw new Error('baselineCyclesPerMs must be finite and non-negative');
    }
    if (
      !Number.isFinite(this.config.activityCouplingFraction) ||
      this.config.activityCouplingFraction < 0
    ) {
      throw new Error('activityCouplingFraction must be finite and non-negative');
    }
  }

  public getConfig(): NaKAtpaseConfig {
    return { ...this.config };
  }

  /**
   * Drive the pump continuously from preceding Na+ influx and K+ efflux.
   * The baseline term preserves resting transport; the activity term recruits
   * additional turnover when channel-mediated ion loading rises.
   */
  public pumpFromIonCurrents(
    substrate: CellularSubstrate,
    sodiumCurrentNa: number,
    potassiumCurrentNa: number,
    dtMs: number,
  ): NaKAtpaseResult {
    if (!Number.isFinite(sodiumCurrentNa) || !Number.isFinite(potassiumCurrentNa)) {
      throw new Error('ion currents must be finite');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    // nA * ms = 1e-12 coulombs, not 1e-9 (the old code overcounted 1000x).
    const sodiumInfluxMolecules = Math.max(0, -sodiumCurrentNa) * 1e-12 * dtMs / FARADAY_C_PER_MOL * AVOGADRO;
    const potassiumEffluxMolecules = Math.max(0, potassiumCurrentNa) * 1e-12 * dtMs / FARADAY_C_PER_MOL * AVOGADRO;
    const activityDrivenCycles = Math.max(sodiumInfluxMolecules / 3, potassiumEffluxMolecules / 2) * this.config.activityCouplingFraction;
    const baselineCycles = this.config.baselineCyclesPerMs * dtMs;

    return this.pump(substrate, Math.max(baselineCycles, activityDrivenCycles), dtMs);
  }
  /**
   * Execute a requested number of pump cycles.
   *
   * Each completed cycle consumes one ATP molecule, exports 3 Na+ and
   * imports 2 K+. The actual concentration changes are volume-dependent.
   */
  public pump(
    substrate: CellularSubstrate,
    requestedCycles: number,
    dtMs: number,
  ): NaKAtpaseResult {
    if (!Number.isFinite(requestedCycles) || requestedCycles < 0) {
      throw new Error('requestedCycles must be finite and non-negative');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const boundedRequest = Math.min(
      requestedCycles,
      this.config.maxCyclesPerMs * dtMs,
    );

    const state = substrate.getState();
    const volumeInLiters =
      substrate.getConfig().intracellularVolumeFemtoliters *
      FEMTOLITER_TO_LITER;
    const volumeOutLiters =
      substrate.getConfig().extracellularVolumeFemtoliters *
      FEMTOLITER_TO_LITER;

    const sodiumMoleculesPerMm =
      AVOGADRO * volumeInLiters / 1000;
    const potassiumMoleculesPerMm =
      AVOGADRO * volumeInLiters / 1000;
    const extracellularPotassiumMoleculesPerMm =
      AVOGADRO * volumeOutLiters / 1000;

    const maxByIntracellularSodium =
      state.intracellular.Na * sodiumMoleculesPerMm / 3;
    const maxByExtracellularPotassium =
      state.extracellular.K * extracellularPotassiumMoleculesPerMm / 2;

    const maxByEnergy =
      state.atpUnits * this.config.atpMoleculesPerUnit;

    const completedCycles = Math.min(
      boundedRequest,
      maxByIntracellularSodium,
      maxByExtracellularPotassium,
      maxByEnergy,
    );

    if (completedCycles <= 0) {
      return {
        requestedCycles,
        completedCycles: 0,
        atpUnitsConsumed: 0,
        sodiumExportedMolecules: 0,
        potassiumImportedMolecules: 0,
        sodiumIntracellularDeltaMm: 0,
        potassiumIntracellularDeltaMm: 0,
        outwardChargePicoCoulombs: 0,
        outwardCurrentNanoAmps: 0,
      };
    }

    const sodiumExportedMolecules = completedCycles * 3;
    const potassiumImportedMolecules = completedCycles * 2;

    const sodiumDeltaMm =
      sodiumExportedMolecules / sodiumMoleculesPerMm;
    const potassiumDeltaMm =
      potassiumImportedMolecules / potassiumMoleculesPerMm;

    // A round trip through molecule units can exceed the available ledger by
    // one floating-point ulp when ATP is the limiting resource.
    const atpUnitsConsumed = completedCycles === maxByEnergy
      ? state.atpUnits
      : Math.min(state.atpUnits, completedCycles / this.config.atpMoleculesPerUnit);
    // One positive elementary charge leaves per cycle (3 out minus 2 in).
    const outwardChargePicoCoulombs = completedCycles * (FARADAY_C_PER_MOL / AVOGADRO) * 1e12;
    const outwardCurrentNanoAmps = outwardChargePicoCoulombs / dtMs;
    if (![sodiumDeltaMm, potassiumDeltaMm, outwardChargePicoCoulombs, outwardCurrentNanoAmps].every(Number.isFinite)) {
      throw new Error('Pump transport outside representable numeric range');
    }
    substrate.transportIons({ Na: -sodiumDeltaMm, K: potassiumDeltaMm }, atpUnitsConsumed);

    return {
      requestedCycles,
      completedCycles,
      atpUnitsConsumed,
      sodiumExportedMolecules,
      potassiumImportedMolecules,
      sodiumIntracellularDeltaMm: -sodiumDeltaMm,
      potassiumIntracellularDeltaMm: potassiumDeltaMm,
      outwardChargePicoCoulombs,
      outwardCurrentNanoAmps,
    };
  }
}
