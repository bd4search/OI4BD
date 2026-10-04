import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { MemoryReconsolidationState } from './MemoryReconsolidationForgettingEngine';
import type { IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
import type { ActiveLearningSelectionState } from './ActiveLearningSelectionEngine';
export interface CuriosityMemoryCouplingState { timeMs:number; curiosityEncoding:number; noveltyTagging:number; memoryPrioritization:number; reconsolidationTrigger:number; schemaExpansion:number; learningRetention:number; curiosityMemoryCoherence:number; adaptiveKnowledgeGain:number; }
export interface CuriosityMemoryCouplingInput { dtMs:number; curiosity:IntrinsicCuriosityState; active:ActiveLearningSelectionState; memory:UnifiedMemoryState; reconsolidation:MemoryReconsolidationState; sleepConsolidation:number; feedback:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=240)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class CuriosityMemoryCouplingEngine {
 private state:CuriosityMemoryCouplingState={timeMs:0,curiosityEncoding:0,noveltyTagging:0,memoryPrioritization:0,reconsolidationTrigger:0,schemaExpansion:0,learningRetention:0,curiosityMemoryCoherence:0,adaptiveKnowledgeGain:0};
 public step(i:CuriosityMemoryCouplingInput):CuriosityMemoryCouplingState {
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  const dt=Math.max(.1,i.dtMs),sleep=c(i.sleepConsolidation),fb=c(i.feedback);
  const t={timeMs:this.state.timeMs+dt,curiosityEncoding:c(.40*i.curiosity.curiosityDrive+.25*i.active.attentionAllocation+.20*i.memory.encodingGain+.15*i.active.learningOpportunity),noveltyTagging:c(.55*i.curiosity.novelty+.25*i.curiosity.informationValue+.20*i.active.samplePriority),memoryPrioritization:c(.40*i.active.samplePriority+.25*i.curiosity.explorationPressure+.20*i.memory.retrievalGain+.15*i.curiosity.intrinsicReward),reconsolidationTrigger:c(.45*i.curiosity.predictionError+.25*i.active.informationValue+.20*i.reconsolidation.retrievalDestabilization+.10*fb),schemaExpansion:c(.35*i.active.learningOpportunity+.30*i.curiosity.informationValue+.20*i.reconsolidation.memoryUpdating+.15*i.memory.semantic),learningRetention:c(.35*i.memory.unifiedMemoryStability+.25*i.reconsolidation.retainedMemoryStrength+.20*sleep+.20*i.curiosity.curiosityStability),curiosityMemoryCoherence:c(.30*i.curiosity.curiosityStability+.25*i.active.activeLearningStability+.25*i.memory.crossMemoryCoherence+.20*i.reconsolidation.interferenceResistance),adaptiveKnowledgeGain:c(.30*i.curiosity.explorationPressure+.25*i.active.learningOpportunity+.20*i.memory.encodingGain+.15*i.reconsolidation.memoryUpdating+.10*fb)};
  for(const k of Object.keys(t) as (keyof CuriosityMemoryCouplingState)[])this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt);
  return {...this.state};
 }
 public reset():void{this.state={timeMs:0,curiosityEncoding:0,noveltyTagging:0,memoryPrioritization:0,reconsolidationTrigger:0,schemaExpansion:0,learningRetention:0,curiosityMemoryCoherence:0,adaptiveKnowledgeGain:0};}
}
