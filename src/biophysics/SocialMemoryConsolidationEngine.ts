import type { SocialPerceptionState } from './SocialPerceptionEngine';
import type { SocialPredictionImitationState } from './SocialPredictionImitationEngine';
import type { SocialTrustRelationshipState } from './SocialTrustRelationshipEngine';
import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { MemoryReconsolidationState } from './MemoryReconsolidationForgettingEngine';

export interface SocialMemoryConsolidationState {
  timeMs:number; socialEncoding:number; personModelStrength:number; episodicSocialMemory:number;
  semanticSocialKnowledge:number; relationshipMemory:number; normLearning:number;
  reconsolidationDrive:number; socialMemoryStability:number;
}
export interface SocialMemoryConsolidationInput {
  dtMs:number; perception:SocialPerceptionState; imitation:SocialPredictionImitationState;
  relationship:SocialTrustRelationshipState; memory:UnifiedMemoryState;
  reconsolidation:MemoryReconsolidationState; sleepConsolidation:number; socialFeedback:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=240)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class SocialMemoryConsolidationEngine {
  private state:SocialMemoryConsolidationState={timeMs:0,socialEncoding:0,personModelStrength:0,episodicSocialMemory:0,semanticSocialKnowledge:0,relationshipMemory:0,normLearning:0,reconsolidationDrive:0,socialMemoryStability:0};
  public step(i:SocialMemoryConsolidationInput):SocialMemoryConsolidationState {
    if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    const dt=Math.max(.1,i.dtMs),sleep=c(i.sleepConsolidation),feedback=c(i.socialFeedback);
    const t={timeMs:this.state.timeMs+dt,
      socialEncoding:c(.30*i.perception.agentSalience+.25*i.perception.socialAttention+.25*i.imitation.socialLearningSignal+.20*i.relationship.relationshipSalience),
      personModelStrength:c(.35*i.perception.intentionInference+.25*i.perception.behavioralPrediction+.15*i.perception.agentSalience+.15*i.imitation.modelUpdating+.10*i.relationship.reliabilityEstimate),
      episodicSocialMemory:c(.35*i.perception.emotionInference+.25*i.imitation.observationalLearning+.20*i.relationship.relationshipSalience+.20*feedback),
      semanticSocialKnowledge:c(.35*i.perception.intentionInference+.25*i.imitation.modelUpdating+.20*i.relationship.reliabilityEstimate+.20*i.memory.semantic),
      relationshipMemory:c(.35*i.relationship.relationshipSalience+.25*i.relationship.trustFormation+.20*i.relationship.attachmentSignal+.20*i.memory.emotional),
      normLearning:c(.35*i.imitation.observationalLearning+.25*i.imitation.socialLearningSignal+.20*i.relationship.reciprocityExpectation+.20*feedback),
      reconsolidationDrive:c(.35*i.imitation.imitationError+.25*i.relationship.trustRevision+.20*i.reconsolidation.reconsolidationDrive+.20*feedback),
      socialMemoryStability:c(.30*i.relationship.relationshipStability+.25*i.perception.socialPerceptionStability+.20*i.memory.unifiedMemoryStability+.15*sleep+.10*(1-i.perception.socialPredictionError))};
    for(const k of Object.keys(t) as (keyof SocialMemoryConsolidationState)[])this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt);
    return {...this.state};
  }
  public reset():void{this.state={timeMs:0,socialEncoding:0,personModelStrength:0,episodicSocialMemory:0,semanticSocialKnowledge:0,relationshipMemory:0,normLearning:0,reconsolidationDrive:0,socialMemoryStability:0};}
}
