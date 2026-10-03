/**
 * OI4BD Phase 1 — Biological Cellular Substrate
 *
 * উদ্দেশ্য:
 * - একটি কোষের chemical, electrical, energetic এবং structural state-কে
 *   একই state vector-এর অংশ করা।
 * - ভবিষ্যৎ channel, transporter, receptor, metabolism এবং plasticity
 *   module-গুলোর জন্য একটি নিরপেক্ষ ভিত্তি তৈরি করা।
 *
 * এটি কোনো external memory store নয়। এটি জীবন্ত cell-state-এর runtime model।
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
}

/**
 * কোষের রাসায়নিক-তড়িৎ-শক্তি state-এর মূল container।
 *
 * গুরুত্বপূর্ণ নীতি:
 * - concentration এবং membrane voltage একই cellular state-এর অংশ।
 * - পরবর্তী পর্যায়ে ion flux এই দুইটিকেই একসঙ্গে পরিবর্তন করবে।
 * - ATP state ion pumping/metabolism-এর সঙ্গে যুক্ত হবে।
 */
export class CellularSubstrate {
  private readonly config: CellularSubstrateConfig;
  private timeMs = 0;
  private membranePotentialMv: number;
  private intracellular: IonicCompartmentState;
  private extracellular: IonicCompartmentState;
  private atpUnits: number;
  private metabolicDemandRate = 0;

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
      ...custom,
    };

    this.membranePotentialMv = this.config.restingPotentialMv;
    this.atpUnits = Math.min(
      this.config.maxAtpUnits,
      Math.max(0, this.config.baselineAtpUnits),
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
    this.metabolicDemandRate *= Math.exp(-dtMs / 1000);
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
  }
}
