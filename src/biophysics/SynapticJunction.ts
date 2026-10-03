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
}

export class SynapticJunction {
  private readonly config: SynapseConfig;
  private readonly postsynapticSpine: CellMembrane;
  private readonly vesiclePool: NeurotransmitterPool;
  private readonly presynapticRelease: PresynapticCalciumReleaseEngine;
  private readonly vesicleRecycling: SynapticVesicleRecyclingEngine;
  private readonly vesicleDockingPriming: VesicleDockingPrimingEngine;
  private readonly releaseMachinery: PresynapticReleaseMachineryEngine;
  private readonly postsynapticReceptor: PostsynapticReceptorEngine;
  private readonly neurotransmitterLifecycle: NeurotransmitterLifecycleEngine;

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
  }

  public step(
    presynapticVm: number,
    dt: number,
    atpMultiplier = 1,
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
      releasedMolecules = this.vesiclePool.triggerRelease(
        releaseMachinery.releaseProbability,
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
      vPost,
      dt,
    );
    this.receptorFraction = postsynapticReceptor.openingFraction;

    if (postsynapticReceptor.synapticCurrentNa !== 0) {
      this.postsynapticSpine.injectCurrent(-postsynapticReceptor.synapticCurrentNa);
    }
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
      synapticCurrentNa: postsynapticReceptor.synapticCurrentNa,
      postsynapticVoltageMv: this.postsynapticSpine.getState().membranePotentialMv,
      vesiclePool: this.vesiclePool.getState(),
      releasedMolecules,
      presynapticRelease,
      vesicleRecycling,
      vesicleDockingPriming: dockingPriming,
      releaseMachinery,
      postsynapticReceptor,
      neurotransmitterLifecycle,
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
      synapticCurrentNa: this.postsynapticReceptor.getState().synapticCurrentNa,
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
    this.postsynapticSpine.reset();
  }
}
