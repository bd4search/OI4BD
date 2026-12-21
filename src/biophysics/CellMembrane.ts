import {stepPotassiumChlorideTransport,stepSodiumPotassiumChlorideTransport} from './PotassiumChlorideTransport';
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
import { NaKAtpase, type NaKAtpaseResult, type NaKAtpaseConfig } from './NaKAtpase';
import { CalciumChlorideChannels } from './CalciumChlorideChannels';
import { CalciumHomeostasis, CalciumHomeostasisResult } from './CalciumHomeostasis';
import { Serca, type SercaResult, type SercaConfig } from './Serca';
import { CalciumBuffering, type CalciumBufferingResult } from './CalciumBuffering';
import { Ip3Receptor, type Ip3ReceptorResult, type Ip3ReceptorConfig } from './Ip3Receptor';
import { PhospholipaseC, type PhospholipaseCResult } from './PhospholipaseC';
import { ProteinKinaseC, type ProteinKinaseCResult } from './ProteinKinaseC';
import { ProteinPhosphatase, type ProteinPhosphataseResult } from './ProteinPhosphatase';
import { GqProtein, type GqProteinResult } from './GqProtein';
import { GpcrReceptor, type GpcrReceptorResult, type GpcrReceptorConfig } from './GpcrReceptor';
import { GpcrDesensitization, type GpcrDesensitizationResult } from './GpcrDesensitization';
import { PhosphoinositideSynthesis, type PhosphoinositideSynthesisConfig } from './PhosphoinositideSynthesis';

export interface MembraneConfig {
  /** Legacy defaults are an explicit lumped fixture, not geometry-calibrated anatomy. */
  electricalParameterization: 'lumped-reference' | 'area-density';
  surfaceAreaUm2: number;
  specificCapacitanceUfPerCm2: number;
  specificLeakConductanceMsPerCm2: number;
  environment: PhysiologicalEnvironment;
  permeabilities: MembranePermeabilities;
  activeChannelsEnabled: boolean; // Na_v ও K_v সক্রিয় কি না
  /** Measured or fitted whole-cell active conductances in µS. */
  potassiumGateProfile?: 'wilbers-human-k-h1'|'wilbers-human-k-h1-h2';
  activeConductanceUs?: { Na: number; K: number; Ca: number; Cl: number };
  /** Independent of voltage-gated channels; disabled for explicit pure-RC fixtures. */
  sodiumPotassiumPumpEnabled: boolean;
  /** Aggregate pump parameters for a measured cell; ATP unit conversion stays shared. */
  sodiumPotassiumPumpKinetics?: Partial<Omit<NaKAtpaseConfig, 'atpMoleculesPerUnit'>>;
  compartmentVolumesFemtoliters?: { intracellular: number; extracellular: number };
  /** PMCA/NCX plasma-membrane transport, independent of voltage-gated channels. */
  calciumHomeostasisEnabled: boolean;
  /** Cell-specific ER release, uptake and basal receptor activity for calibration. */
  sercaKinetics?: Partial<Omit<SercaConfig, 'atpMoleculesPerUnit'>>;
  ip3ReceptorKinetics?: Partial<Ip3ReceptorConfig>;
  gpcrKinetics?: Partial<GpcrReceptorConfig>;
  /** Explicit initial bound calcium reservoir, in addition to configured free calcium. */
  initialCalciumBufferBoundMm?: number;
  phosphoinositideSynthesis?: PhosphoinositideSynthesisConfig;
  /** Explicit cell-level supply rates for model fitting, with shared ATP units. */
  metabolicSupply?: {
    regenerationRatePerSec: number;
    oxygenDeliveryMoleculesPerMs: number;
    glucoseDeliveryMoleculesPerMs: number;
  };
  /** Whole-cell leak conductances in µS, with live Nernst reversals. */
  /** Optional reversible KCC-like transport capacity, in ion pairs/ms. */
  potassiumChlorideMaxPairsPerMs?: number;
  sodiumPotassiumChlorideMaxCyclesPerMs?:number;
  chlorideSynapsesEnabled?:boolean;
  ionicLeakConductanceUs?: { Na: number; K: number; Cl: number; Ca?: number };
  /** Explicit lumped RC testbench, not a claim about anatomical cell geometry. */
  passiveParameters?: { capacitanceNf: number; leakConductanceUs: number; restingPotentialMv: number };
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
  electricalParameterization: 'lumped-reference' | 'area-density' | 'passive-testbench';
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

import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

export class CellMembrane {
  /** All mutable membrane owners; excludes the neuron's arbor/axon/synapses. */
  public exportCheckpoint() {
    return { schema: 'oi.cell-membrane.v1' as const, config: this.getConfig(),
      runtime: { timeMs: this.timeMs, Vm: this.Vm, injectedCurrentNanoAmps: this.injectedCurrentNanoAmps, Cm_nF: this.Cm_nF, gL_uS: this.gL_uS, EL_mV: this.EL_mV, Vrest_mV: this.Vrest_mV, eNa: this.eNa, eK: this.eK, eCl: this.eCl, eCa: this.eCa, gqManualOverride: this.gqManualOverride, phospholipaseCManualOverride: this.phospholipaseCManualOverride },
      children: { ionGates: this.ionGates.exportCheckpoint(), mitochondria: this.mitochondria.exportCheckpoint(), cellularSubstrate: this.cellularSubstrate.exportCheckpoint(), calciumChlorideChannels: this.calciumChlorideChannels.exportCheckpoint(), gpcrReceptor: this.gpcrReceptor.exportCheckpoint(), gpcrDesensitization: this.gpcrDesensitization.exportCheckpoint(), gqProtein: this.gqProtein.exportCheckpoint(), phospholipaseC: this.phospholipaseC.exportCheckpoint(), ip3Receptor: this.ip3Receptor.exportCheckpoint(), proteinKinaseC: this.proteinKinaseC.exportCheckpoint(), proteinPhosphatase: this.proteinPhosphatase.exportCheckpoint(),
        ...(this.phosphoinositideSynthesis ? { phosphoinositideSynthesis: this.phosphoinositideSynthesis.exportCheckpoint() } : {}) },
      results: structuredClone({ lastPumpResult: this.lastPumpResult, lastCalciumHomeostasisResult: this.lastCalciumHomeostasisResult, lastSercaResult: this.lastSercaResult, lastCalciumBufferingResult: this.lastCalciumBufferingResult, lastIp3ReceptorResult: this.lastIp3ReceptorResult, lastPhospholipaseCResult: this.lastPhospholipaseCResult, lastProteinKinaseCResult: this.lastProteinKinaseCResult, lastProteinPhosphataseResult: this.lastProteinPhosphataseResult, lastGqProteinResult: this.lastGqProteinResult, lastGpcrReceptorResult: this.lastGpcrReceptorResult, lastGpcrDesensitizationResult: this.lastGpcrDesensitizationResult }) };
  }
  public validateCheckpoint(input: unknown): ReturnType<CellMembrane['exportCheckpoint']> {
    const cp = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(cp.config, this.config);
    checkpointRange([cp.runtime.timeMs]); checkpointRange([cp.runtime.Cm_nF, cp.runtime.gL_uS], Number.MIN_VALUE);
    if (cp.runtime.Cm_nF !== this.Cm_nF || cp.runtime.gL_uS !== this.gL_uS || cp.runtime.Vrest_mV !== this.Vrest_mV ||
        cp.runtime.Vm !== cp.children.cellularSubstrate.state.membranePotentialMv ||
        cp.runtime.timeMs !== cp.children.cellularSubstrate.state.timeMs) throw new Error('Inconsistent membrane checkpoint');
    const staged = new CellMembrane(cp.config);
    staged.ionGates.importCheckpoint(cp.children.ionGates);
    staged.mitochondria.importCheckpoint(cp.children.mitochondria);
    staged.cellularSubstrate.importCheckpoint(cp.children.cellularSubstrate);
    staged.calciumChlorideChannels.importCheckpoint(cp.children.calciumChlorideChannels);
    staged.gpcrReceptor.importCheckpoint(cp.children.gpcrReceptor);
    staged.gpcrDesensitization.importCheckpoint(cp.children.gpcrDesensitization);
    staged.gqProtein.importCheckpoint(cp.children.gqProtein);
    staged.phospholipaseC.importCheckpoint(cp.children.phospholipaseC);
    staged.ip3Receptor.importCheckpoint(cp.children.ip3Receptor);
    staged.proteinKinaseC.importCheckpoint(cp.children.proteinKinaseC);
    staged.proteinPhosphatase.importCheckpoint(cp.children.proteinPhosphatase);
    if (staged.phosphoinositideSynthesis) {
      staged.phosphoinositideSynthesis.importCheckpoint(cp.children.phosphoinositideSynthesis);
      staged.phosphoinositideSynthesis.validateLipidTotal(staged.cellularSubstrate);
    }
    const energy = cp.children.mitochondria.energy, substrate = cp.children.cellularSubstrate.state;
    if ((energy.atpRoundingUnits ?? 0) !== substrate.atpRoundingUnits) throw new Error('Conflicting ATP numerical owners');
    if ((energy.atpConsumedRoundingUnits ?? 0) !== substrate.atpConsumedRoundingUnits ||
        (energy.atpRegeneratedRoundingUnits ?? 0) !== substrate.atpRegeneratedRoundingUnits) {
      throw new Error('Conflicting ATP counter compensation owners');
    }
    checkpointRange([substrate.cytosolicCalciumBufferBoundMm], 0, this.calciumBuffering.getConfig().totalBufferSitesMm);
    checkpointRange([substrate.pkcPhosphorylatedSubstrateSites], 0, this.proteinKinaseC.getConfig().substrateSiteCapacity);
    for (const key of ['atpUnits', 'atpCapacity', 'totalAtpConsumed', 'totalAtpRegenerated', 'metabolicDemandRate'] as const) {
      if (energy[key] !== substrate[key]) throw new Error('Conflicting checkpoint energy owners');
    }
    return cp;
  }
  public importCheckpoint(input: unknown): void {
    const cp = this.validateCheckpoint(input);
    this.ionGates.importCheckpoint(cp.children.ionGates);
    this.mitochondria.importCheckpoint(cp.children.mitochondria);
    this.cellularSubstrate.importCheckpoint(cp.children.cellularSubstrate);
    this.calciumChlorideChannels.importCheckpoint(cp.children.calciumChlorideChannels);
    this.gpcrReceptor.importCheckpoint(cp.children.gpcrReceptor);
    this.gpcrDesensitization.importCheckpoint(cp.children.gpcrDesensitization);
    this.gqProtein.importCheckpoint(cp.children.gqProtein);
    this.phospholipaseC.importCheckpoint(cp.children.phospholipaseC);
    this.ip3Receptor.importCheckpoint(cp.children.ip3Receptor);
    this.proteinKinaseC.importCheckpoint(cp.children.proteinKinaseC);
    this.proteinPhosphatase.importCheckpoint(cp.children.proteinPhosphatase);
    if (this.phosphoinositideSynthesis) {
      this.phosphoinositideSynthesis.importCheckpoint(cp.children.phosphoinositideSynthesis);
    }
    this.timeMs = cp.runtime.timeMs;
    this.Vm = cp.runtime.Vm;
    this.injectedCurrentNanoAmps = cp.runtime.injectedCurrentNanoAmps;
    this.Cm_nF = cp.runtime.Cm_nF;
    this.gL_uS = cp.runtime.gL_uS;
    this.EL_mV = cp.runtime.EL_mV;
    this.Vrest_mV = cp.runtime.Vrest_mV;
    this.eNa = cp.runtime.eNa;
    this.eK = cp.runtime.eK;
    this.eCl = cp.runtime.eCl;
    this.eCa = cp.runtime.eCa;
    this.gqManualOverride = cp.runtime.gqManualOverride;
    this.phospholipaseCManualOverride = cp.runtime.phospholipaseCManualOverride;
    this.lastPumpResult = cp.results.lastPumpResult;
    this.lastCalciumHomeostasisResult = cp.results.lastCalciumHomeostasisResult;
    this.lastSercaResult = cp.results.lastSercaResult;
    this.lastCalciumBufferingResult = cp.results.lastCalciumBufferingResult;
    this.lastIp3ReceptorResult = cp.results.lastIp3ReceptorResult;
    this.lastPhospholipaseCResult = cp.results.lastPhospholipaseCResult;
    this.lastProteinKinaseCResult = cp.results.lastProteinKinaseCResult;
    this.lastProteinPhosphataseResult = cp.results.lastProteinPhosphataseResult;
    this.lastGqProteinResult = cp.results.lastGqProteinResult;
    this.lastGpcrReceptorResult = cp.results.lastGpcrReceptorResult;
    this.lastGpcrDesensitizationResult = cp.results.lastGpcrDesensitizationResult;
  }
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
  private phosphoinositideSynthesis?: PhosphoinositideSynthesis;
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

  /** Leak reversal is calibrated once against the complete resting ionic current balance. */
  private calibrateRestingLeakBalance(): void {
    if (this.config.ionicLeakConductanceUs) { this.syncDynamicReversalPotentials(); return; }
    if (!this.config.activeChannelsEnabled) {
      this.EL_mV = this.Vrest_mV;
      return;
    }
    this.syncDynamicReversalPotentials();
    const v = this.Vrest_mV;
    const iNa = this.config.activeChannelsEnabled ? this.ionGates.calculateSodiumCurrent(v) : 0;
    const iK = this.config.activeChannelsEnabled ? this.ionGates.calculatePotassiumCurrent(v) : 0;
    const iCa = this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateCalciumCurrent(v) : 0;
    const iCl = this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateChlorideCurrent(v) : 0;
    const homeostasis = this.config.calciumHomeostasisEnabled ? this.calciumHomeostasis.estimateCurrents(this.cellularSubstrate, v) : { pmcaCurrentNa: 0, ncxCurrentNa: 0 };
    const nonLeakCurrent = iNa + iK + iCa + iCl + homeostasis.pmcaCurrentNa + homeostasis.ncxCurrentNa;
    // Small outward calibration margin compensates the discrete ionic-gate settling transient
    // while keeping the long-term resting point centered on Vrest.
    this.EL_mV = v + nonLeakCurrent / this.gL_uS - 0.400;
  }
  private lastGpcrDesensitizationResult: GpcrDesensitizationResult;

  // পৃথক আয়ন রিভার্সাল
  private eK: number = -77.0;
  private eNa: number = 50.0;
  private eCl: number = -64.1;
  private eCa: number = 132.3;

  constructor(configPartial?: Partial<MembraneConfig>) {
    this.config = {
      electricalParameterization: 'lumped-reference',
      surfaceAreaUm2: 1200,
      specificCapacitanceUfPerCm2: 1.0,
      specificLeakConductanceMsPerCm2: 0.3,
      environment: JSON.parse(JSON.stringify(DEFAULT_PHYSIOLOGICAL_ENV)),
      permeabilities: { ...DEFAULT_RESTING_PERMEABILITY },
      activeChannelsEnabled: true,
      sodiumPotassiumPumpEnabled: configPartial?.passiveParameters ? false : true,
      calciumHomeostasisEnabled: configPartial?.passiveParameters ? false : true,
      ...configPartial,
    };
    if (typeof this.config.sodiumPotassiumPumpEnabled !== 'boolean' ||
        (this.config.passiveParameters && this.config.sodiumPotassiumPumpEnabled)) {
      throw new Error('Pure RC testbench must disable the sodium-potassium pump');
    }
    if (typeof this.config.calciumHomeostasisEnabled !== 'boolean' ||
        (this.config.passiveParameters && this.config.calciumHomeostasisEnabled)) {
      throw new Error('Pure RC testbench must disable calcium membrane transport');
    }
    if (!['lumped-reference', 'area-density'].includes(this.config.electricalParameterization) ||
        ![this.config.surfaceAreaUm2, this.config.specificCapacitanceUfPerCm2,
          this.config.specificLeakConductanceMsPerCm2].every(v => Number.isFinite(v) && v > 0) ||
        this.config.surfaceAreaUm2 > 1e9 || this.config.specificCapacitanceUfPerCm2 > 100 ||
        this.config.specificLeakConductanceMsPerCm2 > 1e5)
      throw new Error('Positive finite membrane geometry/densities and a known parameterization required');
    if (this.config.electricalParameterization === 'area-density') {
      const areaCm2 = this.config.surfaceAreaUm2 * 1e-8;
      this.Cm_nF = areaCm2 * this.config.specificCapacitanceUfPerCm2 * 1000;
      this.gL_uS = areaCm2 * this.config.specificLeakConductanceMsPerCm2 * 1000;
      if (![this.Cm_nF, this.gL_uS].every(v => Number.isFinite(v) && v > 0)) throw new Error('Unrepresentable membrane geometry');
    }

    for(const rate of [this.config.potassiumChlorideMaxPairsPerMs,this.config.sodiumPotassiumChlorideMaxCyclesPerMs]){
      if(rate!==undefined&&(!Number.isFinite(rate)||rate<0||(rate>0&&this.config.passiveParameters)))
        throw new Error('Invalid chloride cotransport capacity for this membrane');
    }
    if(this.config.chlorideSynapsesEnabled!==undefined&&
       (typeof this.config.chlorideSynapsesEnabled!=='boolean'||(this.config.chlorideSynapsesEnabled&&this.config.passiveParameters)))
      throw new Error('Invalid chloride synapse configuration');
    const ionicLeak = this.config.ionicLeakConductanceUs;
    if (ionicLeak !== undefined) {
      const values = ionicLeak && [ionicLeak.Na, ionicLeak.K, ionicLeak.Cl, ionicLeak.Ca ?? 0];
      const total = values ? values.reduce((sum, value) => sum + value, 0) : NaN;
      if (this.config.passiveParameters || !values || !values.every(value => Number.isFinite(value) && value >= 0) ||
          !Number.isFinite(total) || total <= 0) {
        throw new Error('Ionic leak requires finite non-negative conductances with a positive sum and no passive RC override');
      }
      this.config.ionicLeakConductanceUs = { ...ionicLeak };
      this.gL_uS = total;
    }

    const passive = this.config.passiveParameters;
    if (passive) {
      if (this.config.activeChannelsEnabled ||
          !Number.isFinite(passive.capacitanceNf) || passive.capacitanceNf <= 0 ||
          !Number.isFinite(passive.leakConductanceUs) || passive.leakConductanceUs <= 0 ||
          !Number.isFinite(passive.restingPotentialMv)) {
        throw new Error('Passive RC parameters require inactive channels, positive finite C/g and finite resting voltage');
      }
      this.Cm_nF = passive.capacitanceNf;
      this.gL_uS = passive.leakConductanceUs;
      this.Vrest_mV = passive.restingPotentialMv;
    }
    const volumes = this.config.compartmentVolumesFemtoliters;
    if (volumes !== undefined) {
      if (!volumes || ![volumes.intracellular, volumes.extracellular].every(v => Number.isFinite(v) && v > 0))
        throw new Error('Compartment volumes must be finite and positive');
      this.config.compartmentVolumesFemtoliters = { ...volumes };
    }
    const kinetics = this.config.sodiumPotassiumPumpKinetics;
    if (kinetics !== undefined) {
      if (!kinetics || typeof kinetics !== 'object' || Array.isArray(kinetics) || Object.keys(kinetics).some(key => !['maxCyclesPerMs','baselineCyclesPerMs','activityCouplingFraction'].includes(key)))
        throw new Error('Only aggregate sodium-potassium pump kinetics are configurable');
      this.config.sodiumPotassiumPumpKinetics = { ...kinetics };
    }
    for (const key of ['sercaKinetics', 'ip3ReceptorKinetics', 'gpcrKinetics'] as const) {
      const supplied = this.config[key];
      if (supplied !== undefined) {
        if (!supplied || typeof supplied !== 'object' || Array.isArray(supplied) ||
            Object.hasOwn(supplied, 'atpMoleculesPerUnit')) {
          throw new Error('Cell signaling kinetics require a parameter object with the shared ATP conversion');
        }
        this.config[key] = { ...supplied };
      }
    }
    this.Vm = this.Vrest_mV;
    this.cellularSubstrate = new CellularSubstrate({
      temperatureKelvin: this.config.environment.temperatureKelvin,
      membraneAreaUm2: this.config.surfaceAreaUm2,
      restingPotentialMv: this.Vrest_mV,
      capacitanceNanoFarads: this.Cm_nF,
      ...(volumes ? { intracellularVolumeFemtoliters: volumes.intracellular, extracellularVolumeFemtoliters: volumes.extracellular } : {}),
    });
    for (const ion of ['K', 'Na', 'Cl', 'Ca'] as const) {
      this.cellularSubstrate.setIonConcentration('intracellular', ion, this.config.environment[ion].intracellular);
      this.cellularSubstrate.setIonConcentration('extracellular', ion, this.config.environment[ion].extracellular);
    }
    const active = this.config.activeConductanceUs;
    if (active !== undefined) {
      if (!active || this.config.passiveParameters ||
          ![active.Na, active.K, active.Ca, active.Cl].every(v => Number.isFinite(v) && v >= 0))
        throw new Error('Active conductances require finite non-negative Na/K/Ca/Cl values and no passive RC override');
      this.config.activeConductanceUs = { ...active };
    }
    if(this.config.potassiumGateProfile!==undefined&&
       (!['wilbers-human-k-h1','wilbers-human-k-h1-h2'].includes(this.config.potassiumGateProfile)||this.config.passiveParameters))
      throw Error('Invalid potassium gate profile for this membrane');
    const conductance = this.activeConductances();
    this.ionGates = new IonGates(
      { ENa: this.eNa, gNa: conductance.Na, EK: this.eK, gK: conductance.K },
      this.Vm,
      this.config.potassiumGateProfile ? this.config.environment.temperatureKelvin-273.15 : undefined,
      this.config.potassiumGateProfile,
    );
    // Compatibility API is a view of the same ATP ledger used by all cellular pumps.
    const supply = this.config.metabolicSupply;
    if (supply !== undefined) {
      if (!supply || ![supply.regenerationRatePerSec, supply.oxygenDeliveryMoleculesPerMs,
        supply.glucoseDeliveryMoleculesPerMs].every(value => Number.isFinite(value) && value > 0)) {
        throw new Error('Finite positive metabolic supply rates required');
      }
      this.config.metabolicSupply = { ...supply };
    }
    this.mitochondria = new Mitochondria(
      supply ? { regenerationRatePerSec: supply.regenerationRatePerSec } : undefined,
      this.cellularSubstrate,
      supply ? { oxygenDeliveryMoleculesPerMs: supply.oxygenDeliveryMoleculesPerMs,
        glucoseDeliveryMoleculesPerMs: supply.glucoseDeliveryMoleculesPerMs } : undefined,
    );
    this.sodiumPotassiumPump = new NaKAtpase(kinetics);
    this.lastPumpResult = this.createEmptyPumpResult();
    this.calciumChlorideChannels = new CalciumChlorideChannels({
      calciumMaxConductanceUS: conductance.Ca, chlorideConductanceUS: conductance.Cl,
    });
    this.calciumChlorideChannels.setReversalPotentials(this.eCa, this.eCl);
    this.calciumHomeostasis = new CalciumHomeostasis();
    this.lastCalciumHomeostasisResult = this.createEmptyCalciumHomeostasisResult();
    this.serca = new Serca(this.config.sercaKinetics);
    this.lastSercaResult = this.createEmptySercaResult();
    this.calciumBuffering = new CalciumBuffering();
    this.lastCalciumBufferingResult = this.createEmptyCalciumBufferingResult();
    this.ip3Receptor = new Ip3Receptor(this.config.ip3ReceptorKinetics);
    this.lastIp3ReceptorResult = this.createEmptyIp3ReceptorResult();
    this.phospholipaseC = new PhospholipaseC();
    if (this.config.phosphoinositideSynthesis !== undefined) {
      this.config.phosphoinositideSynthesis = structuredClone(this.config.phosphoinositideSynthesis);
      this.phosphoinositideSynthesis = new PhosphoinositideSynthesis(this.config.phosphoinositideSynthesis);
    }
    this.lastPhospholipaseCResult = this.createEmptyPhospholipaseCResult();
    this.proteinKinaseC = new ProteinKinaseC();
    this.lastProteinKinaseCResult = this.createEmptyProteinKinaseCResult();
    this.proteinPhosphatase = new ProteinPhosphatase();
    this.lastProteinPhosphataseResult = this.createEmptyProteinPhosphataseResult();
    this.gqProtein = new GqProtein();
    this.lastGqProteinResult = this.createEmptyGqProteinResult();
    this.gpcrReceptor = new GpcrReceptor(this.config.gpcrKinetics);
    this.lastGpcrReceptorResult = this.createEmptyGpcrReceptorResult();
    this.gpcrDesensitization = new GpcrDesensitization();
    this.lastGpcrDesensitizationResult = this.createEmptyGpcrDesensitizationResult();
    // Cached reversals must represent the configured baseline ions even in a
    // passive testbench; enabling channels later must not expose stale values.
    this.initializeCalciumBuffer();
    this.syncDynamicReversalPotentials();
    this.calibrateRestingLeakBalance();
  }

  private initializeCalciumBuffer(): void {
    const boundMm = this.config.initialCalciumBufferBoundMm ?? 0;
    const freeMm = this.config.environment.Ca.intracellular;
    if (!Number.isFinite(boundMm) || boundMm < 0 ||
        boundMm > this.calciumBuffering.getConfig().totalBufferSitesMm ||
        !Number.isFinite(freeMm + boundMm)) {
      throw new Error('Initial calcium buffer occupancy must be finite and within capacity');
    }
    this.cellularSubstrate.setIonConcentration('intracellular', 'Ca', freeMm + boundMm);
    this.cellularSubstrate.bindCytosolicCalciumToBuffer(boundMm);
  }

  /**
   * প্যাচ-ক্ল্যাম্প ইলেক্ট্রোড দিয়ে কারেন্ট ইনজেক্ট করা (nanoAmps)
   */
  public injectCurrent(currentInNanoAmps: number): void {
    if (!Number.isFinite(currentInNanoAmps)) throw new Error('Injected current must be finite');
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

  public getSynapticChlorideReversal():number|undefined{
    if(!this.config.chlorideSynapsesEnabled)return undefined;
    const {intracellular,extracellular}=this.cellularSubstrate.getState();
    return calculateNernstPotential({name:'Cl',intracellular:intracellular.Cl,extracellular:extracellular.Cl,valence:-1},
      this.config.environment.temperatureKelvin);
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
    const ionic = this.config.ionicLeakConductanceUs;
    if (ionic) return ionic.Na * (v - this.eNa) + ionic.K * (v - this.eK) +
      ionic.Cl * (v - this.eCl) + (ionic.Ca ?? 0) * (v - this.eCa);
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
    return this.calculateDerivativeWithReversals(v,injCurrent);
  }

  private calculateDerivativeWithReversals(v:number,injCurrent:number=this.injectedCurrentNanoAmps,flux?:number[],weight=1):number{
    const leak = this.calculateLeakCurrent(v);

    let iNa = 0;
    let iK = 0;
    let iCa = 0;
    let iCl = 0;
    if (this.config.activeChannelsEnabled) {
      iNa = this.ionGates.calculateSodiumCurrent(v);
      iK = this.ionGates.calculatePotassiumCurrent(v);
      iCa = this.calciumChlorideChannels.calculateCalciumCurrent(v);
      iCl = this.calciumChlorideChannels.calculateChlorideCurrent(v);
    }

    if (flux) {
      const ionic = this.config.ionicLeakConductanceUs;
      flux[0] += weight * (iNa + (ionic ? ionic.Na * (v - this.eNa) : 0));
      flux[1] += weight * (iK + (ionic ? ionic.K * (v - this.eK) : 0));
      flux[2] += weight * (iCa + (ionic?.Ca ?? 0) * (v - this.eCa));
      flux[3] += weight * (iCl + (ionic ? ionic.Cl * (v - this.eCl) : 0));
    }

    // Transporter charge is applied from completed cycles after RK4, not estimated demand.
    const netCurrent = injCurrent - leak - iNa - iK - iCa - iCl; // nA
    return netCurrent / this.Cm_nF;                  // mV/ms
  }

  public isPassiveTestbench():boolean { return this.config.passiveParameters!==undefined; }

  /**
   * নির্দিষ্ট সময় স্টেপ dt (ms)-এ ডিফারেনশিয়াল সমাধান (RK4 + এক্সপোনেনশিয়াল গেটিং)
   */
  public step(dt: number): MembraneStepResult {
    if (!Number.isFinite(dt) || dt < 0) throw new Error('Membrane dt must be finite and non-negative');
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
    // Preserve a caller's overridden derivative. In the native path, ions and
    // gates do not change between the four RK evaluations, so sync once there.
    const nativeDerivative=this.calculateDerivative===CellMembrane.prototype.calculateDerivative;

    const integratedChannels=!this.config.passiveParameters&&(this.config.activeChannelsEnabled||this.config.ionicLeakConductanceUs)?[0,0,0,0]:undefined;
    const stageDerivative=(voltage:number,weight:number)=>{
      if(nativeDerivative)return this.calculateDerivativeWithReversals(voltage,undefined,integratedChannels,weight);
      const derivative=this.calculateDerivative(voltage);
      // A public override supplies voltage slope only. Transport still samples
      // the modeled channels at the same stage voltages.
      if(integratedChannels)this.calculateDerivativeWithReversals(voltage,undefined,integratedChannels,weight);
      return derivative;
    };
    for (let i = 0; i < subSteps; i++) {
      integratedChannels?.fill(0);
      // ১. মেটাবলিক স্পিড ফ্যাক্টর
      const kineticFactor = this.mitochondria.getKineticSpeedFactor();

      if(this.config.passiveParameters){
        // Exact RC update for held current. RK4 with a fixed 0.02-ms step can
        // diverge when the explicitly supplied passive tau is much smaller.
        this.syncDynamicReversalPotentials();
        const fraction=-Math.expm1(-subDt*this.gL_uS/this.Cm_nF);
        this.Vm+=(this.Vrest_mV-this.Vm+this.injectedCurrentNanoAmps/this.gL_uS)*fraction;
      }else{
        // Active channels keep their existing RK4/channel integration path.
        if(nativeDerivative)this.syncDynamicReversalPotentials();
        const k1 = stageDerivative(this.Vm,1);
        const k2 = stageDerivative(this.Vm + 0.5 * subDt * k1,2);
        const k3 = stageDerivative(this.Vm + 0.5 * subDt * k2,2);
        const k4 = stageDerivative(this.Vm + subDt * k3,1);
        this.Vm += (subDt / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
      }

      // ৩. আয়ন গেটগুলোর স্টেট আপডেট (m, h, n)
      if (this.config.activeChannelsEnabled) {
        this.ionGates.step(this.Vm, subDt, kineticFactor);
        this.calciumChlorideChannels.step(this.Vm, subDt);
      }

      // ৪. একই electrical currents-কে বাস্তব ionic concentration change-এ রূপান্তর।
      const currentNa = integratedChannels ? integratedChannels[0] / 6 : this.config.activeChannelsEnabled ? this.ionGates.calculateSodiumCurrent(this.Vm) : 0;
      const currentK = integratedChannels ? integratedChannels[1] / 6 : this.config.activeChannelsEnabled ? this.ionGates.calculatePotassiumCurrent(this.Vm) : 0;
      const currentCa = integratedChannels ? integratedChannels[2] / 6 : this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateCalciumCurrent(this.Vm) : 0;
      const currentCl = integratedChannels ? integratedChannels[3] / 6 : this.config.activeChannelsEnabled ? this.calciumChlorideChannels.calculateChlorideCurrent(this.Vm) : 0;
      this.cellularSubstrate.applyCurrentFlux('Na', currentNa, subDt, 1);
      this.cellularSubstrate.applyCurrentFlux('K', currentK, subDt, 1);
      this.cellularSubstrate.applyCurrentFlux('Ca', currentCa, subDt, 2);
      this.cellularSubstrate.applyCurrentFlux('Cl', currentCl, subDt, -1);
      this.cellularSubstrate.recordCalciumInflux(currentCa, subDt);

      // Na+/K+ ATPase এখন সরাসরি substrate-এর ion state ও ATP ledger-এ কাজ করে।
      this.lastPumpResult = this.config.sodiumPotassiumPumpEnabled ? this.sodiumPotassiumPump.pumpFromIonCurrents(
        this.cellularSubstrate,
        currentNa,
        currentK,
        subDt,
      ) : this.createEmptyPumpResult();
      // Operator-split electrical coupling of ACTUAL completed transport, not requested
      // cycles. pC / nF = mV. Do not apply these same ion fluxes a second time.
      this.Vm -= this.lastPumpResult.outwardChargePicoCoulombs / this.Cm_nF;
      if (this.config.potassiumChlorideMaxPairsPerMs)
        stepPotassiumChlorideTransport(this.cellularSubstrate, this.config.potassiumChlorideMaxPairsPerMs, subDt);
      if(this.config.sodiumPotassiumChlorideMaxCyclesPerMs)
        stepSodiumPotassiumChlorideTransport(this.cellularSubstrate,this.config.sodiumPotassiumChlorideMaxCyclesPerMs,subDt);



      this.lastCalciumHomeostasisResult = this.config.calciumHomeostasisEnabled
        ? this.calciumHomeostasis.step(this.cellularSubstrate, this.Vm, subDt) : this.createEmptyCalciumHomeostasisResult();
      this.Vm -= (this.lastCalciumHomeostasisResult.pmcaCurrentNa + this.lastCalciumHomeostasisResult.ncxCurrentNa) * subDt / this.Cm_nF;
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
      this.phosphoinositideSynthesis?.step(this.cellularSubstrate, subDt);
      this.lastPhospholipaseCResult = this.phospholipaseC.step(this.cellularSubstrate, subDt);
      this.phosphoinositideSynthesis?.receiveIp3Degradation(this.lastPhospholipaseCResult.ip3DecayedUm);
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
      electricalParameterization: this.config.passiveParameters ? 'passive-testbench' : this.config.electricalParameterization,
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
    if (enabled && this.config.passiveParameters) throw new Error('Passive RC testbench cannot enable active channels');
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
    for (const ion of ['K', 'Na', 'Cl', 'Ca'] as const) {
      this.cellularSubstrate.setIonConcentration('intracellular', ion, this.config.environment[ion].intracellular);
      this.cellularSubstrate.setIonConcentration('extracellular', ion, this.config.environment[ion].extracellular);
    }
    this.lastPumpResult = this.createEmptyPumpResult();
    this.calciumChlorideChannels.reset();
    this.lastCalciumHomeostasisResult = this.createEmptyCalciumHomeostasisResult();
    this.lastSercaResult = this.createEmptySercaResult();
    this.lastCalciumBufferingResult = this.createEmptyCalciumBufferingResult();
    this.ip3Receptor.reset();
    this.lastIp3ReceptorResult = this.createEmptyIp3ReceptorResult();
    this.phospholipaseC.reset();
    this.phosphoinositideSynthesis?.reset();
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
    this.initializeCalciumBuffer();
    // Reset ions and their current-driving caches as one coherent boundary.
    // Do not advance gates, consume ATP or recalibrate the resting leak here.
    this.syncDynamicReversalPotentials();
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
      outwardChargePicoCoulombs: 0,
      outwardCurrentNanoAmps: 0,
    };
  }

  public setIonConcentration(
    ionKey: 'K' | 'Na' | 'Cl' | 'Ca',
    compartment: 'extracellular' | 'intracellular',
    valueMm: number
  ): void {
    if (!Number.isFinite(valueMm) || valueMm <= 0) throw new Error('Positive finite ion concentration required');
    this.cellularSubstrate.setIonConcentration(compartment, ionKey, valueMm);
    this.config.environment[ionKey][compartment] = valueMm;
    this.syncDynamicReversalPotentials();
  }

  public setSurfaceArea(areaUm2: number): void {
    this.requireDensityGeometry();
    if (!Number.isFinite(areaUm2) || areaUm2 <= 0 || areaUm2 > 1e9) throw new Error('Positive bounded membrane area required');
    this.config.surfaceAreaUm2 = areaUm2;
    this.refreshElectricalGeometry();
  }

  public setSpecificCapacitance(ufPerCm2: number): void {
    this.requireDensityGeometry();
    if (!Number.isFinite(ufPerCm2) || ufPerCm2 <= 0 || ufPerCm2 > 100) throw new Error('Positive bounded capacitance density required');
    this.config.specificCapacitanceUfPerCm2 = ufPerCm2;
    this.refreshElectricalGeometry();
  }

  private channelAreaScale(): number {
    return this.config.electricalParameterization === 'area-density' ? this.config.surfaceAreaUm2 * 1e-5 : 1;
  }

  private activeConductances() {
    const scale = this.channelAreaScale();
    return this.config.activeConductanceUs ?? { Na: 120 * scale, K: 36 * scale, Ca: .8 * scale, Cl: .3 * scale };
  }

  private requireDensityGeometry(): void {
    if (this.config.electricalParameterization !== 'area-density' || this.config.passiveParameters)
      throw new Error('Geometry mutation requires area-density mode without a fixed passive testbench');
  }

  private refreshElectricalGeometry(): void {
    const areaCm2 = this.config.surfaceAreaUm2 * 1e-8;
    this.Cm_nF = areaCm2 * this.config.specificCapacitanceUfPerCm2 * 1000;
    // Explicit ionic leak is supplied in whole-cell units, independent of area.
    if (!this.config.ionicLeakConductanceUs) {
      this.gL_uS = areaCm2 * this.config.specificLeakConductanceMsPerCm2 * 1000;
    }
    const conductance = this.activeConductances();
    this.ionGates.setMaxConductances(conductance.Na, conductance.K);
    this.calciumChlorideChannels.setMaxConductances(conductance.Ca, conductance.Cl);
    this.cellularSubstrate.setElectricalGeometry(this.config.surfaceAreaUm2, this.Cm_nF);
    this.calibrateRestingLeakBalance();
  }

  public setPermeability(pK: number, pNa: number, pCl: number): void {
    this.config.permeabilities = { pK, pNa, pCl };
  }

  public getConfig(): MembraneConfig {
    return JSON.parse(JSON.stringify(this.config));
  }
}
