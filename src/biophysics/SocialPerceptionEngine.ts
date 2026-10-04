import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { ContinuousConversationContextState } from './ContinuousConversationContextEngine';
import type { IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';

export interface SocialPerceptionState {
  timeMs:number; agentSalience:number; socialAttention:number; intentionInference:number;
  emotionInference:number; behavioralPrediction:number; socialPredictionError:number;
  affiliationSignal:number; socialPerceptionStability:number;
}
export interface SocialPerceptionInput {
  dtMs:number; memory:UnifiedMemoryState; context:ContinuousConversationContextState;
  curiosity:IntrinsicCuriosityState; observedBehavior:number; observedEmotion:number;
  observedOutcome:number; identityCue:number; socialNovelty:number; attention:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=240)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class SocialPerceptionEngine {
  private state:SocialPerceptionState={timeMs:0,agentSalience:0,socialAttention:0,intentionInference:0,emotionInference:0,behavioralPrediction:0,socialPredictionError:0,affiliationSignal:0,socialPerceptionStability:0};
  public step(i:SocialPerceptionInput):SocialPerceptionState {
    if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    const dt=Math.max(.1,i.dtMs),b=c(i.observedBehavior),e=c(i.observedEmotion),o=c(i.observedOutcome),id=c(i.identityCue),n=c(i.socialNovelty),a=c(i.attention);
    const t={timeMs:this.state.timeMs+dt,
      agentSalience:c(.35*n+.25*e+.20*id+.20*i.curiosity.curiosityDrive),
      socialAttention:c(.35*a+.25*n+.20*i.context.speakerIdentity+.20*i.curiosity.attentionPriority),
      intentionInference:c(.35*b+.25*o+.20*i.context.dialogueState+.20*i.context.referenceResolution),
      emotionInference:c(.50*e+.20*i.memory.emotional+.15*o+.15*i.context.speakerIdentity),
      behavioralPrediction:c(.35*i.context.dialogueState+.25*b+.20*i.memory.retrievalGain+.20*i.curiosity.informationValue),
      socialPredictionError:c(.45*Math.abs(b-i.context.dialogueState)+.25*n+.20*(1-i.context.contextStability)+.10*o),
      affiliationSignal:c(.35*o+.25*e+.20*id+.20*i.memory.emotional),
      socialPerceptionStability:c(.35*i.context.contextStability+.25*i.memory.unifiedMemoryStability+.20*(1-n)+.20*i.curiosity.curiosityStability)};
    for(const k of Object.keys(t) as (keyof SocialPerceptionState)[])this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt);
    return {...this.state};
  }
  public reset():void{this.state={timeMs:0,agentSalience:0,socialAttention:0,intentionInference:0,emotionInference:0,behavioralPrediction:0,socialPredictionError:0,affiliationSignal:0,socialPerceptionStability:0};}
}
