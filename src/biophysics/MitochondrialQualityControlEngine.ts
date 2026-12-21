/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 34: reduced-order mitochondrial dynamics and quality control.
 *
 * Models fusion/fission balance, damage segregation, mitophagy and
 * functional recovery without duplicating the authoritative ATP ledger.
 */
export interface MitochondrialQualityControlInput {
  dtMs: number;
  atpPercentage: number;
  membranePotentialFraction: number;
  rosFraction: number;
  metabolicDemand: number;
}

export interface MitochondrialQualityControlState {
  fusionFraction: number;
  fissionFraction: number;
  damageFraction: number;
  mitophagyFraction: number;
  healthyFraction: number;
  qualityIndex: number;
  functionalCapacity: number;
}

import {checkpointTree, checkpointRange} from './checkpointValidation';
export class MitochondrialQualityControlEngine {
  private state: MitochondrialQualityControlState = this.empty();

  public step(input: MitochondrialQualityControlInput): MitochondrialQualityControlState {
    const finite = [input.dtMs,input.atpPercentage,input.membranePotentialFraction,input.rosFraction,input.metabolicDemand];
    if (!finite.every(Number.isFinite) || input.dtMs < 0) throw new Error('mitochondrial quality-control inputs must be finite');
    const atp = this.clamp(input.atpPercentage / 100);
    const potential = this.clamp(input.membranePotentialFraction);
    const ros = this.clamp(input.rosFraction);
    const demand = this.clamp(input.metabolicDemand);

    const damage = this.clamp(
      0.45 * (1 - atp) + 0.30 * (1 - potential) + 0.25 * ros + 0.10 * demand
    );
    const fission = this.clamp(0.20 + 0.65 * damage);
    const fusion = this.clamp(0.75 - 0.55 * damage + 0.15 * atp);
    const mitophagyTarget = this.clamp((damage - 0.20) / 0.80);
    const alpha = 1 - Math.exp(-input.dtMs / 500);
    this.state = {
      fusionFraction: fusion,
      fissionFraction: fission,
      damageFraction: damage,
      mitophagyFraction: this.state.mitophagyFraction + (mitophagyTarget - this.state.mitophagyFraction) * alpha,
      healthyFraction: this.clamp(1 - damage - 0.20 * this.state.mitophagyFraction),
      qualityIndex: this.clamp(1 - 0.65 * damage - 0.25 * ros),
      functionalCapacity: this.clamp(0.25 + 0.75 * (1 - damage) * potential * (0.6 + 0.4 * atp)),
    };
    return this.getState();
  }

  public getState(): MitochondrialQualityControlState { return { ...this.state }; }
  /** Retained reduced-model state only; ATP/molecule stocks remain in their cell owners. */
  public exportCheckpoint(){return {schema:'oi.mitochondrial-quality-control.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<MitochondrialQualityControlEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset(): void { this.state = this.empty(); }

  private empty(): MitochondrialQualityControlState {
    return { fusionFraction:0.75, fissionFraction:0.2, damageFraction:0, mitophagyFraction:0, healthyFraction:1, qualityIndex:1, functionalCapacity:1 };
  }
  private clamp(value:number):number { return Math.max(0, Math.min(1, value)); }
}
