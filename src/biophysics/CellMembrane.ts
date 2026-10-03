/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 1 & 2: CellMembrane with Voltage-Gated Ion Channels (Na+, K+) & ATP Engine
 * 
 * লিপিড বাইলেয়ার ক্যাপাসিট্যান্স, হজকিন-হাক্সলি (Hodgkin-Huxley) অ্যাক্টিভ আয়ন চ্যানেল
 * এবং মাইটোকনড্রিয়াল এটিপি শক্তি ব্যবহারের সমন্বিত জৈবিক ইঞ্জিন।
 * 
 * গতিশীল সমীকরণ:
 *   C_m * (dV/dt) = I_inj - I_leak - I_Na - I_K
 *   I_Na = g_Na * m^3 * h * (V - E_Na)
 *   I_K  = g_K  * n^4 * (V - E_K)
 *   I_leak = g_L * (V - E_L)
 */

import { IonGates, type GateState } from './IonGates';
import { Mitochondria, type MitochondriaState } from './Mitochondria';
import { DEFAULT_PHYSIOLOGICAL_ENV, type PhysiologicalEnvironment } from './constants';
import { calculateNernstPotential, calculateGHKRestingPotential, DEFAULT_RESTING_PERMEABILITY, type MembranePermeabilities } from './nernstGHK';
import { CellularSubstrate } from './CellularSubstrate';
import { NaKAtpase, type NaKAtpaseResult } from './NaKAtpase';
import { CalciumChlorideChannels } from './CalciumChlorideChannels';
import { CalciumHomeostasis, CalciumHomeostasisResult } from './CalciumHomeostasis';
import { Serca, type SercaResult } from './Serca';
import { CalciumBuffering, type CalciumBufferingResult } from './CalciumBuffering';
import { Ip3Receptor, type Ip3ReceptorResult } from './Ip3Receptor';
import { PhospholipaseC, type PhospholipaseCResult } from './PhospholipaseC';
import { ProteinKinaseC, type ProteinKinaseCResult } from './ProteinKinaseC';
import { ProteinPhosphatase, type ProteinPhosphataseResult } from './ProteinPhosphatase';
import { GqProtein, type GqProteinResult } from './GqProtein';
import { GpcrReceptor, type GpcrReceptorResult } from './GpcrReceptor';
import { GpcrDesensitization, type GpcrDesensitizationResult } from './GpcrDesensitization';

export interface MembraneConfig {
  surfaceAreaUm2: number;
  specificCapacitanceUfPerCm2: number;
  specificLeakConductanceMsPerCm2: number;
  environment: PhysiologicalEnvironment;
  permeabilities: MembranePermeabilities;
  activeChannelsEnabled: boolean; // Na_v ও K_v সক্রিয় কি না
}

export interface MembraneStepResult {
  membranePotential: number; // mV
  leakCurrent: number;       // nA
  sodiumCurrent: number;     // nA
  potassiumCurrent: number;  // nA
  atpUnits: number;          // ATP
  isSpiking: boolean;        // V_m > 0 mV
  pumpResult: NaKAtpaseResult;
  calciumCurrent: number;
  chlorideCurrent: number;
  calciumHomeostasis: CalciumHomeostasisResult;
  sercaResult: SercaResult;
  calciumBuffering: CalciumBufferingResult;
  ip3Receptor: Ip3ReceptorResult;
  phospholipaseC: PhospholipaseCResult;
  proteinKinaseC: ProteinKinaseCResult;
  proteinPhosphatase: ProteinPhosphataseResult;
  gqProtein: GqProteinResult;
  gpcrReceptor: GpcrReceptorResult;
  gpcrDesensitization: GpcrDesensitizationResult;
}

export interface MembraneState {
  timeMs: number;
  membranePotential: number;       // mV
  membranePotentialMv: number;     // mV
  restingPotential: number;        // mV
  restingPotentialMv: number;      // mV
  capacitance: number;             // nF
  capacitancePf: number;           // pF
  leakConductance: number;         // μS
  resistanceMohm: number;          // MΩ
  membraneResistanceMohm: number;  // MΩ
  timeConstantTauMs: number;       // ms
  storedChargePicoCoulombs: number;// pC
  chargePicoCoulombs: number;      // pC
  injectedCurrent: number;         // nA
  injectedCurrentPa: number;       // pA
  leakCurrent: number;             // nA
  sodiumCurrent: number;           // nA
  potassiumCurrent: number;        // nA
  activeChannelsEnabled: boolean;
  gates: GateState;
  mitochondria: MitochondriaState;
  ionicCurrents: {
    kCurrentPa: number;
    naCurrentPa: number;
    clCurrentPa: number;
    totalLeakPa: number;
  };
  nernstPotentials: {
    eK: number;
    eNa: number;
    eCl: number;
    eCa: number;
  };
}

export type CellMembraneState = MembraneState;

export class CellMembrane {
  private config: MembraneConfig;

  // গতিশীল ভ্যারিয়েবলস
  private timeMs: number = 0;
  private Vm: number;                     // mV
  private injectedCurrentNanoAmps: number = 0; // nA

  // বায়োফিজিক্যাল প্যারামিটার
  private Cm_nF: number = 1.0;            // 1.0 nF
  private gL_uS: number = 0.3;            // 0.3 μS (Hodgkin-Huxley leak)
  private EL_mV: number = -54.4;          // -54.4 mV (Hodgkin-Huxley leak balance)
  private Vrest_mV: number = -65.0;       // -65.0 mV (Standard HH resting potential)

  // আয়ন চ্যানেল ও এনার্জি সাব-সিস্টেম
  private ionGates: IonGates;
  private mitochondria: Mitochondria;
  /** Chemical state shared with the membrane dynamics. */
  private cellularSubstrate: CellularSubstrate;
  /** Stoichiometric membrane Na+/K+ pump coupled to the cellular substrate. */
  private sodiumPotassiumPump: NaKAtpase;
  private lastPumpResult: NaKAtpaseResult;
  private calciumChlorideChannels: CalciumChlorideChannels;
  private calciumHomeostasis: CalciumHomeostasis;
  private lastCalciumHomeostasisResult: CalciumHomeostasisResult;
  private serca: Serca;
  private lastSercaResult: SercaResult;
  private calciumBuffering: CalciumBuffering;
  private lastCalciumBufferingResult: CalciumBufferingResult;
  private ip3Receptor: Ip3Receptor;
  private lastIp3ReceptorResult: Ip3ReceptorResult;
  private phospholipaseC: PhospholipaseC;
  private lastPhospholipaseCResult: PhospholipaseCResult;
  private proteinKinaseC: ProteinKinaseC;
  private lastProteinKinaseCResult: ProteinKinaseCResult;
  private proteinPhosphatase: ProteinPhosphatase;
  private lastProteinPhosphataseResult: ProteinPhosphataseResult;
  private gqProtein: GqProtein;
  private lastGqProteinResult: GqProteinResult;
  private phospholipaseCManualOverride = false;
  private gqManualOverride = false;
  private gpcrReceptor: GpcrReceptor;
  private lastGpcrReceptorResult: GpcrReceptorResult;
  private gpcrDesensitization: GpcrDesensitization;
  private lastGpcrDesensitizationResult: GpcrDesensitizationResult;

  // পৃথক আয়ন রিভার্সাল
  private eK: number = -77.0;
  private eNa: number = 50.0;
  private eCl: number = -64.1;
  private eCa: number = 132.3;

  constructor(configPartial?: Partial<MembraneConfig>) {
    this.config = {
      surfaceAreaUm2: 1200,
      specificCapacitanceUfPerCm2: 1.0,
      specificLeakConductanceMsPerCm2: 0.3,
      environment: JSON.parse(JSON.stringify(DEFAULT_PHYSIOLOGICAL_ENV)),
      permeabilities: { ...DEFAULT_RESTING_PERMEABILITY },
      activeChannelsEnabled: true,
      ...configPartial,
    };

    this.Vm = this.Vrest_mV;
    this.cellularSubstrate = new CellularSubstrate({
      temperatureKelvin: this.config.environment.temperatureKelvin,
      membraneAreaUm2: this.config.surfaceAreaUm2,
      restingPotentialMv: this.Vrest_mV,
      capacitanceNanoFarads: this.Cm_nF,
    });
    for (const ion of ['K', 'Na', 'Cl', 'Ca'] as const) {
      this.cellularSubstrate.setIonConcentration('intracellular', ion, this.config.environment[ion].intracellular);
      this.cellularSubstrate.setIonConcentration('extracellular', ion, this.config.environment[ion].extracellular);
    }
    this.ionGates = new IonGates(
      { ENa: this.eNa, gNa: 120.0, EK: this.eK, gK: 36.0 },
      this.Vm
    );
    this.mitochondria = new Mitochondria();
    this.sodiumPotassiumPump = new NaKAtpase();
    this.lastPumpResult = this.createEmptyPumpResult();
    this.calciumChlorideChannels = new CalciumChlorideChannels();
    this.calciumChlorideChannels.setReversalPotentials(this.eCa, this.eCl);
    this.calciumHomeostasis = new CalciumHomeostasis();
    this.lastCalciumHomeostasisResult = this.createEmptyCalciumHomeostasisResult();
    this.serca = new Serca();
    this.lastSercaResult = this.createEmptySercaResult();
    this.calciumBuffering = new CalciumBuffering();
    this.lastCalciumBufferingResult = this.createEmptyCalciumBufferingResult();
    this.ip3Receptor = new Ip3Receptor();
    this.lastIp3ReceptorResult = this.createEmptyIp3ReceptorResult();
    this.phospholipaseC = new PhospholipaseC();
    this.lastPhospholipaseCResult = this.createEmptyPhospholipaseCResult();
    this.proteinKinaseC = new ProteinKinaseC();
    this.lastProteinKinaseCResult = this.createEmptyProteinKinaseCResult();
    this.proteinPhosphatase = new ProteinPhosphatase();
    this.lastProteinPhosphataseResult = this.createEmptyProteinPhosphataseResult();
    this.gqProtein = new GqProtein();
    this.lastGqProteinResult = this.createEmptyGqProteinResult();
    this.gpcrReceptor = new GpcrReceptor();
    this.lastGpcrReceptorResult = this.createEmptyGpcrReceptorResult();
    this.gpcrDesensitization = new GpcrDesensitization();
    this.lastGpcrDesensitizationResult = this.createEmptyGpcrDesensitizationResult();
  }

  /**
   * প্যাচ-ক্ল্যাম্প ইলেক্ট্রোড দিয়ে কারেন্ট ইনজেক্ট করা (nanoAmps)
   */
  public injectCurrent(currentInNanoAmps: number): void {
    this.injectedCurrentNanoAmps = currentInNanoAmps;
  }

  public getInjectedCurrent(): number {
    return this.injectedCurrentNanoAmps;
  }

  public getCellularSubstrateState() {
    return this.cellularSubstrate.getState();
  }

  public setMembranePotential(mv: number): void {
    if (!Number.isFinite(mv)) {
      throw new Error('membrane potential must be finite');
    }
    this.Vm = mv;
    this.cellularSubstrate.setMembranePotential(mv);
  }

  public applyExternalCalciumCurrent(currentNanoAmps: number, dtMs: number): number {
    if (!Number.isFinite(currentNanoAmps) || !Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('external calcium current and dt must be finite; dt must be non-negative');
    }
    const deltaMm = this.cellularSubstrate.applyCurrentFlux('Ca', currentNanoAmps, dtMs, 2);
    this.cellularSubstrate.recordCalciumInflux(currentNanoAmps, dtMs);
    return deltaMm;
  }


  public setPhospholipaseCActivation(signal: number): void {
    this.phospholipaseC.setReceptorActivationSignal(signal);
    this.phospholipaseCManualOverride = true;
  }

  public setGqReceptorActivation(signal: number): void {
    this.gqProtein.setReceptorActivationSignal(signal);
    this.gqManualOverride = true;
    this.phospholipaseCManualOverride = false;
  }

  public setGpcrLigandConcentrationUm(concentrationUm: number): void {
    this.gpcrReceptor.setLigandConcentrationUm(concentrationUm);
    this.gqManualOverride = false;
    this.phospholipaseCManualOverride = false;
  }

  public getGpcrReceptor(): GpcrReceptor {
    return this.gpcrReceptor;
  }

  public getLastGpcrReceptorResult(): GpcrReceptorResult {
    return { ...this.lastGpcrReceptorResult };
  }

  public getGqProtein(): GqProtein {
    return this.gqProtein;
  }

  public getLastGqProteinResult(): GqProteinResult {
    return { ...this.lastGqProteinResult };
  }

  public getPhospholipaseC(): PhospholipaseC {
    return this.phospholipaseC;
  }

  public getLastPhospholipaseCResult(): PhospholipaseCResult {
    return { ...this.lastPhospholipaseCResult };
  }

  public getProteinKinaseC(): ProteinKinaseC {
    return this.proteinKinaseC;
  }

  public getLastProteinKinaseCResult(): ProteinKinaseCResult {
    return { ...this.lastProteinKinaseCResult };
  }

  public getProteinPhosphatase(): ProteinPhosphatase {
    return this.proteinPhosphatase;
  }

  public getLastProteinPhosphataseResult(): ProteinPhosphataseResult {
    return { ...this.lastProteinPhosphataseResult };
  }

  public setProteinPhosphataseActivity(signal: number): void {
    this.proteinPhosphatase.setActivitySignal(signal);
  }

  public calculateLeakCurrent(v: number = this.Vm): number {
    return this.gL_uS * (v - this.EL_mV);
  }

  /**
   * তাৎক্ষণিক ভোল্টেজ পরিবর্তন dV/dt (mV/ms) গণনা:
   * dV/dt = (I_inj - I_leak - I_Na - I_K) / C_m
   */
  private syncDynamicReversalPotentials(): void {
    const state = this.cellularSubstrate.getState();
    const env = this.config.environment;
    const ion = (key: 'K' | 'Na' | 'Cl' | 'Ca') => ({
      name: key,
      intracellular: state.intracellular[key],
      extracellular: state.extracellular[key],
      valence: env[key].valence,
    });

    this.eNa = calculateNernstPotential(ion('Na'), env.temperatureKelvin);
    this.eK = calculateNernstPotential(ion('K'), env.temperatureKelvin);
    this.eCl = calculateNernstPotential(ion('Cl'), env.temperatureKelvin);
    this.eCa = calculateNernstPotential(ion('Ca'), env.temperatureKelvin);
    this.ionGates.setReversalPotentials(this.eNa, this.eK);
    this.calciumChlorideChannels.setReversalPotentials(this.eCa, this.eCl);
  }

  public calculateDerivative(v: number, injCurrent: number = this.injectedCurrentNanoAmps): number {
    this.syncDynamicReversalPotentials();
    const leak = this.calculateLeakCurrent(v);

    let iNa = 0;
    let iK = 0;
    let iCa = 0;
    let iCl = 0;
    let iCaHomeostasis = 0;
    if (this.config.activeChannelsEnabled) {
      iNa = this.ionGates.calculateSodiumCurrent(v);
      iK = this.ionGates.calculatePotassiumCurrent(v);
      iCa = this.calciumChlorideChannels.calculateCalciumCurrent(v);
      iCl = this.calciumChlorideChannels.calculateChlorideCurrent(v);
      const homeostasisCurrents = this.calciumHomeostasis.estimateCurrents(this.cellularSubstrate, v);
      iCaHomeostasis = homeostasisCurrents.pmcaCurrentNa + homeostasisCurrents.ncxCurrentNa;
    }

    const netCurrent = injCurrent - leak - iNa - iK - iCa - iCl - iCaHomeostasis; // nA
    return netCurrent / this.Cm_nF;                  // mV/ms
  }

  /**
   * নির্দিষ্ট সময় স্টেপ dt (ms)-এ ডিফারেনশিয়াল সমাধান (RK4 + এক্সপোনেনশিয়াল গেটিং)
   */
  public step(dt: number): MembraneStepResult {
    if (dt <= 0) {
      return {
        membranePotential: this.Vm,
        leakCurrent: this.calculateLeakCurrent(this.Vm),
        sodiumCurrent: this.ionGates.calculateSodiumCurrent(this.Vm),
        potassiumCurrent: this.ionGates.calculatePotassiumCurrent(this.Vm),
        atpUnits: this.cellularSubstrate.getState().atpUnits,
        isSpiking: this.Vm > 0,
        pumpResult: this.lastPumpResult,
        calciumCurrent: this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateCalciumCurrent(this.Vm) : 0,
        chlorideCurrent: this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateChlorideCurrent(this.Vm) : 0,
        calciumHomeostasis: this.lastCalciumHomeostasisResult,
        sercaResult: this.lastSercaResult,
        calciumBuffering: this.lastCalciumBufferingResult,
        ip3Receptor: this.lastIp3ReceptorResult,
        phospholipaseC: this.lastPhospholipaseCResult,
        proteinKinaseC: this.lastProteinKinaseCResult,
        proteinPhosphatase: this.lastProteinPhosphataseResult,
        gqProtein: this.lastGqProteinResult,
        gpcrReceptor: this.lastGpcrReceptorResult,
        gpcrDesensitization: this.lastGpcrDesensitizationResult,
      };
    }

    // উচ্চ নির্ভুলতার জন্য সাব-স্টেপিং (সর্বোচ্চ 0.02 ms)
    const maxSubDt = 0.02;
    const subSteps = Math.max(1, Math.ceil(dt / maxSubDt));
    const subDt = dt / subSteps;

    for (let i = 0; i < subSteps; i++) {
      // ১. মেটাবলিক স্পিড ফ্যাক্টর
      const kineticFactor = this.mitochondria.getKineticSpeedFactor();

      // ২. ভোল্টেজ ও গেটিং ভেরিয়েবল RK4 সমাধান
      const k1 = this.calculateDerivative(this.Vm);
      const k2 = this.calculateDerivative(this.Vm + 0.5 * subDt * k1);
      const k3 = this.calculateDerivative(this.Vm + 0.5 * subDt * k2);
      const k4 = this.calculateDerivative(this.Vm + subDt * k3);

      const dV = (subDt / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
      this.Vm += dV;

      // ৩. আয়ন গেটগুলোর স্টেট আপডেট (m, h, n)
      if (this.config.activeChannelsEnabled) {
        this.ionGates.step(this.Vm, subDt, kineticFactor);
        this.calciumChlorideChannels.step(this.Vm, subDt);
      }

      // ৪. একই electrical currents-কে বাস্তব ionic concentration change-এ রূপান্তর।
      const currentNa = this.config.activeChannelsEnabled ? this.ionGates.calculateSodiumCurrent(this.Vm) : 0;
      const currentK = this.config.activeChannelsEnabled ? this.ionGates.calculatePotassiumCurrent(this.Vm) : 0;
      const currentCa = this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateCalciumCurrent(this.Vm) : 0;
      const currentCl = this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateChlorideCurrent(this.Vm) : 0;
      this.cellularSubstrate.applyCurrentFlux('Na', currentNa, subDt, 1);
      this.cellularSubstrate.applyCurrentFlux('K', currentK, subDt, 1);
      this.cellularSubstrate.applyCurrentFlux('Ca', currentCa, subDt, 2);
      this.cellularSubstrate.applyCurrentFlux('Cl', currentCl, subDt, -1);
      this.cellularSubstrate.recordCalciumInflux(currentCa, subDt);

      // Na+/K+ ATPase এখন সরাসরি substrate-এর ion state ও ATP ledger-এ কাজ করে।
      this.lastPumpResult = this.sodiumPotassiumPump.pumpFromIonCurrents(
        this.cellularSubstrate,
        currentNa,
        currentK,
        subDt,
      );

      this.lastCalciumHomeostasisResult = this.calciumHomeostasis.step(this.cellularSubstrate, this.Vm, subDt);
      this.lastGpcrReceptorResult = this.gpcrReceptor.step(this.cellularSubstrate, subDt);
      this.lastGpcrDesensitizationResult = this.gpcrDesensitization.step(
        this.cellularSubstrate,
        this.lastGpcrReceptorResult.activeFractionAfter,
        subDt,
      );
      if (!this.gqManualOverride) {
        this.gqProtein.setReceptorActivationSignal(
          this.lastGpcrDesensitizationResult.gProteinCouplingFractionAfter,
        );
      }
      this.lastGqProteinResult = this.gqProtein.step(this.cellularSubstrate, subDt);
      if (!this.phospholipaseCManualOverride) {
        this.phospholipaseC.setReceptorActivationSignal(
          this.lastGqProteinResult.activeFractionAfter,
        );
      }
      this.lastPhospholipaseCResult = this.phospholipaseC.step(this.cellularSubstrate, subDt);
      this.lastIp3ReceptorResult = this.ip3Receptor.step(this.cellularSubstrate, subDt);
      this.lastProteinKinaseCResult = this.proteinKinaseC.step(this.cellularSubstrate, subDt);
      this.lastProteinPhosphataseResult = this.proteinPhosphatase.step(this.cellularSubstrate, subDt);
      this.lastCalciumBufferingResult = this.calciumBuffering.step(this.cellularSubstrate, subDt);
      this.lastSercaResult = this.serca.step(this.cellularSubstrate, subDt);

      // Legacy current-proportional mitochondrial pump-cost আর authoritative নয়।
      this.cellularSubstrate.step(subDt);
      this.cellularSubstrate.setMembranePotential(this.Vm);

      this.timeMs += subDt;
    }

    const leakCurrent = this.calculateLeakCurrent(this.Vm);
    const sodiumCurrent = this.config.activeChannelsEnabled ? this.ionGates.calculateSodiumCurrent(this.Vm) : 0;
    const potassiumCurrent = this.config.activeChannelsEnabled ? this.ionGates.calculatePotassiumCurrent(this.Vm) : 0;

    return {
      membranePotential: this.Vm,
      leakCurrent,
      sodiumCurrent,
      potassiumCurrent,
      atpUnits: this.cellularSubstrate.getState().atpUnits,
      isSpiking: this.Vm > 0,
      pumpResult: this.lastPumpResult,
      calciumCurrent: this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateCalciumCurrent(this.Vm) : 0,
      chlorideCurrent: this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateChlorideCurrent(this.Vm) : 0,
      calciumHomeostasis: this.lastCalciumHomeostasisResult,
      sercaResult: this.lastSercaResult,
      calciumBuffering: this.lastCalciumBufferingResult,
      ip3Receptor: this.lastIp3ReceptorResult,
        phospholipaseC: this.lastPhospholipaseCResult,
      proteinKinaseC: this.lastProteinKinaseCResult,
      proteinPhosphatase: this.lastProteinPhosphataseResult,
      gqProtein: this.lastGqProteinResult,
      gpcrReceptor: this.lastGpcrReceptorResult,
      gpcrDesensitization: this.lastGpcrDesensitizationResult,
    };
  }

  /**
   * বর্তমান সম্পূর্ণ মেমব্রেন স্টেট ভেক্টর
   */
  public getState(): MembraneState {
    const leakCurrent = this.calculateLeakCurrent(this.Vm);
    const sodiumCurrent = this.config.activeChannelsEnabled ? this.ionGates.calculateSodiumCurrent(this.Vm) : 0;
    const potassiumCurrent = this.config.activeChannelsEnabled ? this.ionGates.calculatePotassiumCurrent(this.Vm) : 0;

    const membraneResistanceMohm = 1.0 / this.gL_uS;
    const timeConstantTauMs = membraneResistanceMohm * this.Cm_nF;
    const capacitancePf = this.Cm_nF * 1000.0;
    const storedChargePicoCoulombs = this.Cm_nF * this.Vm;
    const injectedCurrentPa = this.injectedCurrentNanoAmps * 1000.0;

    const gateState = this.ionGates.getState(this.Vm);
    const mitoState = this.mitochondria.getState();

    return {
      timeMs: this.timeMs,
      membranePotential: this.Vm,
      membranePotentialMv: this.Vm,
      restingPotential: this.Vrest_mV,
      restingPotentialMv: this.Vrest_mV,
      capacitance: this.Cm_nF,
      capacitancePf,
      leakConductance: this.gL_uS,
      resistanceMohm: membraneResistanceMohm,
      membraneResistanceMohm,
      timeConstantTauMs,
      storedChargePicoCoulombs,
      chargePicoCoulombs: storedChargePicoCoulombs,
      injectedCurrent: this.injectedCurrentNanoAmps,
      injectedCurrentPa,
      leakCurrent,
      sodiumCurrent,
      potassiumCurrent,
      activeChannelsEnabled: this.config.activeChannelsEnabled,
      gates: gateState,
      mitochondria: mitoState,
      ionicCurrents: {
        kCurrentPa: potassiumCurrent * 1000.0,
        naCurrentPa: sodiumCurrent * 1000.0,
        clCurrentPa: (this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateChlorideCurrent(this.Vm) : 0) * 1000.0,
        totalLeakPa: leakCurrent * 1000.0,
      },
      nernstPotentials: {
        eK: this.eK,
        eNa: this.eNa,
        eCl: this.eCl,
        eCa: this.eCa,
      },
    };
  }

  public setActiveChannels(enabled: boolean): void {
    this.config.activeChannelsEnabled = enabled;
  }

  public reset(toVRest: boolean = true): void {
    this.timeMs = 0;
    this.injectedCurrentNanoAmps = 0;
    if (toVRest) {
      this.Vm = this.Vrest_mV;
    }
    this.ionGates.reset(this.Vm);
    this.mitochondria.reset();
    this.cellularSubstrate.reset();
    this.lastPumpResult = this.createEmptyPumpResult();
    this.calciumChlorideChannels.reset();
    this.lastCalciumHomeostasisResult = this.createEmptyCalciumHomeostasisResult();
    this.lastSercaResult = this.createEmptySercaResult();
    this.lastCalciumBufferingResult = this.createEmptyCalciumBufferingResult();
    this.ip3Receptor.reset();
    this.lastIp3ReceptorResult = this.createEmptyIp3ReceptorResult();
    this.phospholipaseC.reset();
    this.lastPhospholipaseCResult = this.createEmptyPhospholipaseCResult();
    this.proteinKinaseC.reset();
    this.lastProteinKinaseCResult = this.createEmptyProteinKinaseCResult();
    this.proteinPhosphatase.reset();
    this.gqProtein.reset();
    this.lastGqProteinResult = this.createEmptyGqProteinResult();
    this.gpcrReceptor.reset();
    this.lastGpcrReceptorResult = this.createEmptyGpcrReceptorResult();
    this.gpcrDesensitization.reset();
    this.lastGpcrDesensitizationResult = this.createEmptyGpcrDesensitizationResult();
    this.gqManualOverride = false;
    this.phospholipaseCManualOverride = false;
    this.lastProteinPhosphataseResult = this.createEmptyProteinPhosphataseResult();
    this.cellularSubstrate.setMembranePotential(this.Vm);
  }

  public getCellularSubstrate(): CellularSubstrate {
    return this.cellularSubstrate;
  }

  public getIonGates(): IonGates {
    return this.ionGates;
  }

  public getMitochondria(): Mitochondria {
    return this.mitochondria;
  }

  public getCalciumChlorideChannels(): CalciumChlorideChannels {
    return this.calciumChlorideChannels;
  }

  public getSodiumPotassiumPump(): NaKAtpase {
    return this.sodiumPotassiumPump;
  }

  public getCalciumHomeostasis(): CalciumHomeostasis {
    return this.calciumHomeostasis;
  }

  public getLastCalciumHomeostasisResult(): CalciumHomeostasisResult {
    return { ...this.lastCalciumHomeostasisResult };
  }

  public getCalciumBuffering(): CalciumBuffering {
    return this.calciumBuffering;
  }

  public getLastCalciumBufferingResult(): CalciumBufferingResult {
    return { ...this.lastCalciumBufferingResult };
  }

  public getSerca(): Serca {
    return this.serca;
  }

  public getIp3Receptor(): Ip3Receptor {
    return this.ip3Receptor;
  }

  public getLastIp3ReceptorResult(): Ip3ReceptorResult {
    return { ...this.lastIp3ReceptorResult };
  }

  private createEmptyPhospholipaseCResult(): PhospholipaseCResult {
    return {
      receptorActivationSignal: 0,
      plcActivationFraction: 0,
      pip2BeforeUm: 0,
      pip2HydrolyzedUm: 0,
      pip2AfterUm: 0,
      ip3ProducedUm: 0,
      ip3DecayedUm: 0,
      ip3AfterUm: 0,
      dagProducedUm: 0,
      dagAfterUm: 0,
    };
  }

  private createEmptyProteinKinaseCResult(): ProteinKinaseCResult {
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

  private createEmptyGpcrReceptorResult(): GpcrReceptorResult {
    return {
      ligandConcentrationUm: 0,
      ligandOccupancyFraction: 0,
      occupancyChangeFraction: 0,
      targetActiveFraction: this.gpcrReceptor.getConfig().basalActivityFraction,
      activeFractionBefore: this.gpcrReceptor.getConfig().basalActivityFraction,
      activeFractionAfter: this.gpcrReceptor.getConfig().basalActivityFraction,
    };
  }

  private createEmptyGpcrDesensitizationResult(): GpcrDesensitizationResult {
    return {
      receptorActiveFraction: this.gpcrReceptor.getConfig().basalActivityFraction,
      phosphorylationFractionBefore: 0,
      phosphorylationFractionAfter: 0,
      phosphorylationChangeFraction: 0,
      arrestinTargetFraction: 0,
      arrestinBoundFractionBefore: 0,
      arrestinBoundFractionAfter: 0,
      gProteinCouplingFractionBefore: this.gpcrReceptor.getConfig().basalActivityFraction,
      gProteinCouplingFractionAfter: this.gpcrReceptor.getConfig().basalActivityFraction,
    };
  }

  private createEmptyGqProteinResult(): GqProteinResult {
    return {
      receptorActivationSignal: 0,
      activationFraction: 0,
      activeFractionBefore: 0,
      gtpLoadingFraction: 0,
      gtpHydrolysisFraction: 0,
      activeFractionAfter: 0,
    };
  }

  private createEmptyProteinPhosphataseResult(): ProteinPhosphataseResult {
    return {
      activitySignal: 1,
      activeFraction: 0,
      requestedDephosphorylationCycles: 0,
      completedDephosphorylationCycles: 0,
      dephosphorylationEvents: 0,
      phosphorylatedSubstrateSites: 0,
    };
  }

  public getLastSercaResult(): SercaResult {
    return { ...this.lastSercaResult };
  }

  public getLastPumpResult(): NaKAtpaseResult {
    return { ...this.lastPumpResult };
  }

  private createEmptyCalciumHomeostasisResult(): CalciumHomeostasisResult {
    return { pmcaRequestedCycles: 0, pmcaCompletedCycles: 0, pmcaAtpUnitsConsumed: 0, pmcaCalciumExtrudedMolecules: 0, pmcaCalciumIntracellularDeltaMm: 0, ncxRequestedCycles: 0, ncxCompletedCycles: 0, ncxCalciumExtrudedMolecules: 0, ncxSodiumImportedMolecules: 0, ncxCalciumIntracellularDeltaMm: 0, ncxSodiumIntracellularDeltaMm: 0, pmcaCurrentNa: 0, ncxCurrentNa: 0 };
  }

  private createEmptyCalciumBufferingResult(): CalciumBufferingResult {
    return {
      bindingRequestedMm: 0,
      bindingCompletedMm: 0,
      unbindingRequestedMm: 0,
      unbindingCompletedMm: 0,
      netBoundCalciumDeltaMm: 0,
      freeCalciumDeltaMm: 0,
      bufferOccupancyFraction: 0,
      bufferPowerKappa: 0,
    };
  }

  private createEmptyIp3ReceptorResult(): Ip3ReceptorResult {
    return {
      ip3ConcentrationUm: 0,
      cytosolicCalciumMm: 0,
      endoplasmicReticulumCalciumMm: 0,
      ip3ActivationFraction: 0,
      calciumActivationFraction: 0,
      calciumInhibitionFraction: 1,
      openProbability: 0,
      requestedReleaseMolecules: 0,
      releasedCalciumMolecules: 0,
      cytosolicCalciumDeltaMm: 0,
      endoplasmicReticulumCalciumDeltaMm: 0,
    };
  }

  private createEmptySercaResult(): SercaResult {
    return {
      requestedCycles: 0,
      completedCycles: 0,
      atpUnitsConsumed: 0,
      calciumSequesteredMolecules: 0,
      cytosolicCalciumDeltaMm: 0,
      endoplasmicReticulumCalciumDeltaMm: 0,
    };
  }

  private createEmptyPumpResult(): NaKAtpaseResult {
    return {
      requestedCycles: 0,
      completedCycles: 0,
      atpUnitsConsumed: 0,
      sodiumExportedMolecules: 0,
      potassiumImportedMolecules: 0,
      sodiumIntracellularDeltaMm: 0,
      potassiumIntracellularDeltaMm: 0,
    };
  }

  public setIonConcentration(
    ionKey: 'K' | 'Na' | 'Cl' | 'Ca',
    compartment: 'extracellular' | 'intracellular',
    valueMm: number
  ): void {
    if (valueMm <= 0) return;
    this.config.environment[ionKey][compartment] = valueMm;
  }

  public setSurfaceArea(areaUm2: number): void {
    if (areaUm2 <= 0) return;
    this.config.surfaceAreaUm2 = areaUm2;
  }

  public setSpecificCapacitance(ufPerCm2: number): void {
    if (ufPerCm2 <= 0) return;
    this.config.specificCapacitanceUfPerCm2 = ufPerCm2;
  }

  public setPermeability(pK: number, pNa: number, pCl: number): void {
    this.config.permeabilities = { pK, pNa, pCl };
  }

  public getConfig(): MembraneConfig {
    return JSON.parse(JSON.stringify(this.config));
  }
}
