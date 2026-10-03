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

import type { CellularSubstrate, IonName } from './CellularSubstrate';

const AVOGADRO = 6.02214076e23;
const FEMTOLITER_TO_LITER = 1e-15;

export interface NaKAtpaseConfig {
  /** ATP molecules represented by one normalized substrate ATP unit. */
  atpMoleculesPerUnit: number;
  /** Maximum pump turnover in physical ATPase cycles per millisecond. */
  maxCyclesPerMs: number;
}

export interface NaKAtpaseResult {
  requestedCycles: number;
  completedCycles: number;
  atpUnitsConsumed: number;
  sodiumExportedMolecules: number;
  potassiumImportedMolecules: number;
  sodiumIntracellularDeltaMm: number;
  potassiumIntracellularDeltaMm: number;
}

export class NaKAtpase {
  private readonly config: NaKAtpaseConfig;

  constructor(custom?: Partial<NaKAtpaseConfig>) {
    this.config = {
      atpMoleculesPerUnit: 10000,
      maxCyclesPerMs: 120000,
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
  }

  public getConfig(): NaKAtpaseConfig {
    return { ...this.config };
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
      };
    }

    const sodiumExportedMolecules = completedCycles * 3;
    const potassiumImportedMolecules = completedCycles * 2;

    const sodiumDeltaMm =
      sodiumExportedMolecules / sodiumMoleculesPerMm;
    const potassiumDeltaMm =
      potassiumImportedMolecules / potassiumMoleculesPerMm;

    substrate.applyIonFlux(
      'Na' satisfies IonName,
      -sodiumDeltaMm,
      sodiumExportedMolecules /
        (AVOGADRO * volumeOutLiters / 1000),
    );
    substrate.applyIonFlux(
      'K' satisfies IonName,
      potassiumDeltaMm,
      -potassiumImportedMolecules /
        extracellularPotassiumMoleculesPerMm,
    );

    const atpUnitsConsumed =
      completedCycles / this.config.atpMoleculesPerUnit;
    substrate.consumeAtp(atpUnitsConsumed);

    return {
      requestedCycles,
      completedCycles,
      atpUnitsConsumed,
      sodiumExportedMolecules,
      potassiumImportedMolecules,
      sodiumIntracellularDeltaMm: -sodiumDeltaMm,
      potassiumIntracellularDeltaMm: potassiumDeltaMm,
    };
  }
}
