import type { SocialPerceptionState } from './SocialPerceptionEngine';
import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { ActiveLearningState } from './ActiveLearningEngine';

export interface SocialPredictionImitationState {
  timeMs:number; imitationDrive:number; actionPrediction:number; outcomePrediction:number;
  socialLearningSignal:number; imitationError:number; observationalLearning:number;
  modelUpdating:number; socialLearningStability:number;
}
export interface SocialPredictionImitationInput {
  dtMs:number; perception:SocialPerceptionState; memory:UnifiedMemoryState;
  activeLearning:ActiveLearningState; observedAction:number; observedOutcome:number;
  feedback:number; reward:number; inhibition:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=260)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class SocialPredictionImitationEngine {
  private state:SocialPredictionImitationState={timeMs:0,imitationDrive:0,actionPrediction:0,outcomePrediction:0,socialLearningSignal:0,imitationError:0,observationalLearning:0,modelUpdating:0,socialLearningStability:0};
  public step(i:SocialPredictionImitationInput):SocialPredictionImitationState {
    if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    const dt=Math.max(.1,i.dtMs),a=c(i.observedAction),o=c(i.observedOutcome),f=c(i.feedback),r=c(i.reward),inh=c(i.inhibition);
    const t={timeMs:this.state.timeMs+dt,
      imitationDrive:c(.35*i.perception.socialAttention+.25*i.perception.affiliationSignal+.20*(1-inh)+.20*i.perception.agentSalience),
      actionPrediction:c(.40*i.perception.behavioralPrediction+.30*a+.20*i.memory.retrievalGain+.10*f),
      outcomePrediction:c(.40*i.perception.intentionInference+.25*o+.20*i.perception.behavioralPrediction+.15*r),
      socialLearningSignal:c(.30*i.perception.socialPredictionError+.25*f+.25*r+.20*i.perception.socialAttention),
      imitationError:c(.50*Math.abs(a-i.perception.behavioralPrediction)+.25*(1-f)+.25*i.perception.socialPredictionError),
      observationalLearning:c(.35*i.perception.intentionInference+.25*i.perception.emotionInference+.20*r+.20*i.activeLearning.learningEfficiency),
      modelUpdating:c(.35*i.perception.socialPredictionError+.25*i.activeLearning.explorationSelection+.20*f+.20*r),
      socialLearningStability:c(.35*i.perception.socialPerceptionStability+.25*i.memory.unifiedMemoryStability+.20*i.activeLearning.activeLearningStability+.20*f)};
    for(const k of Object.keys(t) as (keyof SocialPredictionImitationState)[])this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt);
    return {...this.state};
  }
  public reset():void{this.state={timeMs:0,imitationDrive:0,actionPrediction:0,outcomePrediction:0,socialLearningSignal:0,imitationError:0,observationalLearning:0,modelUpdating:0,socialLearningStability:0};}
}
