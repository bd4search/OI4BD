/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 12–14: closed-loop chemical synapse.
 *
 * Phase 9–11 engines remain authoritative for their own physical domains;
 * Phase 12 adds one authoritative integrated release decision.
 */

import { CellMembrane } from './CellMembrane';
import { NeurotransmitterPool, type PoolState } from './NeurotransmitterPool';
import {
  PresynapticCalciumReleaseEngine,
  type PresynapticCalciumReleaseResult,
} from './PresynapticCalciumReleaseEngine';
import {
  SynapticVesicleRecyclingEngine,
  type SynapticVesicleRecyclingResult,
} from './SynapticVesicleRecyclingEngine';
import {
  VesicleDockingPrimingEngine,
  type VesicleDockingPrimingResult,
} from './VesicleDockingPrimingEngine';
import {
  PresynapticReleaseMachineryEngine,
  type PresynapticReleaseMachineryResult,
} from './PresynapticReleaseMachineryEngine';
import {
  PostsynapticReceptorEngine,
  type PostsynapticReceptorResult,
  type PostsynapticReceptorType,
} from './PostsynapticReceptorEngine';
import {
  NeurotransmitterLifecycleEngine,
  type NeurotransmitterLifecycleResult,
} from './NeurotransmitterLifecycleEngine';
import {
  RetrogradeSignalingEngine,
  type RetrogradeSignalingResult,
} from './RetrogradeSignalingEngine';
import {
  SynapticPlasticityEngine,
  type SynapticPlasticityResult,
} from './SynapticPlasticityEngine';
import {
  HomeostaticSynapticScalingEngine,
  type HomeostaticSynapticScalingResult,
} from './HomeostaticSynapticScalingEngine';
import { SynapticStateMemoryEngine, type SynapticStateMemoryState } from './SynapticStateMemoryEngine';
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export type NeurotransmitterType = 'Glutamate' | 'GABA';

export interface SynapseConfig {
  type: NeurotransmitterType;
  receptorType: PostsynapticReceptorType;
  cleftWidthNm: number;
  gCa_uS: number;
  ECa_mV: number;
  gReceptor_uS: number;
}

export interface SynapseState {
  type: NeurotransmitterType;
  receptorType: PostsynapticReceptorType;
  presynapticVoltageMv: number;
  calciumCurrentNa: number;
  intracellularCalciumMicroMolar: number;
  fusionProbability: number;
  cleftTransmitterMm: number;
  receptorOpenFraction: number;
  synapticCurrentNa: number;
  postsynapticVoltageMv: number;
  vesiclePool: PoolState;
  releasedMolecules: number;
  presynapticRelease: PresynapticCalciumReleaseResult;
  vesicleRecycling: SynapticVesicleRecyclingResult;
  vesicleDockingPriming: VesicleDockingPrimingResult;
  releaseMachinery: PresynapticReleaseMachineryResult;
  postsynapticReceptor: PostsynapticReceptorResult;
  neurotransmitterLifecycle: NeurotransmitterLifecycleResult;
  retrogradeSignaling: RetrogradeSignalingResult;
  synapticPlasticity: SynapticPlasticityResult;
  homeostaticScaling: HomeostaticSynapticScalingResult;
  synapticStateMemory: SynapticStateMemoryState;
}

export class SynapticJunction {
  public exportCheckpoint(){
    return {schema:'oi.synaptic-junction.v1' as const,scope:'junction-owned-engines-and-spine-only' as const,
      config:{...this.config},runtime:{presynapticVoltage:this.presynapticVoltage,calciumCurrentNa:this.calciumCurrentNa,
        calciumConcUm:this.calciumConcUm,receptorFraction:this.receptorFraction,lastReleasedMolecules:this.lastReleasedMolecules},
      spine:this.postsynapticSpine.exportCheckpoint(),owners:{
        pool:this.vesiclePool.exportCheckpoint(),release:this.presynapticRelease.exportCheckpoint(),
        recycling:this.vesicleRecycling.exportCheckpoint(),docking:this.vesicleDockingPriming.exportCheckpoint(),
        machinery:this.releaseMachinery.exportCheckpoint(),receptor:this.postsynapticReceptor.exportCheckpoint(),
        lifecycle:this.neurotransmitterLifecycle.exportCheckpoint(),retrograde:this.retrogradeSignaling.exportCheckpoint(),
        plasticity:this.synapticPlasticity.exportCheckpoint(),scaling:this.homeostaticScaling.exportCheckpoint(),
        memory:this.synapticStateMemory.exportCheckpoint()}};
  }
  public validateCheckpoint(input:unknown):ReturnType<SynapticJunction['exportCheckpoint']>{
    // Validate on a disposable same-config junction. A late corrupt spine/GPCR
    // cannot partially replace live release/recycling/plasticity owners.
    const staged=new SynapticJunction(this.config.type,this.config);
    staged.restoreCheckpointOwners(input);return staged.exportCheckpoint();
  }
  public importCheckpoint(input:unknown):void{
    this.restoreCheckpointOwners(this.validateCheckpoint(input));
  }
  private restoreCheckpointOwners(input:unknown):void{
    const cp=input as ReturnType<SynapticJunction['exportCheckpoint']>,template=this.exportCheckpoint();
    if(!cp||typeof cp!=='object'||Object.keys(cp).sort().join()!==Object.keys(template).sort().join()||
      !cp.owners||Object.keys(cp.owners).sort().join()!==Object.keys(template.owners).sort().join())
      throw new Error('Invalid synaptic checkpoint ownership');
    const envelope=checkpointTree({schema:cp.schema,scope:cp.scope,config:cp.config,runtime:cp.runtime},
      {schema:template.schema,scope:template.scope,config:template.config,runtime:template.runtime});
    compatibleConfig(envelope.config,this.config);checkpointRange([envelope.runtime.calciumConcUm,envelope.runtime.lastReleasedMolecules]);
    checkpointRange([envelope.runtime.receptorFraction],0,1);
    this.vesiclePool.importCheckpoint(cp.owners.pool);this.presynapticRelease.importCheckpoint(cp.owners.release);
    this.vesicleRecycling.importCheckpoint(cp.owners.recycling);this.vesicleDockingPriming.importCheckpoint(cp.owners.docking);
    this.releaseMachinery.importCheckpoint(cp.owners.machinery);this.postsynapticReceptor.importCheckpoint(cp.owners.receptor);
    this.neurotransmitterLifecycle.importCheckpoint(cp.owners.lifecycle);this.retrogradeSignaling.importCheckpoint(cp.owners.retrograde);
    this.synapticPlasticity.importCheckpoint(cp.owners.plasticity);this.homeostaticScaling.importCheckpoint(cp.owners.scaling);
    this.synapticStateMemory.importCheckpoint(cp.owners.memory);this.postsynapticSpine.importCheckpoint(cp.spine);
    this.presynapticVoltage=envelope.runtime.presynapticVoltage;this.calciumCurrentNa=envelope.runtime.calciumCurrentNa;
    this.calciumConcUm=envelope.runtime.calciumConcUm;this.receptorFraction=envelope.runtime.receptorFraction;
    this.lastReleasedMolecules=envelope.runtime.lastReleasedMolecules;
  }
  private readonly config: SynapseConfig;
  private readonly postsynapticSpine: CellMembrane;
  private readonly vesiclePool: NeurotransmitterPool;
  private readonly presynapticRelease: PresynapticCalciumReleaseEngine;
  private readonly vesicleRecycling: SynapticVesicleRecyclingEngine;
  private readonly vesicleDockingPriming: VesicleDockingPrimingEngine;
  private readonly releaseMachinery: PresynapticReleaseMachineryEngine;
  private readonly postsynapticReceptor: PostsynapticReceptorEngine;
  private readonly neurotransmitterLifecycle: NeurotransmitterLifecycleEngine;
  private readonly retrogradeSignaling: RetrogradeSignalingEngine;
  private readonly synapticPlasticity: SynapticPlasticityEngine;
  private readonly homeostaticScaling: HomeostaticSynapticScalingEngine;
  private readonly synapticStateMemory: SynapticStateMemoryEngine;

  private presynapticVoltage = -65;
  private calciumCurrentNa = 0;
  private calciumConcUm = 0.1;
  private receptorFraction = 0;
  private lastReleasedMolecules = 0;

  constructor(
    type: NeurotransmitterType = 'Glutamate',
    customConfig?: Partial<SynapseConfig>,
  ) {
    this.config = {
      type,
      receptorType: type === 'Glutamate' ? 'AMPA' : 'GABA-A',
      cleftWidthNm: 20,
      gCa_uS: 15,
      ECa_mV: 120,
      gReceptor_uS: type === 'Glutamate' ? 0.18 : 0.15,
      ...customConfig,
    };

    this.postsynapticSpine = new CellMembrane();
    this.vesiclePool = new NeurotransmitterPool();
    this.presynapticRelease = new PresynapticCalciumReleaseEngine({
      calciumConductanceUs: this.config.gCa_uS,
      calciumReversalPotentialMv: this.config.ECa_mV,
    });
    this.vesicleRecycling = new SynapticVesicleRecyclingEngine();
    this.vesicleDockingPriming = new VesicleDockingPrimingEngine();
    this.releaseMachinery = new PresynapticReleaseMachineryEngine();
    this.postsynapticReceptor = new PostsynapticReceptorEngine(
      this.config.receptorType,
      this.config.receptorType === 'AMPA' || this.config.receptorType === 'GABA-A'
        ? { maxConductanceUs: this.config.gReceptor_uS }
        : undefined,
    );
    this.neurotransmitterLifecycle = new NeurotransmitterLifecycleEngine(type);
    this.retrogradeSignaling = new RetrogradeSignalingEngine();
    this.synapticPlasticity = new SynapticPlasticityEngine();
    this.homeostaticScaling = new HomeostaticSynapticScalingEngine();
    this.synapticStateMemory = new SynapticStateMemoryEngine();
  }

  public step(
    presynapticVm: number,
    dt: number,
    atpMultiplier = 1,
    postsynapticFiringRateHz = 0,
    structuralStability = 0.1,
    chlorideTarget?:{voltageMv:number;reversalMv:number},
  ): SynapseState {
    if (!Number.isFinite(presynapticVm)) {
      throw new Error('presynapticVm must be finite');
    }
    if (!Number.isFinite(dt) || dt < 0) {
      throw new Error('dt must be finite and non-negative');
    }
    if (!Number.isFinite(atpMultiplier) || atpMultiplier < 0) {
      throw new Error('atpMultiplier must be finite and non-negative');
    }
    if (!Number.isFinite(postsynapticFiringRateHz) || postsynapticFiringRateHz < 0) {
      throw new Error('postsynapticFiringRateHz must be finite and non-negative');
    }
    if (!Number.isFinite(structuralStability) || structuralStability < 0 || structuralStability > 1) {
      throw new Error('structuralStability must be between 0 and 1');
    }

    if(dt===0)return this.getState();
    this.presynapticVoltage = presynapticVm;

    const presynapticRelease = this.presynapticRelease.step(
      presynapticVm,
      dt,
      atpMultiplier,
    );
    this.calciumCurrentNa = presynapticRelease.calciumCurrentNa;
    this.calciumConcUm = presynapticRelease.calciumNanodomainMicroMolar;

    const dockingPriming = this.vesicleDockingPriming.step(
      this.vesiclePool.getState().rrp,
      dt,
      atpMultiplier,
    );

    const releaseMachinery = this.releaseMachinery.step({
      calciumMicroMolar: this.calciumConcUm,
      dockedFraction: dockingPriming.dockedFraction,
      primedFraction: dockingPriming.primedFraction,
      superPrimedFraction: dockingPriming.superPrimedFraction,
      atpMultiplier,
      dtMs: dt,
      fusionRequested: presynapticRelease.fusionTriggered,
    });

    let releasedMolecules = 0;
    if (releaseMachinery.fusionTriggered) {
      const retrogradeSuppression =
        this.retrogradeSignaling.getState().totalPresynapticReleaseSuppression;
      const effectiveReleaseProbability =
        releaseMachinery.releaseProbability * (1 - retrogradeSuppression);
      releasedMolecules = this.vesiclePool.triggerRelease(
        effectiveReleaseProbability,
      );
      this.lastReleasedMolecules = releasedMolecules;

      if (releasedMolecules > 0) {
        const releasedVesicles =
          releasedMolecules / this.vesiclePool.getMoleculesPerVesicle();
        const releasedFraction = Math.min(1, releasedVesicles / 30);
        this.presynapticRelease.registerFusion(releasedFraction);
        this.vesicleDockingPriming.registerFusion(releasedVesicles);
        this.releaseMachinery.registerFusion(releasedFraction);
        this.vesicleRecycling.registerFusion(releasedVesicles);
      }
    } else {
      this.lastReleasedMolecules = 0;
    }

    const vesicleRecycling = this.vesicleRecycling.step(dt, atpMultiplier);
    const recycledVesicles = this.vesicleRecycling.consumeReadyVesicles();
    this.vesiclePool.acceptRecycledVesicles(recycledVesicles);
    this.vesiclePool.mobilizeReserveToRrp(dt, atpMultiplier);

    const neurotransmitterLifecycle = this.neurotransmitterLifecycle.step(
      dt,
      releasedMolecules,
      atpMultiplier,
    );

    const vPost = this.postsynapticSpine.getState().membranePotentialMv;
    const postsynapticReceptor = this.postsynapticReceptor.step(
      neurotransmitterLifecycle.cleftConcentrationMm,
      (this.config.receptorType==='GABA-A'?chlorideTarget?.voltageMv:undefined)??vPost,
      dt,
      chlorideTarget?.reversalMv,
    );
    this.receptorFraction = postsynapticReceptor.openingFraction;

    if (postsynapticReceptor.synapticCurrentNa !== 0) {
      this.postsynapticSpine.injectCurrent(-postsynapticReceptor.synapticCurrentNa);
    }

    if (postsynapticReceptor.calciumCurrentNa !== 0) {
      this.postsynapticSpine.applyExternalCalciumCurrent(
        postsynapticReceptor.calciumCurrentNa,
        dt,
      );
    }

    const substrateState = this.postsynapticSpine.getCellularSubstrateState();
    // The authoritative intracellular Ca2+ compartment is used as the
    // plasticity induction signal. It is a reduced-order compartment model,
    // not an absolute single-spine molecular concentration measurement.
    const nmdaCalciumProxyMicroMolar =
      substrateState.intracellular.Ca * 1000;
    const retrogradeSignaling = this.retrogradeSignaling.step({
      postsynapticCalciumMicroMolar: nmdaCalciumProxyMicroMolar,
      postsynapticGqActiveFraction: substrateState.gqActiveFraction,
      dtMs: dt,
    });
    const synapticPlasticity = this.synapticPlasticity.step({
      nmdaCalciumMicroMolar: nmdaCalciumProxyMicroMolar,
      postsynapticCalciumMicroMolar: nmdaCalciumProxyMicroMolar,
      retrogradeSuppression: retrogradeSignaling.totalPresynapticReleaseSuppression,
      dtMs: dt,
    });
    const homeostaticScaling = this.homeostaticScaling.step(
      postsynapticFiringRateHz,
      dt,
    );
    const synapticStateMemory = this.synapticStateMemory.step({
      dtMs: dt,
      synapticWeight: synapticPlasticity.weight,
      baselineWeight: 1,
      proteinSynthesisFraction: synapticPlasticity.proteinSynthesisFraction,
      pnnStability: structuralStability,
      recentActivity: Math.min(1, Math.abs(this.receptorFraction) + (releasedMolecules > 0 ? 0.4 : 0)),
    });

    const effectiveSynapticGain =
      synapticPlasticity.ampaGain * homeostaticScaling.weightScale;
    const weightedSynapticCurrent =
      postsynapticReceptor.synapticCurrentNa * effectiveSynapticGain;
    // Clear a previous frame's drive when this frame's receptor current is zero.
    this.postsynapticSpine.injectCurrent(-weightedSynapticCurrent);
    this.postsynapticSpine.step(dt);

    return {
      type: this.config.type,
      receptorType: this.config.receptorType,
      presynapticVoltageMv: this.presynapticVoltage,
      calciumCurrentNa: this.calciumCurrentNa,
      intracellularCalciumMicroMolar: this.calciumConcUm,
      fusionProbability: releaseMachinery.releaseProbability,
      cleftTransmitterMm: neurotransmitterLifecycle.cleftConcentrationMm,
      receptorOpenFraction: this.receptorFraction,
      synapticCurrentNa: weightedSynapticCurrent,
      postsynapticVoltageMv: this.postsynapticSpine.getState().membranePotentialMv,
      vesiclePool: this.vesiclePool.getState(),
      releasedMolecules,
      presynapticRelease,
      vesicleRecycling,
      vesicleDockingPriming: dockingPriming,
      releaseMachinery,
      postsynapticReceptor,
      neurotransmitterLifecycle,
      retrogradeSignaling,
      synapticPlasticity,
      homeostaticScaling,
      synapticStateMemory,
    };
  }

  public getState(): SynapseState {
    return {
      type: this.config.type,
      receptorType: this.config.receptorType,
      presynapticVoltageMv: this.presynapticVoltage,
      calciumCurrentNa: this.calciumCurrentNa,
      intracellularCalciumMicroMolar: this.calciumConcUm,
      fusionProbability: this.releaseMachinery.getState().releaseProbability,
      cleftTransmitterMm: this.neurotransmitterLifecycle.getState().cleftConcentrationMm,
      receptorOpenFraction: this.receptorFraction,
      synapticCurrentNa: this.postsynapticReceptor.getState().synapticCurrentNa *
        this.synapticPlasticity.getState().ampaGain *
        this.homeostaticScaling.getState().weightScale,
      postsynapticVoltageMv: this.postsynapticSpine.getState().membranePotentialMv,
      vesiclePool: this.vesiclePool.getState(),
      releasedMolecules: this.lastReleasedMolecules,
      presynapticRelease: this.presynapticRelease.getState(),
      vesicleRecycling: {
        ...this.vesicleRecycling.getState(),
        dtMs: 0,
        atpMultiplier: 1,
        endocytosedVesicles: 0,
        scissionCompletedVesicles: 0,
        uncoatedVesicles: 0,
        refilledVesicles: 0,
      },
      vesicleDockingPriming: this.vesicleDockingPriming.getState(),
      releaseMachinery: this.releaseMachinery.getState(),
      postsynapticReceptor: this.postsynapticReceptor.getState(),
      neurotransmitterLifecycle: this.neurotransmitterLifecycle.getState(),
      retrogradeSignaling: this.retrogradeSignaling.getState(),
      synapticPlasticity: this.synapticPlasticity.getState(),
      homeostaticScaling: this.homeostaticScaling.getState(),
      synapticStateMemory: this.synapticStateMemory.getState(),
    };
  }

  public getPostsynapticSpine(): CellMembrane { return this.postsynapticSpine; }
  public getVesiclePool(): NeurotransmitterPool { return this.vesiclePool; }
  public getPresynapticReleaseEngine(): PresynapticCalciumReleaseEngine { return this.presynapticRelease; }
  public getVesicleRecyclingEngine(): SynapticVesicleRecyclingEngine { return this.vesicleRecycling; }
  public getVesicleDockingPrimingEngine(): VesicleDockingPrimingEngine { return this.vesicleDockingPriming; }
  public getReleaseMachineryEngine(): PresynapticReleaseMachineryEngine { return this.releaseMachinery; }
  public getPostsynapticReceptorEngine(): PostsynapticReceptorEngine { return this.postsynapticReceptor; }
  public getNeurotransmitterLifecycleEngine(): NeurotransmitterLifecycleEngine { return this.neurotransmitterLifecycle; }
  public getRetrogradeSignalingEngine(): RetrogradeSignalingEngine { return this.retrogradeSignaling; }
  public getSynapticPlasticityEngine(): SynapticPlasticityEngine { return this.synapticPlasticity; }
  public getHomeostaticScalingEngine(): HomeostaticSynapticScalingEngine { return this.homeostaticScaling; }
  public getSynapticStateMemoryEngine(): SynapticStateMemoryEngine { return this.synapticStateMemory; }

  public reset(): void {
    this.presynapticVoltage = -65;
    this.calciumCurrentNa = 0;
    this.calciumConcUm = 0.1;
    this.receptorFraction = 0;
    this.lastReleasedMolecules = 0;
    this.vesiclePool.reset();
    this.presynapticRelease.reset();
    this.vesicleRecycling.reset();
    this.vesicleDockingPriming.reset();
    this.releaseMachinery.reset();
    this.postsynapticReceptor.reset();
    this.neurotransmitterLifecycle.reset();
    this.retrogradeSignaling.reset();
    this.synapticPlasticity.reset();
    this.homeostaticScaling.reset();
    this.synapticStateMemory.reset();
    this.postsynapticSpine.reset();
  }
}
