import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { OrganicLanguageLearningState } from './OrganicLanguageLearningEngine';
import type { ConversationLearningState } from './ConversationLearningEngine';
import type { MemoryReconsolidationState } from './MemoryReconsolidationForgettingEngine';

export interface ConversationKnowledgeAdaptationState {
  timeMs:number; correctionSensitivity:number; beliefRevision:number; conceptUpdate:number;
  conversationalSchema:number; feedbackLearning:number; sourceReliability:number;
  transferToLongTerm:number; adaptationStability:number;
}
export interface ConversationKnowledgeAdaptationInput {
  dtMs:number; memory:UnifiedMemoryState; language:OrganicLanguageLearningState;
  conversation:ConversationLearningState; reconsolidation:MemoryReconsolidationState;
  correctionSignal:number; userFeedback:number; sourceConfidence:number;
  novelty:number; contextStability:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=260)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ConversationKnowledgeAdaptationEngine {
  private state:ConversationKnowledgeAdaptationState={timeMs:0,correctionSensitivity:0,beliefRevision:0,conceptUpdate:0,conversationalSchema:0,feedbackLearning:0,sourceReliability:0,transferToLongTerm:0,adaptationStability:0};
  public step(i:ConversationKnowledgeAdaptationInput):ConversationKnowledgeAdaptationState{
    if(!Number.isFinite(i.dtMs)||i.dtMs<0) throw new Error('dtMs must be finite and non-negative');
    const dt=Math.max(.1,i.dtMs),correction=c(i.correctionSignal),feedback=c(i.userFeedback),confidence=c(i.sourceConfidence),novelty=c(i.novelty);
    const target={
      timeMs:this.state.timeMs+dt,
      correctionSensitivity:c(.45*correction+.30*i.reconsolidation.memoryUpdating+.25*novelty),
      beliefRevision:c(.40*correction+.25*feedback+.20*i.reconsolidation.reconsolidationDrive+.15*i.memory.retrievalGain),
      conceptUpdate:c(.35*correction+.25*confidence+.20*i.language.wordConceptBinding+.10*i.language.semanticGrounding+.10*i.memory.encodingGain),
      conversationalSchema:c(.35*i.conversation.contextTracking+.30*i.conversation.dialoguePrediction+.20*i.language.compositionalLearning+.15*i.contextStability),
      feedbackLearning:c(.45*feedback+.25*correction+.20*i.language.languagePlasticity+.10*novelty),
      sourceReliability:c(.55*confidence+.20*(1-correction)+.15*i.memory.semantic+.10*i.conversation.semanticIntegration),
      transferToLongTerm:c(.30*confidence+.25*i.memory.semantic+.20*i.memory.unifiedMemoryStability+.15*i.reconsolidation.retainedMemoryStrength+.10*feedback),
      adaptationStability:c(.35*i.memory.unifiedMemoryStability+.25*i.reconsolidation.interferenceResistance+.20*i.language.languageKnowledgeRetention+.20*i.contextStability)
    };
    for(const k of Object.keys(target) as (keyof ConversationKnowledgeAdaptationState)[]) this.state[k]=k==='timeMs'?target[k]:s(this.state[k],target[k],dt);
    return {...this.state};
  }
  public reset():void{this.state={timeMs:0,correctionSensitivity:0,beliefRevision:0,conceptUpdate:0,conversationalSchema:0,feedbackLearning:0,sourceReliability:0,transferToLongTerm:0,adaptationStability:0};}
}
