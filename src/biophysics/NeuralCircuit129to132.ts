import { NeuralCircuit127to128, type OrganicBrain127to128Input, type OrganicBrain127to128State } from './NeuralCircuit127to128';
import { IntrinsicCuriosityEngine, type IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
import { InformationGainEngine, type InformationGainState } from './InformationGainEngine';
import { ActiveLearningEngine, type ActiveLearningState } from './ActiveLearningEngine';
import { IntrinsicLearningIntegrationEngine, type IntrinsicLearningIntegrationState } from './IntrinsicLearningIntegrationEngine';

export interface OrganicBrain129to132Input extends OrganicBrain127to128Input {
  curiosityNovelty?:number; uncertainty?:number; learningProgress?:number;
  priorKnowledge?:number; feedbackQuality?:number; sourceConfidence?:number;
  cognitiveLoad?:number; activeGoalRelevance?:number;
}
export interface OrganicBrain129to132State extends OrganicBrain127to128State {
  intrinsicCuriosity:IntrinsicCuriosityState;
  informationGain:InformationGainState;
  activeLearning:ActiveLearningState;
  intrinsicLearningIntegration:IntrinsicLearningIntegrationState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

export class NeuralCircuit129to132 extends NeuralCircuit127to128 {
 private curiosityEngine=new IntrinsicCuriosityEngine();
 private informationEngine=new InformationGainEngine();
 private activeEngine=new ActiveLearningEngine();
 private integrationEngine=new IntrinsicLearningIntegrationEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain129to132Input={}):OrganicBrain129to132State{
  const base=super.step(dt,externalInjections,input);
  const novelty=c(input.curiosityNovelty??base.episodicMemoryDynamics.noveltySignal);
  const predictionError=c(input.predictionError??base.predictiveProcessing.globalPredictionError);
  const uncertainty=c(input.uncertainty??(0.55*predictionError+0.45*base.continuousConversationContext.unresolvedPrediction));
  const attention=c(base.unifiedOrganicBrainRuntime.liveIntegrationGain);
  const progress=c(input.learningProgress??base.languageLearning.languageKnowledgeRetention);
  const curiosity=this.curiosityEngine.step({
   dtMs:dt,memory:base.unifiedMemory,language:base.languageLearning,context:base.continuousConversationContext,
   predictionError,novelty,uncertainty,attention,learningProgress:progress,
   homeostaticReserve:c(base.wholeSystemHomeostasis.homeostaticReserve)
  });
  const information=this.informationEngine.step({
   dtMs:dt,memory:base.unifiedMemory,language:base.languageLearning,curiosity,
   predictionError,priorKnowledge:c(input.priorKnowledge??base.unifiedMemory.semantic),
   novelty,feedbackQuality:c(input.feedbackQuality??base.conversationLearning.socialLearning),
   sourceConfidence:c(input.sourceConfidence??base.conversationLearning.semanticIntegration)
  });
  const active=this.activeEngine.step({
   dtMs:dt,memory:base.unifiedMemory,working:base.workingMemoryDynamics,information,curiosity,
   uncertainty,goalRelevance:c(input.activeGoalRelevance??base.goalDecision.goalUtility),
   actionBias:c(base.goalDecision.actionBias),attention,
   cognitiveLoad:c(base.workingMemoryDynamics.overloadRisk),novelty
  });
  const integration=this.integrationEngine.step({
   dtMs:dt,memory:base.unifiedMemory,reconsolidation:base.memoryReconsolidation,
   curiosity,information,active,languagePlasticity:c(base.languageLearning.languagePlasticity),
   predictionError,sleepConsolidation:c(base.engramConsolidation.consolidationGain),
   homeostaticReserve:c(base.wholeSystemHomeostasis.homeostaticReserve)
  });
  return {...base,intrinsicCuriosity:curiosity,informationGain:information,activeLearning:active,intrinsicLearningIntegration:integration};
 }
 public reset():void{super.reset();this.curiosityEngine.reset();this.informationEngine.reset();this.activeEngine.reset();this.integrationEngine.reset();}
}
