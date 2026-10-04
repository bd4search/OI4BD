import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { OrganicLanguageLearningState } from './OrganicLanguageLearningEngine';
import type { ConversationLearningState } from './ConversationLearningEngine';

export interface ContinuousConversationContextState {
  timeMs:number;
  contextPersistence:number;
  topicContinuity:number;
  referenceResolution:number;
  unresolvedPrediction:number;
  speakerIdentity:number;
  dialogueState:number;
  contextCompression:number;
  contextStability:number;
}
export interface ContinuousConversationContextInput {
  dtMs:number; memory:UnifiedMemoryState; language:OrganicLanguageLearningState;
  conversation:ConversationLearningState; predictionError:number; turnBoundary:number;
  topicShift:number; referenceCue:number; novelty:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=220)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ContinuousConversationContextEngine {
  private state:ContinuousConversationContextState={timeMs:0,contextPersistence:0,topicContinuity:0,referenceResolution:0,unresolvedPrediction:0,speakerIdentity:0,dialogueState:0,contextCompression:0,contextStability:0};
  public step(i:ContinuousConversationContextInput):ContinuousConversationContextState{
    if(!Number.isFinite(i.dtMs)||i.dtMs<0) throw new Error('dtMs must be finite and non-negative');
    const dt=Math.max(.1,i.dtMs),pe=c(i.predictionError),boundary=c(i.turnBoundary),shift=c(i.topicShift);
    const target={
      timeMs:this.state.timeMs+dt,
      contextPersistence:c(.45*(1-boundary)+.25*i.memory.working+.15*i.conversation.contextTracking+.10*i.conversation.conversationMemoryStability+.05*i.language.languageKnowledgeRetention),
      topicContinuity:c(.45*(1-shift)+.25*i.memory.semantic+.20*i.language.semanticGrounding+.10*i.conversation.semanticIntegration),
      referenceResolution:c(.30*i.referenceCue+.25*i.conversation.contextTracking+.20*i.language.wordConceptBinding+.15*i.memory.retrievalGain+.10*(1-pe)),
      unresolvedPrediction:c(.55*pe+.25*i.conversation.dialoguePrediction+.20*i.novelty),
      speakerIdentity:c(.40*i.conversation.speakerModel+.25*i.conversation.socialLearning+.20*i.memory.emotional+.15*i.referenceCue),
      dialogueState:c(.35*i.conversation.turnEncoding+.30*i.conversation.dialoguePrediction+.20*i.conversation.semanticIntegration+.15*(1-shift)),
      contextCompression:c(.35*i.memory.crossMemoryCoherence+.30*i.conversation.contextTracking+.20*i.language.compositionalLearning+.15*(1-pe)),
      contextStability:c(.35*i.memory.unifiedMemoryStability+.25*i.conversation.conversationMemoryStability+.20*(1-pe)+.20*(1-shift))
    };
    for(const k of Object.keys(target) as (keyof ContinuousConversationContextState)[]) this.state[k]=k==='timeMs'?target[k]:s(this.state[k],target[k],dt);
    return {...this.state};
  }
  public reset():void{this.state={timeMs:0,contextPersistence:0,topicContinuity:0,referenceResolution:0,unresolvedPrediction:0,speakerIdentity:0,dialogueState:0,contextCompression:0,contextStability:0};}
}
