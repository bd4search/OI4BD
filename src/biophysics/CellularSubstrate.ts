/**
 * OI4BD Phase 1 — Biological Cellular Substrate
 *
 * Chemical, electrical and energetic state-এর একটি authoritative runtime model।
 *
 * current → charge → ion amount → concentration পরিবর্তন
 * Faraday law এবং compartment volume দিয়ে নির্ধারিত হয়।
 */

export type IonName = 'K' | 'Na' | 'Cl' | 'Ca';

// Shared scalar helper: do not allocate/name a new closure for every ion flux.
function checkedTransportConcentration(before:number,change:number):number{
  const after=before+change;
  const roundoff=32*Number.EPSILON*Math.max(Math.abs(before),Math.abs(change));
  if(!Number.isFinite(after)||after < -roundoff)throw new Error('Transport exceeds available ions');
  return Math.max(0,after);
}

export interface IonicCompartmentState {
  K: number;
  Na: number;
  Cl: number;
  Ca: number;
}

export interface CellularSubstrateConfig {
  temperatureKelvin: number;
  intracellularVolumeFemtoliters: number;
  extracellularVolumeFemtoliters: number;
  membraneAreaUm2: number;
  restingPotentialMv: number;
  capacitanceNanoFarads: number;
  maxAtpUnits: number;
  baselineAtpUnits: number;
  endoplasmicReticulumVolumeFemtoliters: number;
  restingEndoplasmicReticulumCalciumMm: number;
  initialPip2ConcentrationUm: number;
  initialIp3ConcentrationUm: number;
  initialDagConcentrationUm: number;
}

export interface CellularSubstrateState {
  timeMs: number;
  membranePotentialMv: number;
  intracellular: IonicCompartmentState;
  extracellular: IonicCompartmentState;
  atpUnits: number;
  atpCapacity: number;
  totalAtpConsumed: number;
  totalAtpRegenerated: number;
  /** Legacy field name for a decaying accumulator of spent ATP units. */
  metabolicDemandRate: number;
  totalChargePicoCoulombs: number;
  calciumLoadPicoCoulombs: number;
  endoplasmicReticulumCalciumMm: number;
  cytosolicCalciumBufferBoundMm: number;
  pip2ConcentrationUm: number;
  ip3ConcentrationUm: number;
  dagConcentrationUm: number;
  pkcPhosphorylatedSubstrateSites: number;
  gqActiveFraction: number;
  gpcrLigandConcentrationUm: number;
  gpcrLigandOccupancyFraction: number;
  gpcrActiveFraction: number;
  gpcrPhosphorylationFraction: number;
  gpcrArrestinBoundFraction: number;
  gpcrGProteinCouplingFraction: number;
}

const FARADAY_C_PER_MOL = 96485.33212;
export interface EnergyLedgerCheckpoint {
  atpUnits: number;
  atpCapacity: number;
  totalAtpConsumed: number;
  totalAtpRegenerated: number;
  /** Legacy field name for a decaying accumulator of spent ATP units. */
  metabolicDemandRate: number;
  /** Numerical compensation for the stored ATP pool, absent in legacy checkpoints. */
  atpRoundingUnits?: number;
  atpConsumedRoundingUnits?: number;
  atpRegeneratedRoundingUnits?: number;
}
export function validateEnergyLedger(input: unknown, capacity: number): EnergyLedgerCheckpoint {
  if (!input || typeof input !== 'object') throw new Error('Invalid energy checkpoint');
  const source = input as EnergyLedgerCheckpoint;
  const result = {} as EnergyLedgerCheckpoint;
  for (const key of ['atpUnits', 'atpCapacity', 'totalAtpConsumed', 'totalAtpRegenerated', 'metabolicDemandRate'] as const) {
    if (typeof source[key] !== 'number' || !Number.isFinite(source[key]) || source[key] < 0) throw new Error('Invalid energy checkpoint');
    result[key] = source[key];
  }
  if (result.atpCapacity !== capacity || result.atpUnits > capacity) throw new Error('Incompatible energy checkpoint capacity');
  const numerics = { atpRoundingUnits: result.atpUnits,
    atpConsumedRoundingUnits: result.totalAtpConsumed, atpRegeneratedRoundingUnits: result.totalAtpRegenerated };
  for (const key of Object.keys(numerics) as (keyof typeof numerics)[]) {
    const value = source[key];
    if (value !== undefined) {
      if (!Number.isFinite(value) || Math.abs(value) > Number.EPSILON * Math.max(1, numerics[key])) {
        throw new Error('Invalid ATP numerical compensation');
      }
      result[key] = value === 0 ? 0 : value;
    }
  }
  return result;
}
const AVOGADRO = 6.02214076e23;
const FEMTOLITER_TO_LITER = 1e-15;

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class CellularSubstrate {
  public exportCheckpoint() {
    return { schema: 'oi.cellular-substrate.v1' as const, config: this.getConfig(),
      state: { ...this.getState(), atpRoundingUnits: this.atpRoundingUnits,
        atpConsumedRoundingUnits: this.atpConsumedRoundingUnits, atpRegeneratedRoundingUnits: this.atpRegeneratedRoundingUnits } };
  }
  public importCheckpoint(input: unknown): void {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config);
    const s = cp.state;
    validateEnergyLedger(s, this.config.maxAtpUnits);
    for (const [key, value] of Object.entries(s)) {
      if (typeof value === 'number' && key !== 'membranePotentialMv' && key !== 'totalChargePicoCoulombs' &&
          !['atpRoundingUnits', 'atpConsumedRoundingUnits', 'atpRegeneratedRoundingUnits'].includes(key)) checkpointRange([value]);
    }
    checkpointRange(Object.values(s.intracellular)); checkpointRange(Object.values(s.extracellular));
    checkpointRange([s.gqActiveFraction, s.gpcrLigandOccupancyFraction, s.gpcrActiveFraction,
      s.gpcrPhosphorylationFraction, s.gpcrArrestinBoundFraction, s.gpcrGProteinCouplingFraction], 0, 1);
    const charge = this.config.capacitanceNanoFarads * s.membranePotentialMv;
    if (!Number.isFinite(charge) || Math.abs(s.totalChargePicoCoulombs - charge) > 1e-10 * Math.max(1, Math.abs(charge))) throw new Error('Inconsistent checkpoint charge');
    this.timeMs = s.timeMs;
    this.membranePotentialMv = s.membranePotentialMv;
    this.atpUnits = s.atpUnits;
    this.atpRoundingUnits = s.atpRoundingUnits;
    this.atpConsumedRoundingUnits = s.atpConsumedRoundingUnits;
    this.atpRegeneratedRoundingUnits = s.atpRegeneratedRoundingUnits;
    this.totalAtpConsumed = s.totalAtpConsumed;
    this.totalAtpRegenerated = s.totalAtpRegenerated;
    this.metabolicDemandRate = s.metabolicDemandRate;
    this.calciumLoadPicoCoulombs = s.calciumLoadPicoCoulombs;
    this.endoplasmicReticulumCalciumMm = s.endoplasmicReticulumCalciumMm;
    this.cytosolicCalciumBufferBoundMm = s.cytosolicCalciumBufferBoundMm;
    this.pip2ConcentrationUm = s.pip2ConcentrationUm;
    this.ip3ConcentrationUm = s.ip3ConcentrationUm;
    this.dagConcentrationUm = s.dagConcentrationUm;
    this.pkcPhosphorylatedSubstrateSites = s.pkcPhosphorylatedSubstrateSites;
    this.gqActiveFraction = s.gqActiveFraction;
    this.gpcrLigandConcentrationUm = s.gpcrLigandConcentrationUm;
    this.gpcrLigandOccupancyFraction = s.gpcrLigandOccupancyFraction;
    this.gpcrActiveFraction = s.gpcrActiveFraction;
    this.gpcrPhosphorylationFraction = s.gpcrPhosphorylationFraction;
    this.gpcrArrestinBoundFraction = s.gpcrArrestinBoundFraction;
    this.gpcrGProteinCouplingFraction = s.gpcrGProteinCouplingFraction;
    this.intracellular = { ...s.intracellular }; this.extracellular = { ...s.extracellular };
  }
  private readonly config: CellularSubstrateConfig;
  private timeMs = 0;
  private membranePotentialMv: number;
  private intracellular: IonicCompartmentState;
  private extracellular: IonicCompartmentState;
  private atpUnits: number;
  private totalAtpConsumed = 0;
  private atpRoundingUnits = 0;
  private atpConsumedRoundingUnits = 0;
  private atpRegeneratedRoundingUnits = 0;
  private totalAtpRegenerated = 0;
  private metabolicDemandRate = 0;
  private calciumLoadPicoCoulombs = 0;
  private endoplasmicReticulumCalciumMm: number;
  private cytosolicCalciumBufferBoundMm = 0;
  private pip2ConcentrationUm: number;
  private ip3ConcentrationUm: number;
  private dagConcentrationUm: number;
  private pkcPhosphorylatedSubstrateSites = 0;
  private gqActiveFraction = 0;
  private gpcrLigandConcentrationUm = 0;
  private gpcrLigandOccupancyFraction = 0;
  private gpcrActiveFraction = 0;
  private gpcrPhosphorylationFraction = 0;
  private gpcrArrestinBoundFraction = 0;
  private gpcrGProteinCouplingFraction = 0;

  constructor(custom?: Partial<CellularSubstrateConfig>) {
    this.config = {
      temperatureKelvin: 310.15,
      intracellularVolumeFemtoliters: 1000,
      extracellularVolumeFemtoliters: 100000,
      membraneAreaUm2: 1200,
      restingPotentialMv: -65,
      capacitanceNanoFarads: 1,
      maxAtpUnits: 10000,
      baselineAtpUnits: 10000,
      endoplasmicReticulumVolumeFemtoliters: 100,
      restingEndoplasmicReticulumCalciumMm: 0.5,
      initialPip2ConcentrationUm: 20,
      initialIp3ConcentrationUm: 0,
      initialDagConcentrationUm: 0,
      ...custom,
    };
    if (!Number.isFinite(this.config.maxAtpUnits) || this.config.maxAtpUnits <= 0 ||
        !Number.isFinite(this.config.baselineAtpUnits) || this.config.baselineAtpUnits < 0)
      throw new Error('Positive finite ATP capacity and finite non-negative baseline required');
    const positive = [this.config.temperatureKelvin, this.config.intracellularVolumeFemtoliters,
      this.config.extracellularVolumeFemtoliters, this.config.endoplasmicReticulumVolumeFemtoliters,
      this.config.membraneAreaUm2, this.config.capacitanceNanoFarads];
    const nonNegative = [this.config.restingEndoplasmicReticulumCalciumMm,
      this.config.initialPip2ConcentrationUm, this.config.initialIp3ConcentrationUm, this.config.initialDagConcentrationUm];
    if (!positive.every(x => Number.isFinite(x) && x > 0) ||
        !nonNegative.every(x => Number.isFinite(x) && x >= 0) || !Number.isFinite(this.config.restingPotentialMv)) {
      throw new Error('Finite positive cellular geometry/temperature and non-negative chemical concentrations required');
    }

    this.membranePotentialMv = this.config.restingPotentialMv;
    this.atpUnits = Math.min(
      this.config.maxAtpUnits,
      Math.max(0, this.config.baselineAtpUnits),
    );
    this.endoplasmicReticulumCalciumMm = Math.max(
      0,
      this.config.restingEndoplasmicReticulumCalciumMm,
    );
    this.pip2ConcentrationUm = Math.max(0, this.config.initialPip2ConcentrationUm);
    this.ip3ConcentrationUm = Math.max(0, this.config.initialIp3ConcentrationUm);
    this.dagConcentrationUm = Math.max(0, this.config.initialDagConcentrationUm);

    this.intracellular = {
      K: 140,
      Na: 12,
      Cl: 10,
      Ca: 0.0001,
    };

    this.extracellular = {
      K: 4,
      Na: 145,
      Cl: 110,
      Ca: 2,
    };
  }

  public getConfig(): CellularSubstrateConfig {
    return { ...this.config };
  }

  public setElectricalGeometry(areaUm2: number, capacitanceNf: number): void {
    if (![areaUm2, capacitanceNf].every(v => Number.isFinite(v) && v > 0)) throw new Error('Positive finite electrical geometry required');
    this.config.membraneAreaUm2 = areaUm2;
    this.config.capacitanceNanoFarads = capacitanceNf;
  }

  public getState(): CellularSubstrateState {
    return {
      timeMs: this.timeMs,
      membranePotentialMv: this.membranePotentialMv,
      intracellular: { ...this.intracellular },
      extracellular: { ...this.extracellular },
      atpUnits: this.atpUnits,
      atpCapacity: this.config.maxAtpUnits,
      totalAtpConsumed: this.totalAtpConsumed,
      totalAtpRegenerated: this.totalAtpRegenerated,
      metabolicDemandRate: this.metabolicDemandRate,
      totalChargePicoCoulombs:
        this.config.capacitanceNanoFarads * this.membranePotentialMv,
      calciumLoadPicoCoulombs: this.calciumLoadPicoCoulombs,
      endoplasmicReticulumCalciumMm: this.endoplasmicReticulumCalciumMm,
      cytosolicCalciumBufferBoundMm: this.cytosolicCalciumBufferBoundMm,
      pip2ConcentrationUm: this.pip2ConcentrationUm,
      ip3ConcentrationUm: this.ip3ConcentrationUm,
      dagConcentrationUm: this.dagConcentrationUm,
      pkcPhosphorylatedSubstrateSites: this.pkcPhosphorylatedSubstrateSites,
      gqActiveFraction: this.gqActiveFraction,
      gpcrLigandConcentrationUm: this.gpcrLigandConcentrationUm,
      gpcrLigandOccupancyFraction: this.gpcrLigandOccupancyFraction,
      gpcrActiveFraction: this.gpcrActiveFraction,
      gpcrPhosphorylationFraction: this.gpcrPhosphorylationFraction,
      gpcrArrestinBoundFraction: this.gpcrArrestinBoundFraction,
      gpcrGProteinCouplingFraction: this.gpcrGProteinCouplingFraction,
    };
  }

  public setMembranePotential(mv: number): void {
    if (!Number.isFinite(mv)) {
      throw new Error('membrane potential must be finite');
    }
    this.membranePotentialMv = mv;
  }

  public setIonConcentration(
    compartment: 'intracellular' | 'extracellular',
    ion: IonName,
    concentrationMm: number,
  ): void {
    this.requireIon(ion);
    if (compartment !== 'intracellular' && compartment !== 'extracellular') throw new Error('Unknown ionic compartment');
    if (!Number.isFinite(concentrationMm) || concentrationMm < 0) {
      throw new Error('ion concentration must be finite and non-negative');
    }
    this[compartment][ion] = concentrationMm;
  }

  public applyIonFlux(
    ion: IonName,
    intracellularDeltaMm: number,
    extracellularDeltaMm: number,
  ): void {
    // Low-level open-compartment exchange. Closed membrane transport should use transportIons.
    this.requireIon(ion);
    if (![intracellularDeltaMm, extracellularDeltaMm].every(Number.isFinite)) throw new Error('Finite ion flux required');
    const nextIn = this.intracellular[ion] + intracellularDeltaMm;
    const nextOut = this.extracellular[ion] + extracellularDeltaMm;

    if (![nextIn, nextOut].every(x => Number.isFinite(x) && x >= 0)) {
      throw new Error(`ion flux would create a negative ${ion} concentration`);
    }

    this.intracellular[ion] = nextIn;
    this.extracellular[ion] = nextOut;
  }

  private requireIon(ion: IonName): void {
    if (!['Na', 'K', 'Cl', 'Ca'].includes(ion)) throw new Error('Unknown ion');
  }

  /** Atomic, volume-conserving membrane transport plus its normalized ATP cost.
   * Positive deltas import ions. No ion or ATP is changed if any part is invalid.
   * This method does not update voltage; the membrane owns electrical integration.
   */
  public transportIons(intracellularDeltasMm: Partial<Record<IonName, number>>, atpCost: number = 0): void {
    if (!Number.isFinite(atpCost) || atpCost < 0 || atpCost > this.atpUnits) throw new Error('Unavailable or invalid transport ATP');
    const nextIn = { ...this.intracellular }, nextOut = { ...this.extracellular };
    const ratio = this.config.intracellularVolumeFemtoliters / this.config.extracellularVolumeFemtoliters;
    for (const [name, delta] of Object.entries(intracellularDeltasMm)) {
      const ion = name as IonName;
      this.requireIon(ion);
      if (!Number.isFinite(delta)) throw new Error('Finite transport amount required');
      const outDelta = -delta * ratio;
      nextIn[ion] = checkedTransportConcentration(this.intracellular[ion], delta!);
      nextOut[ion] = checkedTransportConcentration(this.extracellular[ion], outDelta);
    }
    // Validate all entries and energy before committing any of them.
    this.consumeAtp(atpCost);
    this.intracellular = nextIn;
    this.extracellular = nextOut;
  }

  /**
   * Membrane current থেকে Faraday law অনুযায়ী ion concentration change।
   *
   * Positive conventional current = positive charge leaving the cell.
   * তাই positive-valence ion-এর intracellular concentration কমে।
   */
  public applyCurrentFlux(
    ion: IonName,
    currentNanoAmps: number,
    dtMs: number,
    valence: number,
  ): number {
    if (!Number.isFinite(currentNanoAmps) || !Number.isFinite(dtMs)) {
      throw new Error('current and dt must be finite');
    }
    this.requireIon(ion);
    const expectedValence = ion === 'Ca' ? 2 : ion === 'Cl' ? -1 : 1;
    if (dtMs < 0 || !Number.isFinite(valence) || valence !== expectedValence) {
      throw new Error('dt must be non-negative and valence must match the transported ion');
    }

    const concentrationChangeMm =
      -(currentNanoAmps * dtMs * 1e6) /
      (valence *
        FARADAY_C_PER_MOL *
        this.config.intracellularVolumeFemtoliters);

    // Preserve explicit overrides/instrumentation of the public transport API.
    if(this.transportIons!==CellularSubstrate.prototype.transportIons){
      this.transportIons({[ion]:concentrationChangeMm});return concentrationChangeMm;
    }

    // Single-ion specialization of transportIons: identical arithmetic and
    // depletion validation, without copying eight unchanged concentrations.
    const ratio=this.config.intracellularVolumeFemtoliters/this.config.extracellularVolumeFemtoliters;
    const nextIn=checkedTransportConcentration(this.intracellular[ion],concentrationChangeMm);
    const nextOut=checkedTransportConcentration(this.extracellular[ion],-concentrationChangeMm*ratio);
    this.consumeAtp(0);
    this.intracellular[ion]=nextIn;this.extracellular[ion]=nextOut;

    return concentrationChangeMm;
  }

  public recordCalciumInflux(currentNanoAmps: number, dtMs: number): number {
    if (!Number.isFinite(currentNanoAmps) || !Number.isFinite(dtMs) || dtMs < 0) throw new Error('calcium current and dt must be finite; dt must be non-negative');
    const inwardChargePicoCoulombs = Math.max(0, -currentNanoAmps * dtMs);
    if (!Number.isFinite(this.calciumLoadPicoCoulombs + inwardChargePicoCoulombs)) throw new Error('Calcium charge outside representable numeric range');
    this.calciumLoadPicoCoulombs += inwardChargePicoCoulombs;
    return inwardChargePicoCoulombs;
  }

  public sequesterCalciumToEndoplasmicReticulum(calciumMolecules: number, atpCost: number = 0): {
    transferredMolecules: number;
    cytosolicCalciumDeltaMm: number;
    endoplasmicReticulumCalciumDeltaMm: number;
  } {
    if (!Number.isFinite(calciumMolecules) || calciumMolecules < 0) {
      throw new Error('SERCA calcium transfer must be finite and non-negative');
    }
    if (!Number.isFinite(atpCost) || atpCost < 0 || atpCost > this.atpUnits) throw new Error('Unavailable or invalid SERCA ATP');

    const cytosolicMoleculesPerMm =
      AVOGADRO *
      this.config.intracellularVolumeFemtoliters *
      FEMTOLITER_TO_LITER /
      1000;
    const erMoleculesPerMm =
      AVOGADRO *
      this.config.endoplasmicReticulumVolumeFemtoliters *
      FEMTOLITER_TO_LITER /
      1000;

    const availableCytosolicMolecules =
      this.intracellular.Ca * cytosolicMoleculesPerMm;
    const transferredMolecules = Math.min(
      calciumMolecules,
      availableCytosolicMolecules,
    );
    const cytosolicDeltaMm =
      transferredMolecules / cytosolicMoleculesPerMm;
    const erDeltaMm =
      transferredMolecules / erMoleculesPerMm;

    const nextFree = Math.max(0, this.intracellular.Ca - cytosolicDeltaMm);
    const nextEr = this.endoplasmicReticulumCalciumMm + erDeltaMm;
    if (![transferredMolecules, cytosolicDeltaMm, erDeltaMm, nextFree, nextEr].every(Number.isFinite)) {
      throw new Error('SERCA transfer outside representable numeric range');
    }
    this.consumeAtp(atpCost);
    this.intracellular.Ca = nextFree;
    this.endoplasmicReticulumCalciumMm = nextEr;

    return {
      transferredMolecules,
      cytosolicCalciumDeltaMm: -cytosolicDeltaMm,
      endoplasmicReticulumCalciumDeltaMm: erDeltaMm,
    };
  }

  public releaseCalciumFromEndoplasmicReticulum(calciumMolecules: number): {
    transferredMolecules: number;
    cytosolicCalciumDeltaMm: number;
    endoplasmicReticulumCalciumDeltaMm: number;
  } {
    if (!Number.isFinite(calciumMolecules) || calciumMolecules < 0) {
      throw new Error('ER calcium release must be finite and non-negative');
    }

    const cytosolicMoleculesPerMm =
      AVOGADRO *
      this.config.intracellularVolumeFemtoliters *
      FEMTOLITER_TO_LITER /
      1000;
    const erMoleculesPerMm =
      AVOGADRO *
      this.config.endoplasmicReticulumVolumeFemtoliters *
      FEMTOLITER_TO_LITER /
      1000;

    // Passive release cannot cross concentration equilibrium during a step.
    const gradientMm = Math.max(0, this.endoplasmicReticulumCalciumMm - this.intracellular.Ca);
    const moleculesToEquilibrium =
      gradientMm / (1 / cytosolicMoleculesPerMm + 1 / erMoleculesPerMm);
    const transferredMolecules = Math.min(
      calciumMolecules,
      moleculesToEquilibrium,
    );
    const cytosolicDeltaMm =
      transferredMolecules / cytosolicMoleculesPerMm;
    const erDeltaMm =
      transferredMolecules / erMoleculesPerMm;

    const nextEr = Math.max(0, this.endoplasmicReticulumCalciumMm - erDeltaMm);
    const nextFree = this.intracellular.Ca + cytosolicDeltaMm;
    if (![transferredMolecules, cytosolicDeltaMm, erDeltaMm, nextEr, nextFree].every(Number.isFinite)) {
      throw new Error('ER release outside representable numeric range');
    }
    this.endoplasmicReticulumCalciumMm = nextEr;
    this.intracellular.Ca = nextFree;

    return {
      transferredMolecules,
      cytosolicCalciumDeltaMm: cytosolicDeltaMm,
      endoplasmicReticulumCalciumDeltaMm: erDeltaMm === 0 ? 0 : -erDeltaMm,
    };
  }

  public hydrolyzePip2(hydrolyzedUm: number): {
    hydrolyzedPip2Um: number;
    ip3ProducedUm: number;
    dagProducedUm: number;
  } {
    if (!Number.isFinite(hydrolyzedUm) || hydrolyzedUm < 0) {
      throw new Error('PIP2 hydrolysis must be finite and non-negative');
    }

    const hydrolyzedPip2Um = Math.min(hydrolyzedUm, this.pip2ConcentrationUm);
    if (![this.ip3ConcentrationUm + hydrolyzedPip2Um, this.dagConcentrationUm + hydrolyzedPip2Um].every(Number.isFinite)) {
      throw new Error('Second messenger concentration outside representable numeric range');
    }
    this.pip2ConcentrationUm -= hydrolyzedPip2Um;
    this.ip3ConcentrationUm += hydrolyzedPip2Um;
    this.dagConcentrationUm += hydrolyzedPip2Um;

    return {
      hydrolyzedPip2Um,
      ip3ProducedUm: hydrolyzedPip2Um,
      dagProducedUm: hydrolyzedPip2Um,
    };
  }

  /** DAG kinase consumes one ATP per phosphatidic-acid precursor. */
  public phosphorylateDag(requestedUm: number): { phosphorylatedUm: number; atpUnitsConsumed: number } {
    if (!Number.isFinite(requestedUm) || requestedUm < 0) throw new Error('Finite non-negative DAG phosphorylation required');
    const unitsPerUm = AVOGADRO * this.config.intracellularVolumeFemtoliters * 1e-21 / 10000;
    if (!Number.isFinite(unitsPerUm) || unitsPerUm <= 0) throw new Error('Unrepresentable lipid phosphorylation volume');
    const phosphorylatedUm = Math.min(requestedUm, this.dagConcentrationUm, this.atpUnits / unitsPerUm);
    const atpUnitsConsumed = this.consumeAtp(phosphorylatedUm * unitsPerUm);
    this.dagConcentrationUm -= phosphorylatedUm;
    return { phosphorylatedUm, atpUnitsConsumed };
  }

  /** PIP5K phosphorylation of an explicitly supplied PI4P precursor, one ATP per lipid. */
  public synthesizePip2(requestedUm: number): { synthesizedUm: number; atpUnitsConsumed: number } {
    if (!Number.isFinite(requestedUm) || requestedUm < 0) throw new Error('Finite non-negative PIP2 synthesis required');
    const unitsPerUm = AVOGADRO * this.config.intracellularVolumeFemtoliters * 1e-21 / 10000;
    if (!Number.isFinite(unitsPerUm) || unitsPerUm <= 0) throw new Error('Unrepresentable lipid synthesis volume');
    const synthesizedUm = Math.min(requestedUm, this.atpUnits / unitsPerUm);
    const next = this.pip2ConcentrationUm + synthesizedUm;
    if (!Number.isFinite(next)) throw new Error('Unrepresentable PIP2 concentration');
    const atpUnitsConsumed = this.consumeAtp(synthesizedUm * unitsPerUm);
    this.pip2ConcentrationUm = next;
    return { synthesizedUm, atpUnitsConsumed };
  }

  public decayIp3(decayFraction: number): number {
    if (!Number.isFinite(decayFraction) || decayFraction < 0 || decayFraction > 1) {
      throw new Error('IP3 decay fraction must be between 0 and 1');
    }
    const decayed = this.ip3ConcentrationUm * decayFraction;
    this.ip3ConcentrationUm -= decayed;
    return decayed;
  }

  public setIp3ConcentrationUm(valueUm: number): void {
    if (!Number.isFinite(valueUm) || valueUm < 0) {
      throw new Error('IP3 concentration must be finite and non-negative');
    }
    this.ip3ConcentrationUm = valueUm;
  }

  public setDagConcentrationUm(valueUm: number): void {
    if (!Number.isFinite(valueUm) || valueUm < 0) {
      throw new Error('DAG concentration must be finite and non-negative');
    }
    this.dagConcentrationUm = valueUm;
  }

  public setGpcrLigandConcentrationUm(valueUm: number): void {
    if (!Number.isFinite(valueUm) || valueUm < 0) {
      throw new Error('GPCR ligand concentration must be finite and non-negative');
    }
    this.gpcrLigandConcentrationUm = valueUm;
  }

  public setGpcrLigandOccupancyFraction(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error('GPCR ligand occupancy must be between 0 and 1');
    }
    this.gpcrLigandOccupancyFraction = value;
  }

  public setGpcrActiveFraction(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error('GPCR active fraction must be between 0 and 1');
    }
    this.gpcrActiveFraction = value;
  }

  public getGpcrActiveFraction(): number {
    return this.gpcrActiveFraction;
  }

  public setGpcrPhosphorylationFraction(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error('GPCR phosphorylation fraction must be between 0 and 1');
    }
    this.gpcrPhosphorylationFraction = value;
  }

  public setGpcrArrestinBoundFraction(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error('GPCR arrestin-bound fraction must be between 0 and 1');
    }
    this.gpcrArrestinBoundFraction = value;
  }

  public setGpcrGProteinCouplingFraction(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error('GPCR G-protein coupling fraction must be between 0 and 1');
    }
    this.gpcrGProteinCouplingFraction = value;
  }

  public setGqActiveFraction(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) {
      throw new Error('Gq active fraction must be between 0 and 1');
    }
    this.gqActiveFraction = value;
  }

  public getGqActiveFraction(): number {
    return this.gqActiveFraction;
  }

  public recordProteinKinaseCPhosphorylation(events: number): number {
    if (!Number.isFinite(events) || events < 0) {
      throw new Error('PKC phosphorylation events must be finite and non-negative');
    }
    const completed = Math.max(0, events);
    this.pkcPhosphorylatedSubstrateSites += completed;
    return completed;
  }

  public dephosphorylateProteinKinaseCSubstrates(events: number): number {
    if (!Number.isFinite(events) || events < 0) {
      throw new Error('protein dephosphorylation events must be finite and non-negative');
    }
    const completed = Math.min(
      Math.max(0, events),
      this.pkcPhosphorylatedSubstrateSites,
    );
    this.pkcPhosphorylatedSubstrateSites -= completed;
    return completed;
  }

  public bindCytosolicCalciumToBuffer(calciumMm: number): number {
    if (!Number.isFinite(calciumMm) || calciumMm < 0) {
      throw new Error('calcium buffer binding must be finite and non-negative');
    }

    const freeCa = this.intracellular.Ca;
    const availableCapacity = Math.max(
      0,
      0.02 - this.cytosolicCalciumBufferBoundMm,
    );
    const transferred = Math.min(
      calciumMm,
      freeCa,
      availableCapacity,
    );

    this.intracellular.Ca -= transferred;
    this.cytosolicCalciumBufferBoundMm += transferred;
    return transferred;
  }

  public releaseCalciumFromCytosolicBuffer(calciumMm: number): number {
    if (!Number.isFinite(calciumMm) || calciumMm < 0) {
      throw new Error('calcium buffer release must be finite and non-negative');
    }

    const released = Math.min(
      calciumMm,
      this.cytosolicCalciumBufferBoundMm,
    );

    this.cytosolicCalciumBufferBoundMm -= released;
    this.intracellular.Ca += released;
    return released;
  }

  public consumeAtp(units: number): number {
    if (!Number.isFinite(units) || units < 0) {
      throw new Error('ATP consumption must be finite and non-negative');
    }
    if (units === 0 || this.atpUnits === 0) return 0;
    const consumed = Math.min(this.atpUnits, units);
    const corrected = -consumed - this.atpRoundingUnits;
    const next = this.atpUnits + corrected;
    this.atpRoundingUnits = consumed === this.atpUnits || next <= 0 ? 0 :
      (next - this.atpUnits) - corrected;
    this.atpUnits = Math.max(0, next);
    if (this.atpRoundingUnits === 0) this.atpRoundingUnits = 0;
    const counterIncrement = consumed - this.atpConsumedRoundingUnits;
    const nextConsumed = this.totalAtpConsumed + counterIncrement;
    this.atpConsumedRoundingUnits = (nextConsumed - this.totalAtpConsumed) - counterIncrement || 0;
    this.totalAtpConsumed = nextConsumed;
    this.metabolicDemandRate += consumed;
    return consumed;
  }

  public regenerateAtp(units: number): number {
    if (!Number.isFinite(units) || units < 0) {
      throw new Error('ATP regeneration must be finite and non-negative');
    }
    if (units === 0) return 0;
    const headroom = Math.max(0, this.config.maxAtpUnits - this.atpUnits + this.atpRoundingUnits);
    if (headroom === 0) return 0;
    const added = Math.min(headroom, units);
    const corrected = added - this.atpRoundingUnits;
    const next = this.atpUnits + corrected;
    this.atpRoundingUnits = added === headroom || next >= this.config.maxAtpUnits ? 0 :
      (next - this.atpUnits) - corrected;
    this.atpUnits = Math.min(this.config.maxAtpUnits, next);
    if (this.atpRoundingUnits === 0) this.atpRoundingUnits = 0;
    const counterIncrement = added - this.atpRegeneratedRoundingUnits;
    const nextRegenerated = this.totalAtpRegenerated + counterIncrement;
    this.atpRegeneratedRoundingUnits = (nextRegenerated - this.totalAtpRegenerated) - counterIncrement || 0;
    this.totalAtpRegenerated = nextRegenerated;
    return added;
  }

  public step(dtMs: number): void {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }
    this.timeMs += dtMs;
    const decay = Math.exp(-dtMs / 1000);
    this.metabolicDemandRate *= decay;
    this.calciumLoadPicoCoulombs *= decay;
  }

  public reset(): void {
    this.atpRoundingUnits = 0;
    this.atpConsumedRoundingUnits = 0;
    this.atpRegeneratedRoundingUnits = 0;
    this.totalAtpConsumed = 0;
    this.totalAtpRegenerated = 0;
    this.timeMs = 0;
    this.membranePotentialMv = this.config.restingPotentialMv;
    this.intracellular = { K: 140, Na: 12, Cl: 10, Ca: 0.0001 };
    this.extracellular = { K: 4, Na: 145, Cl: 110, Ca: 2 };
    this.atpUnits = Math.min(
      this.config.maxAtpUnits,
      Math.max(0, this.config.baselineAtpUnits),
    );
    this.metabolicDemandRate = 0;
    this.calciumLoadPicoCoulombs = 0;
    this.endoplasmicReticulumCalciumMm = Math.max(
      0,
      this.config.restingEndoplasmicReticulumCalciumMm,
    );
    this.cytosolicCalciumBufferBoundMm = 0;
    this.pip2ConcentrationUm = Math.max(0, this.config.initialPip2ConcentrationUm);
    this.ip3ConcentrationUm = Math.max(0, this.config.initialIp3ConcentrationUm);
    this.dagConcentrationUm = Math.max(0, this.config.initialDagConcentrationUm);
    this.pkcPhosphorylatedSubstrateSites = 0;
    this.gqActiveFraction = 0;
    this.gpcrLigandConcentrationUm = 0;
    this.gpcrLigandOccupancyFraction = 0;
    this.gpcrActiveFraction = 0;
    this.gpcrPhosphorylationFraction = 0;
    this.gpcrArrestinBoundFraction = 0;
    this.gpcrGProteinCouplingFraction = 0;
  }

  /** ATP-only reset for the attached mitochondrial view; preserves ionic/chemical state. */
  public exportEnergyCheckpoint(): EnergyLedgerCheckpoint {
    return { atpUnits: this.atpUnits, atpCapacity: this.config.maxAtpUnits,
      totalAtpConsumed: this.totalAtpConsumed, totalAtpRegenerated: this.totalAtpRegenerated,
      metabolicDemandRate: this.metabolicDemandRate, atpRoundingUnits: this.atpRoundingUnits,
      atpConsumedRoundingUnits: this.atpConsumedRoundingUnits, atpRegeneratedRoundingUnits: this.atpRegeneratedRoundingUnits };
  }

  /** Replace the authoritative ledger, never credit/debit it as a new reaction. */
  public importEnergyCheckpoint(input: unknown): void {
    const next = validateEnergyLedger(input, this.config.maxAtpUnits);
    this.atpUnits = next.atpUnits;
    this.atpRoundingUnits = next.atpRoundingUnits ?? 0;
    this.atpConsumedRoundingUnits = next.atpConsumedRoundingUnits ?? 0;
    this.atpRegeneratedRoundingUnits = next.atpRegeneratedRoundingUnits ?? 0;
    this.totalAtpConsumed = next.totalAtpConsumed;
    this.totalAtpRegenerated = next.totalAtpRegenerated;
    this.metabolicDemandRate = next.metabolicDemandRate;
  }

  public resetEnergyState(): void {
    this.atpRoundingUnits = 0;
    this.atpConsumedRoundingUnits = 0;
    this.atpRegeneratedRoundingUnits = 0;
    this.atpUnits = Math.min(this.config.maxAtpUnits, Math.max(0, this.config.baselineAtpUnits));
    this.totalAtpConsumed = 0;
    this.totalAtpRegenerated = 0;
    this.metabolicDemandRate = 0;
  }
}
