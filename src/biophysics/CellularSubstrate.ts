/**
 * OI4BD Phase 1 — Biological Cellular Substrate
 *
 * Chemical, electrical and energetic state-এর একটি authoritative runtime model।
 *
 * current → charge → ion amount → concentration পরিবর্তন
 * Faraday law এবং compartment volume দিয়ে নির্ধারিত হয়।
 */

export type IonName = 'K' | 'Na' | 'Cl' | 'Ca';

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
const AVOGADRO = 6.02214076e23;
const FEMTOLITER_TO_LITER = 1e-15;

export class CellularSubstrate {
  private readonly config: CellularSubstrateConfig;
  private timeMs = 0;
  private membranePotentialMv: number;
  private intracellular: IonicCompartmentState;
  private extracellular: IonicCompartmentState;
  private atpUnits: number;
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

  public getState(): CellularSubstrateState {
    return {
      timeMs: this.timeMs,
      membranePotentialMv: this.membranePotentialMv,
      intracellular: { ...this.intracellular },
      extracellular: { ...this.extracellular },
      atpUnits: this.atpUnits,
      atpCapacity: this.config.maxAtpUnits,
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
    const nextIn = this.intracellular[ion] + intracellularDeltaMm;
    const nextOut = this.extracellular[ion] + extracellularDeltaMm;

    if (nextIn < 0 || nextOut < 0) {
      throw new Error(`ion flux would create a negative ${ion} concentration`);
    }

    this.intracellular[ion] = nextIn;
    this.extracellular[ion] = nextOut;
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
    if (dtMs < 0 || valence === 0) {
      throw new Error('dt must be non-negative and valence must be non-zero');
    }

    const concentrationChangeMm =
      -(currentNanoAmps * dtMs * 1e6) /
      (valence *
        FARADAY_C_PER_MOL *
        this.config.intracellularVolumeFemtoliters);

    const intracellularNext =
      this.intracellular[ion] + concentrationChangeMm;

    if (intracellularNext < 0) {
      throw new Error(
        `current flux would make intracellular ${ion} concentration negative`,
      );
    }

    const extracellularChangeMm =
      -concentrationChangeMm *
      (this.config.intracellularVolumeFemtoliters /
        this.config.extracellularVolumeFemtoliters);

    const extracellularNext =
      this.extracellular[ion] + extracellularChangeMm;

    if (extracellularNext < 0) {
      throw new Error(
        `current flux would make extracellular ${ion} concentration negative`,
      );
    }

    this.intracellular[ion] = intracellularNext;
    this.extracellular[ion] = extracellularNext;

    return concentrationChangeMm;
  }

  public recordCalciumInflux(currentNanoAmps: number, dtMs: number): number {
    if (!Number.isFinite(currentNanoAmps) || !Number.isFinite(dtMs) || dtMs < 0) throw new Error('calcium current and dt must be finite; dt must be non-negative');
    const inwardChargePicoCoulombs = Math.max(0, -currentNanoAmps * dtMs);
    this.calciumLoadPicoCoulombs += inwardChargePicoCoulombs;
    this.metabolicDemandRate += inwardChargePicoCoulombs;
    return inwardChargePicoCoulombs;
  }

  public sequesterCalciumToEndoplasmicReticulum(calciumMolecules: number): {
    transferredMolecules: number;
    cytosolicCalciumDeltaMm: number;
    endoplasmicReticulumCalciumDeltaMm: number;
  } {
    if (!Number.isFinite(calciumMolecules) || calciumMolecules < 0) {
      throw new Error('SERCA calcium transfer must be finite and non-negative');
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

    this.intracellular.Ca -= cytosolicDeltaMm;
    this.endoplasmicReticulumCalciumMm += erDeltaMm;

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

    const availableErMolecules =
      this.endoplasmicReticulumCalciumMm * erMoleculesPerMm;
    const transferredMolecules = Math.min(
      calciumMolecules,
      availableErMolecules,
    );
    const cytosolicDeltaMm =
      transferredMolecules / cytosolicMoleculesPerMm;
    const erDeltaMm =
      transferredMolecules / erMoleculesPerMm;

    this.endoplasmicReticulumCalciumMm -= erDeltaMm;
    this.intracellular.Ca += cytosolicDeltaMm;

    return {
      transferredMolecules,
      cytosolicCalciumDeltaMm: cytosolicDeltaMm,
      endoplasmicReticulumCalciumDeltaMm: -erDeltaMm,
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
    this.pip2ConcentrationUm -= hydrolyzedPip2Um;
    this.ip3ConcentrationUm += hydrolyzedPip2Um;
    this.dagConcentrationUm += hydrolyzedPip2Um;

    return {
      hydrolyzedPip2Um,
      ip3ProducedUm: hydrolyzedPip2Um,
      dagProducedUm: hydrolyzedPip2Um,
    };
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
    const consumed = Math.min(this.atpUnits, units);
    this.atpUnits -= consumed;
    this.metabolicDemandRate += consumed;
    return consumed;
  }

  public regenerateAtp(units: number): number {
    if (!Number.isFinite(units) || units < 0) {
      throw new Error('ATP regeneration must be finite and non-negative');
    }
    const added = Math.min(
      this.config.maxAtpUnits - this.atpUnits,
      units,
    );
    this.atpUnits += added;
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
}
