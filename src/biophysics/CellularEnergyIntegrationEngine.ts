/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 28: cellular energy integration.
 *
 * The per-cell Mitochondria remains the authoritative ATP owner.
 * This engine integrates activity, substrate/oxygen availability and glial
 * support into a bounded metabolic demand/supply state without duplicating ATP.
 */
export interface CellularEnergyInput {
  dtMs: number;
  spikeRateHz: number;
  synapticReleaseEvents: number;
  calciumLoad: number;
  atpPercentage: number;
  oxygenAvailability?: number;
  glucoseAvailability?: number;
  lactateSupport?: number;
}
export interface CellularEnergyState {
  neuronalActivity: number;
  synapticDemand: number;
  calciumDemand: number;
  oxidativeSupply: number;
  substrateSupply: number;
  glialSupport: number;
  metabolicDemand: number;
  supplyDemandBalance: number;
  recoveryFraction: number;
  stressFraction: number;
}
import {checkpointTree, checkpointRange} from './checkpointValidation';
export class CellularEnergyIntegrationEngine {
  private state: CellularEnergyState = {
    neuronalActivity: 0, synapticDemand: 0, calciumDemand: 0,
    oxidativeSupply: 1, substrateSupply: 1, glialSupport: 0,
    metabolicDemand: 0, supplyDemandBalance: 1, recoveryFraction: 1,
    stressFraction: 0,
  };

  public step(input: CellularEnergyInput): CellularEnergyState {
    if (!Number.isFinite(input.dtMs) || input.dtMs < 0 ||
        !Number.isFinite(input.spikeRateHz) || input.spikeRateHz < 0 ||
        !Number.isFinite(input.synapticReleaseEvents) || input.synapticReleaseEvents < 0 ||
        !Number.isFinite(input.calciumLoad) || input.calciumLoad < 0 ||
        !Number.isFinite(input.atpPercentage)) {
      throw new Error('cellular energy inputs must be finite and non-negative where applicable');
    }
    const activity = Math.min(1, input.spikeRateHz / 100);
    const synaptic = Math.min(1, input.synapticReleaseEvents / 20);
    const calcium = Math.min(1, input.calciumLoad / 100);
    const oxygen = Math.max(0, Math.min(1, input.oxygenAvailability ?? 1));
    const glucose = Math.max(0, Math.min(1, input.glucoseAvailability ?? 1));
    const lactate = Math.max(0, Math.min(1, input.lactateSupport ?? 0));
    const atp = Math.max(0, Math.min(1, input.atpPercentage / 100));

    const demand = Math.min(1, 0.45 * activity + 0.35 * synaptic + 0.20 * calcium);
    const oxidative = oxygen * (0.55 + 0.45 * atp);
    const substrate = glucose * 0.75 + lactate * 0.25;
    const glial = Math.min(1, 0.65 * lactate + 0.35 * glucose);
    const supply = Math.min(1, 0.60 * oxidative + 0.40 * substrate);
    const balance = Math.max(0, Math.min(1, supply - demand + 0.5));
    const stress = Math.max(0, Math.min(1, demand - supply));
    const recovery = Math.max(0, Math.min(1, 0.55 * atp + 0.25 * supply + 0.20 * glial));

    this.state = {
      neuronalActivity: activity,
      synapticDemand: synaptic,
      calciumDemand: calcium,
      oxidativeSupply: oxidative,
      substrateSupply: substrate,
      glialSupport: glial,
      metabolicDemand: demand,
      supplyDemandBalance: balance,
      recoveryFraction: recovery,
      stressFraction: stress,
    };
    return { ...this.state };
  }

  public getState(): CellularEnergyState { return { ...this.state }; }
  /** Retained reduced-model state only; ATP/molecule stocks remain in their cell owners. */
  public exportCheckpoint(){return {schema:'oi.cellular-energy-integration.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<CellularEnergyIntegrationEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset(): void {
    this.state = {
      neuronalActivity: 0, synapticDemand: 0, calciumDemand: 0,
      oxidativeSupply: 1, substrateSupply: 1, glialSupport: 0,
      metabolicDemand: 0, supplyDemandBalance: 1, recoveryFraction: 1,
      stressFraction: 0,
    };
  }
}
