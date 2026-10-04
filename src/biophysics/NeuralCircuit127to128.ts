import { NeuralCircuit113to126, type OrganicBrain113to126Input, type OrganicBrain113to126State } from './NeuralCircuit113to126';
import { ContinuousConversationContextEngine, type ContinuousConversationContextState } from './ContinuousConversationContextEngine';
import { ConversationKnowledgeAdaptationEngine, type ConversationKnowledgeAdaptationState } from './ConversationKnowledgeAdaptationEngine';

export interface OrganicBrain127to128Input extends OrganicBrain113to126Input {
  turnBoundary?:number; topicShift?:number; correctionSignal?:number; userFeedback?:number;
  referenceCue?:number; conversationNovelty?:number; sourceConfidence?:number;
}
export interface OrganicBrain127to128State extends OrganicBrain113to126State {
  continuousConversationContext:ContinuousConversationContextState;
  conversationKnowledgeAdaptation:ConversationKnowledgeAdaptationState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export class NeuralCircuit127to128 extends NeuralCircuit113to126 {
  private contextEngine=new ContinuousConversationContextEngine();
  private adaptationEngine=new ConversationKnowledgeAdaptationEngine();
  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain127to128Input={}):OrganicBrain127to128State{
    const base=super.step(dt,externalInjections,input);
    const context=this.contextEngine.step({
      dtMs:dt,memory:base.unifiedMemory,language:base.languageLearning,conversation:base.conversationLearning,
      predictionError:c(input.predictionError??base.predictiveProcessing.globalPredictionError),
      turnBoundary:c(input.turnBoundary??0.5),topicShift:c(input.topicShift??0),
      referenceCue:c(input.referenceCue??base.conversationLearning.contextTracking),
      novelty:c(input.conversationNovelty??base.episodicMemoryDynamics.noveltySignal)
    });
    const adaptation=this.adaptationEngine.step({
      dtMs:dt,memory:base.unifiedMemory,language:base.languageLearning,conversation:base.conversationLearning,
      reconsolidation:base.memoryReconsolidation,
      correctionSignal:c(input.correctionSignal??base.predictiveProcessing.globalPredictionError),
      userFeedback:c(input.userFeedback??base.conversationLearning.socialLearning),
      sourceConfidence:c(input.sourceConfidence??base.conversationLearning.semanticIntegration),
      novelty:c(input.conversationNovelty??base.episodicMemoryDynamics.noveltySignal),
      contextStability:context.contextStability
    });
    return {...base,continuousConversationContext:context,conversationKnowledgeAdaptation:adaptation};
  }
  public reset():void{super.reset();this.contextEngine.reset();this.adaptationEngine.reset();}
}
