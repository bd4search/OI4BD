import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { OrganicLanguageLearningState } from './OrganicLanguageLearningEngine';
import type { IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
export interface InformationGainState { timeMs:number; uncertaintyReduction:number; predictionImprovement:number; informationGain:number; knowledgeGap:number; modelUpdateDrive:number; semanticExpansion:number; memoryEncodingPriority:number; gainStability:number; }
export interface InformationGainInput { dtMs:number; memory:UnifiedMemoryState; language:OrganicLanguageLearningState; curiosity:IntrinsicCuriosityState; predictionError:number; priorKnowledge:number; novelty:number; feedbackQuality:number; sourceConfidence:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)); const s=(x:number,t:number,dt:number,tau=280)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class InformationGainEngine {
 private state:InformationGainState={timeMs:0,uncertaintyReduction:0,predictionImprovement:0,informationGain:0,knowledgeGap:0,modelUpdateDrive:0,semanticExpansion:0,memoryEncodingPriority:0,gainStability:0};
 public step(i:InformationGainInput):InformationGainState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0) throw new Error('dtMs must be finite and non-negative');
  const dt=Math.max(.1,i.dtMs),pe=c(i.predictionError),prior=c(i.priorKnowledge),nov=c(i.novelty),feedback=c(i.feedbackQuality),confidence=c(i.sourceConfidence);
  const t={timeMs:this.state.timeMs+dt,uncertaintyReduction:c(.35*feedback+.25*(1-pe)+.20*i.curiosity.informationValue+.20*confidence),predictionImprovement:c(.45*(1-pe)+.25*feedback+.20*i.memory.crossMemoryCoherence+.10*i.language.compositionalLearning),informationGain:c(.35*i.curiosity.informationValue+.25*feedback+.20*nov+.20*(1-prior)),knowledgeGap:c(.45*(1-prior)+.25*pe+.20*nov+.10*(1-confidence)),modelUpdateDrive:c(.35*pe+.25*nov+.20*(1-prior)+.20*feedback),semanticExpansion:c(.35*i.language.semanticGrounding+.25*i.language.wordConceptBinding+.20*feedback+.20*i.curiosity.informationValue),memoryEncodingPriority:c(.35*i.curiosity.attentionPriority+.25*i.curiosity.intrinsicReward+.20*(1-prior)+.20*confidence),gainStability:c(.40*i.memory.unifiedMemoryStability+.25*i.language.languageKnowledgeRetention+.20*feedback+.15*confidence)};
  for(const k of Object.keys(t) as (keyof InformationGainState)[]) this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt); return {...this.state};
 }
 public reset():void{this.state={timeMs:0,uncertaintyReduction:0,predictionImprovement:0,informationGain:0,knowledgeGap:0,modelUpdateDrive:0,semanticExpansion:0,memoryEncodingPriority:0,gainStability:0};}
}
