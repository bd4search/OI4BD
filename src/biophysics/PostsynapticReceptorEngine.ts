/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 13: AMPA, NMDA, GABA-A and GABA-B postsynaptic receptor engine.
 *
 * Ionotropic receptors use ligand-gated conductance states. NMDA adds
 * voltage-dependent Mg2+ block. GABA-B reuses the Phase 7 GPCR occupancy
 * architecture and adds an aggregate Gi/o -> GIRK/CaV inhibitory state.
 */

import { GpcrReceptor } from './GpcrReceptor';
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export type PostsynapticReceptorType = 'AMPA' | 'NMDA' | 'GABA-A' | 'GABA-B';

export interface PostsynapticReceptorConfig {
  type: PostsynapticReceptorType;
  reversalPotentialMv: number;
  maxConductanceUs: number;
  ligandKonPerMmMs: number;
  ligandKoffPerMs: number;
  desensitizationTauMs: number;
  magnesiumMillimolar: number;
  mgBlockVoltageSlopeMv: number;
  giActivationTauMs: number;
  girkConductanceUs: number;
}

export interface PostsynapticReceptorResult {
  type: PostsynapticReceptorType;
  ligandConcentrationMm: number;
  ligandBoundFraction: number;
  activationFraction: number;
  openingFraction: number;
  desensitizationFraction: number;
  mgBlockFraction: number;
  effectivePermeability: number;
  synapticCurrentNa: number;
  calciumCurrentNa: number;
  sodiumCurrentNa: number;
  potassiumCurrentNa: number;
  chlorideCurrentNa: number;
  metabotropicInhibitionFraction: number;
}

const DEFAULTS: Record<PostsynapticReceptorType, Omit<PostsynapticReceptorConfig, 'type'>> = {
  AMPA: {
    reversalPotentialMv: 0,
    maxConductanceUs: 0.18,
    ligandKonPerMmMs: 6,
    ligandKoffPerMs: 1.2,
    desensitizationTauMs: 4,
    magnesiumMillimolar: 0,
    mgBlockVoltageSlopeMv: 16,
    giActivationTauMs: 80,
    girkConductanceUs: 0,
  },
  NMDA: {
    reversalPotentialMv: 0,
    maxConductanceUs: 0.06,
    ligandKonPerMmMs: 1.2,
    ligandKoffPerMs: 0.12,
    desensitizationTauMs: 120,
    magnesiumMillimolar: 1,
    mgBlockVoltageSlopeMv: 16,
    giActivationTauMs: 80,
    girkConductanceUs: 0,
  },
  'GABA-A': {
    reversalPotentialMv: -70,
    maxConductanceUs: 0.15,
    ligandKonPerMmMs: 5,
    ligandKoffPerMs: 1,
    desensitizationTauMs: 20,
    magnesiumMillimolar: 0,
    mgBlockVoltageSlopeMv: 16,
    giActivationTauMs: 80,
    girkConductanceUs: 0,
  },
  'GABA-B': {
    reversalPotentialMv: -85,
    maxConductanceUs: 0,
    ligandKonPerMmMs: 0,
    ligandKoffPerMs: 0,
    desensitizationTauMs: 250,
    magnesiumMillimolar: 0,
    mgBlockVoltageSlopeMv: 16,
    giActivationTauMs: 80,
    girkConductanceUs: 0.08,
  },
};

export class PostsynapticReceptorEngine {
  public exportCheckpoint(){
    return {schema:'oi.postsynaptic-receptor.v1' as const,config:{...this.config},
      runtime:{ligandBoundFraction:this.ligandBoundFraction,openingFraction:this.openingFraction,
        desensitizationFraction:this.desensitizationFraction,metabotropicInhibitionFraction:this.metabotropicInhibitionFraction},
      gpcr:this.gpcr?[this.gpcr.exportCheckpoint()]:[],lastResult:{...this.lastResult}};
  }
  public validateCheckpoint(input:unknown):ReturnType<PostsynapticReceptorEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());compatibleConfig(cp.config,this.config);
    checkpointRange(Object.values(cp.runtime),0,1);
    if(this.gpcr){const staged=new GpcrReceptor(this.gpcr.exportCheckpoint().config);staged.importCheckpoint(cp.gpcr[0]);}
    return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);
    if(this.gpcr)this.gpcr.importCheckpoint(cp.gpcr[0]);
    this.ligandBoundFraction=cp.runtime.ligandBoundFraction;this.openingFraction=cp.runtime.openingFraction;
    this.desensitizationFraction=cp.runtime.desensitizationFraction;
    this.metabotropicInhibitionFraction=cp.runtime.metabotropicInhibitionFraction;this.lastResult=cp.lastResult;
  }
  private readonly config: PostsynapticReceptorConfig;
  private ligandBoundFraction = 0;
  private openingFraction = 0;
  private desensitizationFraction = 0;
  private metabotropicInhibitionFraction = 0;
  private gpcr?: GpcrReceptor;
  private lastResult: PostsynapticReceptorResult;

  constructor(type: PostsynapticReceptorType = 'AMPA', custom?: Partial<PostsynapticReceptorConfig>) {
    const defaults = DEFAULTS[type];
    this.config = { type, ...defaults, ...custom };
    this.validateConfig();

    if (type === 'GABA-B') {
      this.gpcr = new GpcrReceptor({
        ligandKonPerUmMs: 0.02,
        ligandKoffPerMs: 0.004,
        activationTauMs: 30,
        basalActivityFraction: 0,
        ligandEfficacy: 1,
      });
    }

    this.lastResult = this.createEmptyResult();
  }

  public getConfig(): PostsynapticReceptorConfig {
    return { ...this.config };
  }

  public getState(): PostsynapticReceptorResult {
    return { ...this.lastResult };
  }

  public step(
    ligandConcentrationMm: number,
    membraneVoltageMv: number,
    dtMs: number,
    chlorideReversalMv?:number,
  ): PostsynapticReceptorResult {
    if (!Number.isFinite(ligandConcentrationMm) || ligandConcentrationMm < 0) {
      throw new Error('ligandConcentrationMm must be finite and non-negative');
    }
    if (chlorideReversalMv!==undefined&&!Number.isFinite(chlorideReversalMv))throw Error('Finite chloride reversal required');
    if (!Number.isFinite(membraneVoltageMv)) {
      throw new Error('membraneVoltageMv must be finite');
    }
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    if (this.config.type === 'GABA-B') {
      return this.stepGabaB(ligandConcentrationMm, membraneVoltageMv, dtMs);
    }

    const bindingRate =
      this.config.ligandKonPerMmMs *
      ligandConcentrationMm *
      (1 - this.ligandBoundFraction);
    const unbindingRate =
      this.config.ligandKoffPerMs * this.ligandBoundFraction;
    this.ligandBoundFraction = Math.min(
      1,
      Math.max(
        0,
        this.ligandBoundFraction + (bindingRate - unbindingRate) * dtMs,
      ),
    );

    const openingAlpha = 1 - Math.exp(-dtMs / Math.max(0.001, this.config.desensitizationTauMs / 3));
    this.openingFraction +=
      (this.ligandBoundFraction - this.openingFraction) * openingAlpha;

    const desensitizationTarget = this.ligandBoundFraction;
    const desensitizationAlpha =
      1 - Math.exp(-dtMs / this.config.desensitizationTauMs);
    this.desensitizationFraction +=
      (desensitizationTarget - this.desensitizationFraction) * desensitizationAlpha;

    const effectiveOpening = Math.min(
      1,
      Math.max(0, this.openingFraction * (1 - 0.65 * this.desensitizationFraction)),
    );

    const mgBlockFraction = this.config.type === 'NMDA'
      ? this.calculateMgBlock(membraneVoltageMv)
      : 0;
    const effectivePermeability = effectiveOpening * (1 - mgBlockFraction);
    const synapticCurrentNa =
      this.config.maxConductanceUs *
      effectivePermeability *
      (membraneVoltageMv - (this.config.type==='GABA-A'?chlorideReversalMv??this.config.reversalPotentialMv:this.config.reversalPotentialMv));

    const calciumCurrentNa = this.config.type === 'NMDA'
      ? synapticCurrentNa * 0.1
      : 0;
    const sodiumCurrentNa = this.config.type === 'AMPA'
      ? synapticCurrentNa * 0.6
      : this.config.type === 'NMDA'
        ? synapticCurrentNa * 0.1
        : 0;
    const potassiumCurrentNa = this.config.type === 'AMPA'
      ? synapticCurrentNa * 0.4
      : this.config.type === 'NMDA'
        ? synapticCurrentNa * 0.8
        : 0;
    const chlorideCurrentNa = this.config.type === 'GABA-A'
      ? synapticCurrentNa
      : 0;

    this.lastResult = {
      type: this.config.type,
      ligandConcentrationMm,
      ligandBoundFraction: this.ligandBoundFraction,
      activationFraction: effectiveOpening,
      openingFraction: effectiveOpening,
      desensitizationFraction: this.desensitizationFraction,
      mgBlockFraction,
      effectivePermeability,
      synapticCurrentNa,
      calciumCurrentNa,
      sodiumCurrentNa,
      potassiumCurrentNa,
      chlorideCurrentNa,
      metabotropicInhibitionFraction: 0,
    };
    return this.getState();
  }

  public reset(): void {
    this.ligandBoundFraction = 0;
    this.openingFraction = 0;
    this.desensitizationFraction = 0;
    this.metabotropicInhibitionFraction = 0;
    this.gpcr?.reset();
    this.lastResult = this.createEmptyResult();
  }

  private stepGabaB(
    ligandConcentrationMm: number,
    membraneVoltageMv: number,
    dtMs: number,
  ): PostsynapticReceptorResult {
    if (!this.gpcr) {
      throw new Error('GABA-B GPCR state is not initialized');
    }

    const ligandUm = ligandConcentrationMm * 1000;
    this.gpcr.setLigandConcentrationUm(ligandUm);
    const gpcrResult = this.gpcr.step({
      setGpcrLigandConcentrationUm: () => undefined,
      setGpcrLigandOccupancyFraction: () => undefined,
      setGpcrActiveFraction: () => undefined,
    }, dtMs);

    const activation = gpcrResult.activeFractionAfter;
    const alpha = 1 - Math.exp(-dtMs / this.config.giActivationTauMs);
    this.metabotropicInhibitionFraction +=
      (activation - this.metabotropicInhibitionFraction) * alpha;

    const girkCurrentNa =
      this.config.girkConductanceUs *
      this.metabotropicInhibitionFraction *
      (membraneVoltageMv - this.config.reversalPotentialMv);

    this.lastResult = {
      type: 'GABA-B',
      ligandConcentrationMm,
      ligandBoundFraction: gpcrResult.ligandOccupancyFraction,
      activationFraction: activation,
      openingFraction: this.metabotropicInhibitionFraction,
      desensitizationFraction: 0,
      mgBlockFraction: 0,
      effectivePermeability: this.metabotropicInhibitionFraction,
      synapticCurrentNa: girkCurrentNa,
      calciumCurrentNa: -activation * 0.05,
      sodiumCurrentNa: 0,
      potassiumCurrentNa: girkCurrentNa,
      chlorideCurrentNa: 0,
      metabotropicInhibitionFraction: this.metabotropicInhibitionFraction,
    };
    return this.getState();
  }

  private calculateMgBlock(membraneVoltageMv: number): number {
    const mg = this.config.magnesiumMillimolar;
    return Math.min(
      1,
      Math.max(
        0,
        (mg / 3.57) *
          Math.exp(-0.062 * membraneVoltageMv) /
          (1 + (mg / 3.57) * Math.exp(-0.062 * membraneVoltageMv)),
      ),
    );
  }

  private createEmptyResult(): PostsynapticReceptorResult {
    return {
      type: this.config.type,
      ligandConcentrationMm: 0,
      ligandBoundFraction: 0,
      activationFraction: 0,
      openingFraction: 0,
      desensitizationFraction: 0,
      mgBlockFraction: this.config.type === 'NMDA' ? 1 : 0,
      effectivePermeability: 0,
      synapticCurrentNa: 0,
      calciumCurrentNa: 0,
      sodiumCurrentNa: 0,
      potassiumCurrentNa: 0,
      chlorideCurrentNa: 0,
      metabotropicInhibitionFraction: 0,
    };
  }

  private validateConfig(): void {
    if (
      !Number.isFinite(this.config.reversalPotentialMv) ||
      !Number.isFinite(this.config.maxConductanceUs) ||
      this.config.maxConductanceUs < 0 ||
      !Number.isFinite(this.config.desensitizationTauMs) ||
      this.config.desensitizationTauMs <= 0 ||
      !Number.isFinite(this.config.magnesiumMillimolar) ||
      this.config.magnesiumMillimolar < 0 ||
      !Number.isFinite(this.config.mgBlockVoltageSlopeMv) ||
      this.config.mgBlockVoltageSlopeMv <= 0 ||
      !Number.isFinite(this.config.giActivationTauMs) ||
      this.config.giActivationTauMs <= 0 ||
      !Number.isFinite(this.config.girkConductanceUs) ||
      this.config.girkConductanceUs < 0
    ) {
      throw new Error('Invalid postsynaptic receptor configuration');
    }
    if (this.config.type !== 'GABA-B' && (
      !Number.isFinite(this.config.ligandKonPerMmMs) ||
      this.config.ligandKonPerMmMs <= 0 ||
      !Number.isFinite(this.config.ligandKoffPerMs) ||
      this.config.ligandKoffPerMs <= 0
    )) {
      throw new Error('Ionotropic receptor ligand kinetics must be positive');
    }
  }
}
