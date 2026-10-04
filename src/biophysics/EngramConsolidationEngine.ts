import type { DistributedEngramState } from './DistributedEngramEngine';
import type { MemoryConsolidationState } from './MemoryConsolidationReplayEngine';

export interface EngramConsolidationState {
  timeMs:number;
  replayCoupling:number;
  synapticStabilization:number;
  structuralConsolidation:number;
  biochemicalConsolidation:number;
  salientTraceProtection:number;
  reconsolidationDrive:number;
  consolidationGain:number;
}
export interface EngramConsolidationInput {
  dtMs:number;
  engram:DistributedEngramState;
  replay:MemoryConsolidationState;
  plasticityGate:number;
  neuromodulatorySupport:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class EngramConsolidationEngine {
  private timeMs=0;
  private state:EngramConsolidationState={timeMs:0,replayCoupling:0,synapticStabilization:0,structuralConsolidation:0,biochemicalConsolidation:0,salientTraceProtection:0,reconsolidationDrive:0,consolidationGain:0};
  public step(i:EngramConsolidationInput):EngramConsolidationState{
    if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=i.dtMs;
    const e=i.engram,r=i.replay;
    this.state={
      timeMs:this.timeMs,
      replayCoupling:c(0.55*r.replayDrive+0.25*r.hippocampalCorticalTransfer+0.20*e.meanSynapticTrace),
      synapticStabilization:c(0.55*e.meanSynapticTrace+0.25*i.plasticityGate+0.20*e.allocationStrength),
      structuralConsolidation:c(0.55*e.structuralStability+0.25*r.corticalConsolidation+0.20*e.engramCoherence),
      biochemicalConsolidation:c(0.55*e.biochemicalPersistence+0.25*r.consolidationGain+0.20*i.neuromodulatorySupport),
      salientTraceProtection:c(0.45*e.distributedRecallPriming+0.30*r.salientTraceProtection+0.25*i.neuromodulatorySupport),
      reconsolidationDrive:c(0.45*e.distributedRecallPriming+0.30*i.plasticityGate+0.25*r.hippocampalCorticalTransfer),
      consolidationGain:0
    };
    this.state.consolidationGain=c(0.25*this.state.replayCoupling+0.25*this.state.synapticStabilization+0.20*this.state.structuralConsolidation+0.20*this.state.biochemicalConsolidation+0.10*this.state.salientTraceProtection);
    return {...this.state};
  }
  public reset():void{this.timeMs=0;this.state={timeMs:0,replayCoupling:0,synapticStabilization:0,structuralConsolidation:0,biochemicalConsolidation:0,salientTraceProtection:0,reconsolidationDrive:0,consolidationGain:0};}
}
