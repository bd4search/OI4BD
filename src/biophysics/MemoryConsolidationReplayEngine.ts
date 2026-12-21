export interface MemoryConsolidationState {
  replayDrive:number; rippleCoupling:number; spindleCoupling:number; slowOscillationCoupling:number;
  hippocampalCorticalTransfer:number; corticalConsolidation:number; synapticDownscaling:number;
  salientTraceProtection:number; consolidationGain:number;
}
export interface MemoryConsolidationInput {
  dtMs:number; sleepState:'Wake'|'NREM'|'REM'; slowWaveActivity:number; spindleDrive:number;
  hippocampalDrive:number; corticalContext:number; episodicStrength:number; memoryTrace:number;
  plasticityGate:number; neuromodulatorySupport:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=100)=>x+(t-x)*(1-Math.exp(-dt/tau));
import {checkpointTree,checkpointRange} from './checkpointValidation';
export class MemoryConsolidationReplayEngine {
  private state:MemoryConsolidationState={replayDrive:0,rippleCoupling:0,spindleCoupling:0,slowOscillationCoupling:0,hippocampalCorticalTransfer:0,corticalConsolidation:0,synapticDownscaling:0,salientTraceProtection:0,consolidationGain:0};
  public step(i:MemoryConsolidationInput):MemoryConsolidationState{
    const dt=Math.max(.1,i.dtMs), nrem=i.sleepState==='NREM'?1:0, rem=i.sleepState==='REM'?1:0, sleep=nrem+rem;
    this.state.replayDrive=s(this.state.replayDrive,c(.50*i.hippocampalDrive+.30*nrem+.20*i.episodicStrength),dt);
    this.state.rippleCoupling=s(this.state.rippleCoupling,c(.70*this.state.replayDrive+.30*nrem),dt);
    this.state.spindleCoupling=s(this.state.spindleCoupling,c(.70*i.spindleDrive+.30*nrem),dt);
    this.state.slowOscillationCoupling=s(this.state.slowOscillationCoupling,c(.75*i.slowWaveActivity+.25*nrem),dt);
    this.state.hippocampalCorticalTransfer=s(this.state.hippocampalCorticalTransfer,c(.30*this.state.rippleCoupling+.25*this.state.spindleCoupling+.25*this.state.slowOscillationCoupling+.20*i.corticalContext),dt);
    this.state.corticalConsolidation=s(this.state.corticalConsolidation,c(.45*this.state.hippocampalCorticalTransfer+.20*i.episodicStrength+.20*i.plasticityGate+.15*rem),dt);
    this.state.synapticDownscaling=s(this.state.synapticDownscaling,c(.65*nrem+.20*rem+.15*(1-i.plasticityGate)),dt);
    this.state.salientTraceProtection=s(this.state.salientTraceProtection,c(.55*i.memoryTrace+.25*i.episodicStrength+.20*i.neuromodulatorySupport),dt);
    this.state.consolidationGain=s(this.state.consolidationGain,c(.55*this.state.corticalConsolidation+.25*this.state.salientTraceProtection+.20*sleep),dt);
    return this.getState();
  }
  public getState():MemoryConsolidationState{return {...this.state};}
  public exportCheckpoint(){return {schema:'oi.memory-consolidation-replay.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<MemoryConsolidationReplayEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={replayDrive:0,rippleCoupling:0,spindleCoupling:0,slowOscillationCoupling:0,hippocampalCorticalTransfer:0,corticalConsolidation:0,synapticDownscaling:0,salientTraceProtection:0,consolidationGain:0};}
}
