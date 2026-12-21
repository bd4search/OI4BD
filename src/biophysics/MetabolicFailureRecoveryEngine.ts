/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 35: metabolic failure and recovery dynamics.
 *
 * Integrates ATP/substrate/oxygen limitation with reversible stress and
 * ion-homeostasis recovery. It does not own ATP; Mitochondria remains canonical.
 */
export interface MetabolicFailureRecoveryInput {
  dtMs: number;
  atpPercentage: number;
  oxygenAvailability: number;
  glucoseAvailability: number;
  calciumLoad: number;
  mitochondrialCapacity: number;
}

export interface MetabolicFailureRecoveryState {
  energyDeficit: number;
  hypoxicStress: number;
  calciumStress: number;
  ionHomeostasisFraction: number;
  failureFraction: number;
  recoveryFraction: number;
  metabolicReserve: number;
}

import {checkpointTree, checkpointRange} from './checkpointValidation';
export class MetabolicFailureRecoveryEngine {
  private state: MetabolicFailureRecoveryState = this.empty();

  public step(input: MetabolicFailureRecoveryInput): MetabolicFailureRecoveryState {
    const finite=[input.dtMs,input.atpPercentage,input.oxygenAvailability,input.glucoseAvailability,input.calciumLoad,input.mitochondrialCapacity];
    if(!finite.every(Number.isFinite) || input.dtMs<0) throw new Error('metabolic recovery inputs must be finite');
    const atp=this.clamp(input.atpPercentage/100);
    const oxygen=this.clamp(input.oxygenAvailability);
    const glucose=this.clamp(input.glucoseAvailability);
    const calcium=this.clamp(input.calciumLoad);
    const capacity=this.clamp(input.mitochondrialCapacity);
    const supply=this.clamp(0.45*atp+0.25*oxygen+0.20*glucose+0.10*capacity);
    const demand=this.clamp(0.35+0.35*calcium+0.30*(1-capacity));
    const deficit=this.clamp(demand-supply);
    const failureTarget=this.clamp((deficit-0.05)/0.75);
    const stress=this.clamp(0.55*(1-oxygen)+0.25*(1-atp)+0.20*calcium);
    const alpha=1-Math.exp(-input.dtMs/750);
    const recoveryTarget=this.clamp((supply-demand+0.25)/0.75);
    this.state={
      energyDeficit:deficit,
      hypoxicStress:this.clamp(1-oxygen),
      calciumStress:calcium,
      ionHomeostasisFraction:this.clamp(1-0.85*deficit-0.25*calcium),
      failureFraction:this.state.failureFraction+(failureTarget-this.state.failureFraction)*alpha,
      recoveryFraction:this.state.recoveryFraction+(recoveryTarget-this.state.recoveryFraction)*alpha,
      metabolicReserve:this.clamp(0.15+0.85*supply-stress*0.35),
    };
    return this.getState();
  }

  public getState(): MetabolicFailureRecoveryState { return { ...this.state }; }
  /** Retained reduced-model state only; ATP/molecule stocks remain in their cell owners. */
  public exportCheckpoint(){return {schema:'oi.metabolic-failure-recovery.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<MetabolicFailureRecoveryEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset(): void { this.state=this.empty(); }
  private empty():MetabolicFailureRecoveryState{return{energyDeficit:0,hypoxicStress:0,calciumStress:0,ionHomeostasisFraction:1,failureFraction:0,recoveryFraction:0.25,metabolicReserve:1};}
  private clamp(value:number):number{return Math.max(0,Math.min(1,value));}
}
