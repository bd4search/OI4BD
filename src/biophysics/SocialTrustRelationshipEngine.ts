import type { SocialPerceptionState } from './SocialPerceptionEngine';
import type { SocialPredictionImitationState } from './SocialPredictionImitationEngine';
import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { MemoryReconsolidationState } from './MemoryReconsolidationForgettingEngine';

export interface SocialTrustRelationshipState {
  timeMs:number; trustFormation:number; trustRevision:number; reciprocityExpectation:number;
  relationshipSalience:number; attachmentSignal:number; reliabilityEstimate:number;
  socialValue:number; relationshipStability:number;
}
export interface SocialTrustRelationshipInput {
  dtMs:number; perception:SocialPerceptionState; imitation:SocialPredictionImitationState;
  memory:UnifiedMemoryState; reconsolidation:MemoryReconsolidationState;
  observedReliability:number; reciprocity:number; socialReward:number; betrayalError:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=320)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class SocialTrustRelationshipEngine {
  private state:SocialTrustRelationshipState={timeMs:0,trustFormation:0,trustRevision:0,reciprocityExpectation:0,relationshipSalience:0,attachmentSignal:0,reliabilityEstimate:0,socialValue:0,relationshipStability:0};
  public step(i:SocialTrustRelationshipInput):SocialTrustRelationshipState {
    if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    const dt=Math.max(.1,i.dtMs),rel=c(i.observedReliability),rec=c(i.reciprocity),rew=c(i.socialReward),betr=c(i.betrayalError);
    const t={timeMs:this.state.timeMs+dt,
      trustFormation:c(.40*rel+.25*rec+.20*rew+.15*i.perception.affiliationSignal),
      trustRevision:c(.45*betr+.25*i.imitation.imitationError+.20*i.perception.socialPredictionError+.10*i.reconsolidation.reconsolidationDrive),
      reciprocityExpectation:c(.45*rec+.25*rel+.15*i.imitation.outcomePrediction+.15*i.perception.intentionInference),
      relationshipSalience:c(.35*i.perception.agentSalience+.25*i.perception.socialAttention+.20*rew+.20*i.memory.emotional),
      attachmentSignal:c(.35*rew+.25*rec+.20*i.perception.affiliationSignal+.20*i.memory.emotional),
      reliabilityEstimate:c(.55*rel+.20*(1-betr)+.15*i.imitation.outcomePrediction+.10*i.memory.semantic),
      socialValue:c(.35*rew+.25*rec+.20*rel+.20*i.imitation.socialLearningSignal),
      relationshipStability:c(.30*i.perception.socialPerceptionStability+.25*i.imitation.socialLearningStability+.25*i.memory.unifiedMemoryStability+.20*(1-betr))};
    for(const k of Object.keys(t) as (keyof SocialTrustRelationshipState)[])this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt);
    return {...this.state};
  }
  public reset():void{this.state={timeMs:0,trustFormation:0,trustRevision:0,reciprocityExpectation:0,relationshipSalience:0,attachmentSignal:0,reliabilityEstimate:0,socialValue:0,relationshipStability:0};}
}
