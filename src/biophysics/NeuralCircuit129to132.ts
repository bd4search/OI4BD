import { NeuralCircuit127to128, type OrganicBrain127to128Input, type OrganicBrain127to128State } from './NeuralCircuit127to128';
import { IntrinsicCuriosityEngine, type IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
import { ActiveLearningSelectionEngine, type ActiveLearningSelectionState } from './ActiveLearningSelectionEngine';
import { CuriosityMemoryCouplingEngine, type CuriosityMemoryCouplingState } from './CuriosityMemoryCouplingEngine';

export interface OrganicBrain129to132Input extends OrganicBrain127to128Input {
  uncertainty?:number;
  curiosityNovelty?:number;
  learningProgress?:number;
  explorationFeedback?:number;
  sourceConfidence?:number;
  activeAttention?:number;
}
export interface OrganicBrain129to132State extends OrganicBrain127to128State {
  intrinsicCuriosity:IntrinsicCuriosityState;
  activeLearningSelection:ActiveLearningSelectionState;
  curiosityMemoryCoupling:CuriosityMemoryCouplingState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

export class NeuralCircuit129to132 extends NeuralCircuit127to128 {
  private curiosityEngine=new IntrinsicCuriosityEngine();
  private activeLearningEngine=new ActiveLearningSelectionEngine();
  private curiosityMemoryEngine=new CuriosityMemoryCouplingEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain129to132Input={}):OrganicBrain129to132State {
    const base=super.step(dt,externalInjections,input);
    const curiosity=this.curiosityEngine.step({
      dtMs:dt,
      memory:base.unifiedMemory,
      language:base.languageLearning,
      context:base.continuousConversationContext,
      predictionError:c(input.predictionError??base.predictiveProcessing.globalPredictionError),
      novelty:c(input.curiosityNovelty??base.episodicMemoryDynamics.noveltySignal),
      uncertainty:c(input.uncertainty??base.predictiveProcessing.globalPredictionError),
      attention:c(input.activeAttention??base.globalCognitive.cognitiveIntegration),
      learningProgress:c(input.learningProgress??base.languageLearning.languageKnowledgeRetention),
      homeostaticReserve:c(base.wholeSystemHomeostasis.homeostaticReserve)
    });
    const active=this.activeLearningEngine.step({
      dtMs:dt,
      curiosity,
      memory:base.unifiedMemory,
      adaptation:base.conversationKnowledgeAdaptation,
      feedback:c(input.explorationFeedback??base.conversationLearning.socialLearning),
      confidence:c(input.sourceConfidence??base.conversationKnowledgeAdaptation.sourceReliability)
    });
    const coupling=this.curiosityMemoryEngine.step({
      dtMs:dt,
      curiosity,
      active,
      memory:base.unifiedMemory,
      reconsolidation:base.memoryReconsolidation,
      sleepConsolidation:c(base.memoryReplay.consolidationGain),
      feedback:c(input.explorationFeedback??base.conversationLearning.socialLearning)
    });
    return {...base,intrinsicCuriosity:curiosity,activeLearningSelection:active,curiosityMemoryCoupling:coupling};
  }
  public reset():void {
    super.reset();
    this.curiosityEngine.reset();
    this.activeLearningEngine.reset();
    this.curiosityMemoryEngine.reset();
  }
}
