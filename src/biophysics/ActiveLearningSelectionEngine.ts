import {validateElapsedMs} from './elapsedTime';
import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
import type { ConversationKnowledgeAdaptationState } from './ConversationKnowledgeAdaptationEngine';
export interface ActiveLearningSelectionState { timeMs:number; informationValue:number; uncertaintyReduction:number; learningOpportunity:number; attentionAllocation:number; explorationSelection:number; exploitationSelection:number; samplePriority:number; activeLearningStability:number; }
export interface ActiveLearningSelectionInput { dtMs:number; curiosity:IntrinsicCuriosityState; memory:UnifiedMemoryState; adaptation:ConversationKnowledgeAdaptationState; feedback:number; confidence:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)); const s=(x:number,t:number,dt:number,tau=210)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ActiveLearningSelectionEngine {
 private state:ActiveLearningSelectionState={timeMs:0,informationValue:0,uncertaintyReduction:0,learningOpportunity:0,attentionAllocation:0,explorationSelection:0,exploitationSelection:0,samplePriority:0,activeLearningStability:0};
 public step(i:ActiveLearningSelectionInput):ActiveLearningSelectionState {
  const dt=validateElapsedMs(i.dtMs,this.state.timeMs); if(dt===0)return {...this.state}; const fb=c(i.feedback),conf=c(i.confidence);
  const t={timeMs:this.state.timeMs+dt,informationValue:c(.40*i.curiosity.informationValue+.25*i.curiosity.intrinsicReward+.20*i.adaptation.sourceReliability+.15*(1-conf)),uncertaintyReduction:c(.45*i.curiosity.uncertainty+.25*i.curiosity.intrinsicReward+.20*fb+.10*i.adaptation.feedbackLearning),learningOpportunity:c(.40*i.curiosity.explorationPressure+.30*i.curiosity.curiosityDrive+.20*(1-conf)+.10*i.memory.encodingGain),attentionAllocation:c(.45*i.curiosity.attentionPriority+.25*i.curiosity.informationValue+.20*(1-conf)+.10*i.adaptation.correctionSensitivity),explorationSelection:c(.60*i.curiosity.explorationPressure+.20*(1-conf)+.20*i.curiosity.novelty),exploitationSelection:c(.55*conf+.25*i.memory.retrievalGain+.20*i.adaptation.sourceReliability),samplePriority:c(.45*i.curiosity.informationValue+.25*i.curiosity.uncertainty+.20*i.curiosity.explorationPressure+.10*(1-conf)),activeLearningStability:c(.35*i.curiosity.curiosityStability+.30*i.memory.unifiedMemoryStability+.20*i.adaptation.adaptationStability+.15*fb)};
  for(const k of Object.keys(t) as (keyof ActiveLearningSelectionState)[])this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt); return {...this.state};
 }
 public reset():void{this.state={timeMs:0,informationValue:0,uncertaintyReduction:0,learningOpportunity:0,attentionAllocation:0,explorationSelection:0,exploitationSelection:0,samplePriority:0,activeLearningStability:0};}
}
