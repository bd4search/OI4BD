import type { CellularSubstrate } from './CellularSubstrate';
import { hillOccupancy } from './kinetics';

const AVOGADRO = 6.02214076e23;
const FARADAY_C_PER_MOL = 96485.33212;
const FEMTOLITER_TO_LITER = 1e-15;

function moleculesPerMm(volumeFemtoliters: number): number {
  return AVOGADRO * volumeFemtoliters * FEMTOLITER_TO_LITER / 1000;
}

export interface CalciumHomeostasisConfig {
  pmcaMaxCyclesPerMs: number;
  pmcaHalfActivationMm: number;
  ncxMaxCyclesPerMs: number;
  ncxHalfActivationMm: number;
  ncxNaHalfActivationMm: number;
  ncxForwardVoltageMidpointMv: number;
  ncxForwardVoltageSlopeMv: number;
  atpMoleculesPerUnit: number;
}

export interface CalciumHomeostasisResult {
  pmcaRequestedCycles: number;
  pmcaCompletedCycles: number;
  pmcaAtpUnitsConsumed: number;
  pmcaCalciumExtrudedMolecules: number;
  pmcaCalciumIntracellularDeltaMm: number;
  ncxRequestedCycles: number;
  ncxCompletedCycles: number;
  ncxCalciumExtrudedMolecules: number;
  ncxSodiumImportedMolecules: number;
  ncxCalciumIntracellularDeltaMm: number;
  ncxSodiumIntracellularDeltaMm: number;
  pmcaCurrentNa: number;
  ncxCurrentNa: number;
}

export class CalciumHomeostasis {
  private readonly config: CalciumHomeostasisConfig;

  constructor(custom?: Partial<CalciumHomeostasisConfig>) {
    this.config = {
      pmcaMaxCyclesPerMs: 0.25,
      pmcaHalfActivationMm: 0.0005,
      ncxMaxCyclesPerMs: 3,
      ncxHalfActivationMm: 0.002,
      ncxNaHalfActivationMm: 10,
      ncxForwardVoltageMidpointMv: -20,
      ncxForwardVoltageSlopeMv: 18,
      atpMoleculesPerUnit: 10000,
      ...custom,
    };
    if (this.config.pmcaMaxCyclesPerMs < 0 || this.config.ncxMaxCyclesPerMs < 0) throw new Error('calcium extrusion rates must be non-negative');
    if (this.config.pmcaHalfActivationMm <= 0 || this.config.ncxHalfActivationMm <= 0 || this.config.ncxNaHalfActivationMm <= 0) throw new Error('calcium activation constants must be positive');
    if (this.config.atpMoleculesPerUnit <= 0 || this.config.ncxForwardVoltageSlopeMv <= 0) throw new Error('calcium homeostasis parameters must be positive');
    for (const value of Object.values(this.config)) if (!Number.isFinite(value)) throw new Error('calcium homeostasis parameters must be finite');
  }

  public getConfig(): CalciumHomeostasisConfig { return { ...this.config }; }

  public estimateCurrents(substrate: CellularSubstrate, membranePotentialMv: number, dtMs = 1): { pmcaCurrentNa: number; ncxCurrentNa: number } {
    const planned = this.previewStep(substrate, membranePotentialMv, dtMs);
    return { pmcaCurrentNa: planned.pmcaCurrentNa, ncxCurrentNa: planned.ncxCurrentNa };
  }

  public step(substrate: CellularSubstrate, membranePotentialMv: number, dtMs: number): CalciumHomeostasisResult {
    const result = this.previewStep(substrate, membranePotentialMv, dtMs);
    substrate.transportIons({ Ca: result.pmcaCalciumIntracellularDeltaMm + result.ncxCalciumIntracellularDeltaMm,
      Na: result.ncxSodiumIntracellularDeltaMm }, result.pmcaAtpUnitsConsumed);
    return result;
  }

  /** Pure plan of this reduced forward-only exchanger. Reverse NCX and PMCA H+ countertransport are not modeled. */
  public previewStep(substrate: CellularSubstrate, membranePotentialMv: number, dtMs: number): CalciumHomeostasisResult {
    if (!Number.isFinite(membranePotentialMv) || !Number.isFinite(dtMs) || dtMs < 0) throw new Error('membrane potential and dt must be finite; dt must be non-negative');

    const state = substrate.getState();
    const config = substrate.getConfig();
    const intracellularMoleculesPerMm = moleculesPerMm(config.intracellularVolumeFemtoliters);
    const extracellularMoleculesPerMm = moleculesPerMm(config.extracellularVolumeFemtoliters);

    const pmcaRequestedCycles = this.config.pmcaMaxCyclesPerMs * this.calciumActivation(state.intracellular.Ca) * dtMs;
    const pmcaMaxByCa = state.intracellular.Ca * intracellularMoleculesPerMm;
    const pmcaMaxByEnergy = state.atpUnits * this.config.atpMoleculesPerUnit;
    const pmcaCompletedCycles = Math.min(pmcaRequestedCycles, pmcaMaxByCa, pmcaMaxByEnergy);
    const pmcaCaDeltaMm = pmcaCompletedCycles / intracellularMoleculesPerMm;

    // Forward NCX imports 3 extracellular Na+ for each exported intracellular Ca2+.
    const ncxRequestedCycles = this.ncxRate(state.intracellular.Ca, state.extracellular.Na, membranePotentialMv) * dtMs;
    const ncxMaxByCa = Math.max(0, state.intracellular.Ca - pmcaCaDeltaMm) * intracellularMoleculesPerMm;
    const ncxMaxByNa = state.extracellular.Na * extracellularMoleculesPerMm / 3;
    const ncxCompletedCycles = Math.min(ncxRequestedCycles, ncxMaxByCa, ncxMaxByNa);
    const ncxCaDeltaMm = ncxCompletedCycles / intracellularMoleculesPerMm;
    const ncxNaDeltaMm = ncxCompletedCycles * 3 / intracellularMoleculesPerMm;

    const pmcaAtpUnitsConsumed = Math.min(state.atpUnits, pmcaCompletedCycles / this.config.atpMoleculesPerUnit);
    if (![pmcaRequestedCycles, pmcaCompletedCycles, ncxRequestedCycles, ncxCompletedCycles,
      pmcaCaDeltaMm, ncxCaDeltaMm, ncxNaDeltaMm].every(x => Number.isFinite(x) && x >= 0)) {
      throw new Error('Calcium transport outside representable numeric range');
    }
    const elementaryChargePc = FARADAY_C_PER_MOL / AVOGADRO * 1e12;
    const pmcaCurrentNa = dtMs > 0 ? pmcaCompletedCycles * (2 * elementaryChargePc) / dtMs : 0;
    const ncxCurrentNa = dtMs > 0 ? -ncxCompletedCycles * elementaryChargePc / dtMs : 0;
    if (![pmcaCurrentNa, ncxCurrentNa].every(Number.isFinite)) throw new Error('Calcium current outside representable numeric range');

    return {
      pmcaRequestedCycles,
      pmcaCompletedCycles,
      pmcaAtpUnitsConsumed,
      pmcaCalciumExtrudedMolecules: pmcaCompletedCycles,
      pmcaCalciumIntracellularDeltaMm: -pmcaCaDeltaMm,
      ncxRequestedCycles,
      ncxCompletedCycles,
      ncxCalciumExtrudedMolecules: ncxCompletedCycles,
      ncxSodiumImportedMolecules: ncxCompletedCycles * 3,
      ncxCalciumIntracellularDeltaMm: -ncxCaDeltaMm,
      ncxSodiumIntracellularDeltaMm: ncxNaDeltaMm,
      pmcaCurrentNa,
      ncxCurrentNa,
    };
  }

  private calciumActivation(calciumMm: number): number {
    return hillOccupancy(calciumMm, this.config.pmcaHalfActivationMm);
  }

  private ncxRate(calciumMm: number, sodiumMm: number, membranePotentialMv: number): number {
    const caActivation = hillOccupancy(calciumMm, this.config.ncxHalfActivationMm);
    const naActivation = hillOccupancy(sodiumMm, this.config.ncxNaHalfActivationMm);
    const forwardVoltage = 1 / (1 + Math.exp((membranePotentialMv - this.config.ncxForwardVoltageMidpointMv) / this.config.ncxForwardVoltageSlopeMv));
    return this.config.ncxMaxCyclesPerMs * caActivation * naActivation * forwardVoltage;
  }
}
