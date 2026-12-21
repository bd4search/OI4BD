/**
 * OI4BD Phase 1 — SERCA Ca2+ reuptake engine
 *
 * Intracellular Ca2+ কে cytosol থেকে endoplasmic reticulum (ER)-এ
 * ATP-driven active transport হিসেবে model করে।
 *
 * প্রতি সম্পন্ন cycle:
 *   2 Ca2+ cytosol -> ER
 *   1 ATP equivalent consumed
 *
 * এটি plasma-membrane current নয়; তাই সরাসরি membrane voltage derivative-এ
 * current যোগ করে না। এর প্রভাব cytosolic/ER Ca2+ compartment এবং ATP state-এ।
 */

import type { CellularSubstrate } from './CellularSubstrate';
import { hillOccupancy } from './kinetics';

const AVOGADRO = 6.02214076e23;
const FEMTOLITER_TO_LITER = 1e-15;

function moleculesPerMm(volumeFemtoliters: number): number {
  return AVOGADRO * volumeFemtoliters * FEMTOLITER_TO_LITER / 1000;
}

export interface SercaConfig {
  maxCyclesPerMs: number;
  calciumHalfActivationMm: number;
  calciumHillCoefficient: number;
  atpMoleculesPerUnit: number;
}

export interface SercaResult {
  requestedCycles: number;
  completedCycles: number;
  atpUnitsConsumed: number;
  calciumSequesteredMolecules: number;
  cytosolicCalciumDeltaMm: number;
  endoplasmicReticulumCalciumDeltaMm: number;
}

export class Serca {
  private readonly config: SercaConfig;

  constructor(custom?: Partial<SercaConfig>) {
    this.config = {
      maxCyclesPerMs: 2,
      calciumHalfActivationMm: 0.0003,
      calciumHillCoefficient: 2,
      atpMoleculesPerUnit: 10000,
      ...custom,
    };

    if (this.config.maxCyclesPerMs < 0) {
      throw new Error('SERCA cycle rate must be non-negative');
    }
    if (this.config.calciumHalfActivationMm <= 0) {
      throw new Error('SERCA calcium half-activation must be positive');
    }
    if (this.config.calciumHillCoefficient <= 0) {
      throw new Error('SERCA Hill coefficient must be positive');
    }
    if (this.config.atpMoleculesPerUnit <= 0) {
      throw new Error('SERCA ATP molecule conversion must be positive');
    }

    for (const value of Object.values(this.config)) {
      if (!Number.isFinite(value)) {
        throw new Error('SERCA parameters must be finite');
      }
    }
  }

  public getConfig(): SercaConfig {
    return { ...this.config };
  }

  public step(substrate: CellularSubstrate, dtMs: number): SercaResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('SERCA dt must be finite and non-negative');
    }

    const state = substrate.getState();
    const activation = this.calciumActivation(state.intracellular.Ca);
    const requestedCycles =
      this.config.maxCyclesPerMs * activation * dtMs;
    if (!Number.isFinite(requestedCycles)) throw new Error('SERCA requested turnover outside representable numeric range');

    const cytosolicMoleculesPerMm = moleculesPerMm(
      substrate.getConfig().intracellularVolumeFemtoliters,
    );
    const maxCyclesByCalcium =
      state.intracellular.Ca * cytosolicMoleculesPerMm / 2;
    const maxCyclesByEnergy =
      state.atpUnits * this.config.atpMoleculesPerUnit;

    const completedCycles = Math.min(
      requestedCycles,
      maxCyclesByCalcium,
      maxCyclesByEnergy,
    );

    const calciumSequesteredMolecules = completedCycles * 2;
    const atpUnitsConsumed =
      Math.min(state.atpUnits, completedCycles / this.config.atpMoleculesPerUnit);
    const transfer = substrate.sequesterCalciumToEndoplasmicReticulum(
      calciumSequesteredMolecules, atpUnitsConsumed,
    );

    if (transfer.transferredMolecules !== calciumSequesteredMolecules) {
      throw new Error('SERCA calcium transfer did not match completed cycles');
    }

    return {
      requestedCycles,
      completedCycles,
      atpUnitsConsumed,
      calciumSequesteredMolecules,
      cytosolicCalciumDeltaMm: transfer.cytosolicCalciumDeltaMm,
      endoplasmicReticulumCalciumDeltaMm:
        transfer.endoplasmicReticulumCalciumDeltaMm,
    };
  }

  private calciumActivation(calciumMm: number): number {
    return hillOccupancy(calciumMm, this.config.calciumHalfActivationMm, this.config.calciumHillCoefficient);
  }
}
