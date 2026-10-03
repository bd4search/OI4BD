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
  }
}
