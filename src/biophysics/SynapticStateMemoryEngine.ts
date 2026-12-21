/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 36: synaptic efficacy as a persistent cellular memory state.
 *
 * The engine does not replace SynapticPlasticityEngine. It combines existing
 * weight, protein-synthesis, PNN and activity signals into a bounded
 * cellular/structural trace with reversible consolidation and decay.
 */
export interface SynapticStateMemoryInput {
  dtMs: number;
  synapticWeight: number;
  baselineWeight: number;
  proteinSynthesisFraction: number;
  pnnStability: number;
  recentActivity: number;
}

export interface SynapticStateMemoryState {
  efficacyTrace: number;
  biochemicalTrace: number;
  structuralStability: number;
  consolidationFraction: number;
  decayFraction: number;
  memoryPersistence: number;
}

import {checkpointTree,checkpointRange} from './checkpointValidation';

export class SynapticStateMemoryEngine {
  public exportCheckpoint(){return {schema:'oi.synaptic-state-memory.v1' as const,state:{...this.state}};}
  public validateCheckpoint(input:unknown):ReturnType<SynapticStateMemoryEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  private state: SynapticStateMemoryState = this.empty();

  public step(input: SynapticStateMemoryInput): SynapticStateMemoryState {
    const finite=[input.dtMs,input.synapticWeight,input.baselineWeight,input.proteinSynthesisFraction,input.pnnStability,input.recentActivity];
    if(!finite.every(Number.isFinite)||input.dtMs<0||input.baselineWeight<=0) throw new Error('synaptic memory inputs must be finite');
    const efficacy=this.clamp(input.synapticWeight/(input.baselineWeight*1.5));
    const biochemical=this.clamp(input.proteinSynthesisFraction);
    const pnn=this.clamp(input.pnnStability);
    const activity=this.clamp(input.recentActivity);
    const consolidationTarget=this.clamp(0.55*biochemical+0.30*pnn+0.15*efficacy);
    const decayTarget=this.clamp((1-activity)*(1-pnn)*0.45);
    const alpha=1-Math.exp(-input.dtMs/3000);
    this.state={
      efficacyTrace:this.state.efficacyTrace+(efficacy-this.state.efficacyTrace)*alpha,
      biochemicalTrace:this.state.biochemicalTrace+(biochemical-this.state.biochemicalTrace)*alpha,
      structuralStability:this.clamp(0.45*pnn+0.35*biochemical+0.20*efficacy),
      consolidationFraction:this.state.consolidationFraction+(consolidationTarget-this.state.consolidationFraction)*alpha,
      decayFraction:this.state.decayFraction+(decayTarget-this.state.decayFraction)*alpha,
      memoryPersistence:this.clamp(0.45*this.state.efficacyTrace+0.30*this.state.consolidationFraction+0.25*this.state.structuralStability),
    };
    return this.getState();
  }

  public getState():SynapticStateMemoryState{return{...this.state};}
  public reset():void{this.state=this.empty();}
  private empty():SynapticStateMemoryState{return{efficacyTrace:0,biochemicalTrace:0,structuralStability:0,consolidationFraction:0,decayFraction:0,memoryPersistence:0};}
  private clamp(value:number):number{return Math.max(0,Math.min(1,value));}
}
