import { NeuralCircuit129to132, type OrganicBrain129to132Input, type OrganicBrain129to132State } from './NeuralCircuit129to132';
import { SocialPerceptionEngine, type SocialPerceptionState } from './SocialPerceptionEngine';
import { SocialPredictionImitationEngine, type SocialPredictionImitationState } from './SocialPredictionImitationEngine';
import { SocialTrustRelationshipEngine, type SocialTrustRelationshipState } from './SocialTrustRelationshipEngine';
import { SocialMemoryConsolidationEngine, type SocialMemoryConsolidationState } from './SocialMemoryConsolidationEngine';

export interface OrganicBrain133to136Input extends OrganicBrain129to132Input {
  observedBehavior?:number; observedEmotion?:number; observedOutcome?:number; identityCue?:number;
  socialNovelty?:number; observedAction?:number; socialFeedback?:number; socialReward?:number;
  inhibition?:number; observedReliability?:number; reciprocity?:number; betrayalError?:number;
}
export interface OrganicBrain133to136State extends OrganicBrain129to132State {
  socialPerception:SocialPerceptionState;
  socialPredictionImitation:SocialPredictionImitationState;
  socialTrustRelationship:SocialTrustRelationshipState;
  socialMemoryConsolidation:SocialMemoryConsolidationState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

export class NeuralCircuit133to136 extends NeuralCircuit129to132 {
  private socialPerceptionEngine=new SocialPerceptionEngine();
  private socialPredictionEngine=new SocialPredictionImitationEngine();
  private socialTrustEngine=new SocialTrustRelationshipEngine();
  private socialMemoryEngine=new SocialMemoryConsolidationEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain133to136Input={}):OrganicBrain133to136State {
    const base=super.step(dt,externalInjections,input);
    const observedBehavior=c(input.observedBehavior??base.conversationLearning.dialoguePrediction);
    const observedEmotion=c(input.observedEmotion??base.amygdala.salience);
    const observedOutcome=c(input.observedOutcome??base.conversationLearning.socialLearning);
    const identityCue=c(input.identityCue??base.continuousConversationContext.speakerIdentity);
    const socialNovelty=c(input.socialNovelty??base.episodicMemoryDynamics.noveltySignal);
    const attention=c(base.unifiedOrganicBrainRuntime.liveIntegrationGain);

    const perception=this.socialPerceptionEngine.step({
      dtMs:dt,memory:base.unifiedMemory,context:base.continuousConversationContext,
      curiosity:base.intrinsicCuriosity,observedBehavior,observedEmotion,observedOutcome,
      identityCue,socialNovelty,attention
    });
    const imitation=this.socialPredictionEngine.step({
      dtMs:dt,perception,memory:base.unifiedMemory,activeLearning:base.activeLearning,
      observedAction:c(input.observedAction??observedBehavior),
      observedOutcome,feedback:c(input.socialFeedback??base.conversationLearning.socialLearning),
      reward:c(input.socialReward??base.conversationLearning.socialLearning),
      inhibition:c(input.inhibition??base.goalDecision.actionBias)
    });
    const relationship=this.socialTrustEngine.step({
      dtMs:dt,perception,imitation,memory:base.unifiedMemory,
      reconsolidation:base.memoryReconsolidation,
      observedReliability:c(input.observedReliability??base.conversationKnowledgeAdaptation.sourceReliability),
      reciprocity:c(input.reciprocity??base.conversationLearning.socialLearning),
      socialReward:c(input.socialReward??base.conversationLearning.socialLearning),
      betrayalError:c(input.betrayalError??imitation.imitationError)
    });
    const socialMemory=this.socialMemoryEngine.step({
      dtMs:dt,perception,imitation,relationship,memory:base.unifiedMemory,
      reconsolidation:base.memoryReconsolidation,
      sleepConsolidation:c(base.engramConsolidation.consolidationGain),
      socialFeedback:c(input.socialFeedback??base.conversationLearning.socialLearning)
    });
    return {...base,socialPerception:perception,socialPredictionImitation:imitation,socialTrustRelationship:relationship,socialMemoryConsolidation:socialMemory};
  }

  public reset():void {
    super.reset();
    this.socialPerceptionEngine.reset();
    this.socialPredictionEngine.reset();
    this.socialTrustEngine.reset();
    this.socialMemoryEngine.reset();
  }
}
