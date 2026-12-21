export interface EpisodicMemoryState {
  encodingDrive:number; patternSeparation:number; contextBinding:number; sequenceBinding:number;
  retrievalCompetition:number; reinstatement:number; episodicStrength:number; noveltySignal:number;
}
export interface EpisodicMemoryInput {
  dtMs:number; sensoryContext:number; hippocampalDrive:number; corticalContext:number;
  attention:number; goalRelevance:number; predictionError:number; memoryTrace:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=100)=>x+(t-x)*(1-Math.exp(-dt/tau));
import {checkpointTree,checkpointRange} from './checkpointValidation';
export class EpisodicMemoryDynamicsEngine {
  private state:EpisodicMemoryState={encodingDrive:0,patternSeparation:0,contextBinding:0,sequenceBinding:0,retrievalCompetition:0,reinstatement:0,episodicStrength:0,noveltySignal:0};
  public step(i:EpisodicMemoryInput):EpisodicMemoryState{
    const dt=Math.max(.1,i.dtMs), sensory=c(i.sensoryContext), hip=c(i.hippocampalDrive), ctx=c(i.corticalContext);
    this.state.noveltySignal=s(this.state.noveltySignal,c(.55*i.predictionError+.25*(1-i.memoryTrace)+.20*sensory),dt);
    this.state.encodingDrive=s(this.state.encodingDrive,c(.35*sensory+.25*hip+.20*i.attention+.20*i.goalRelevance),dt);
    this.state.patternSeparation=s(this.state.patternSeparation,c(.70*hip+.30*this.state.noveltySignal),dt);
    this.state.contextBinding=s(this.state.contextBinding,c(.45*hip+.35*ctx+.20*i.attention),dt);
    this.state.sequenceBinding=s(this.state.sequenceBinding,c(.45*hip+.30*ctx+.25*i.goalRelevance),dt);
    this.state.retrievalCompetition=s(this.state.retrievalCompetition,c(.45*i.predictionError+.30*(1-i.attention)+.25*(1-i.memoryTrace)),dt);
    this.state.reinstatement=s(this.state.reinstatement,c(.55*hip+.25*ctx+.20*i.memoryTrace),dt);
    this.state.episodicStrength=s(this.state.episodicStrength,c(.30*this.state.encodingDrive+.25*this.state.contextBinding+.20*this.state.sequenceBinding+.25*this.state.reinstatement),dt);
    return this.getState();
  }
  public getState():EpisodicMemoryState{return {...this.state};}
  public exportCheckpoint(){return {schema:'oi.episodic-memory-dynamics.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<EpisodicMemoryDynamicsEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={encodingDrive:0,patternSeparation:0,contextBinding:0,sequenceBinding:0,retrievalCompetition:0,reinstatement:0,episodicStrength:0,noveltySignal:0};}
}
