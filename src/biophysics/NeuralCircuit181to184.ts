import { NeuralCircuit173to176, type OrganicBrain173to176Input, type OrganicBrain173to176State } from './NeuralCircuit173to176';
import { MetacognitiveMonitoringEngine, type MetacognitiveMonitoringState } from './MetacognitiveMonitoringEngine';
import { UncertaintyConfidenceEngine, type UncertaintyConfidenceState } from './UncertaintyConfidenceEngine';
import { SelfEvaluationLearningEngine, type SelfEvaluationLearningState } from './SelfEvaluationLearningEngine';
import { MetacognitiveIntegrationEngine, type MetacognitiveIntegrationState } from './MetacognitiveIntegrationEngine';

export interface OrganicBrain181to184Input extends OrganicBrain173to176Input { metacognitiveAttention?:number; metacognitiveFeedback?:number; }
export interface OrganicBrain181to184State extends OrganicBrain173to176State { metacognitiveMonitoring:MetacognitiveMonitoringState; uncertaintyConfidence:UncertaintyConfidenceState; selfEvaluationLearning:SelfEvaluationLearningState; metacognitiveIntegration:MetacognitiveIntegrationState; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export class NeuralCircuit181to184 extends NeuralCircuit173to176{
 private monitoringEngine=new MetacognitiveMonitoringEngine();
 private uncertaintyEngine=new UncertaintyConfidenceEngine();
 private selfEvaluationEngine=new SelfEvaluationLearningEngine();
 private metacognitiveIntegrationEngine=new MetacognitiveIntegrationEngine();
 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain181to184Input={}):OrganicBrain181to184State{
  const base=super.step(dt,externalInjections,input);
  const prediction=c(base.predictiveProcessing.globalPredictionError);
  const memoryStability=c(base.unifiedMemory.unifiedMemoryStability);
  const actionConfidence=c(base.actionPolicy.actionConfidence);
  const policyStability=c(base.actionPolicy.policyStability);
  const attention=c(input.metacognitiveAttention??base.unifiedOrganicBrainRuntime.liveIntegrationGain);
  const conflict=c(base.actionPolicy.inhibitionDrive);
  const learningDrive=c(base.predictiveProcessing.learningDrive);
  const monitor=this.monitoringEngine.step({dtMs:dt,decisionConfidence:actionConfidence,predictionError:prediction,workingMemoryStability:c(base.workingMemoryDynamics.workingMemoryStability),globalCognitiveIntegration:c(base.globalCognitive.cognitiveIntegration),memoryAccess:c(base.unifiedMemory.retrievalGain),goalUtility:c(base.goalDecision.goalUtility),threatCost:c(base.actionPolicy.inhibitionDrive),attention,learningDrive});
  const uncertainty=this.uncertaintyEngine.step({dtMs:dt,predictionError:prediction,confidenceEstimate:monitor.confidenceEstimate,worldPredictionError:c(base.multisensoryWorldFusion.worldPredictionError),memoryAccess:c(base.unifiedMemory.retrievalGain),actionOutcome:c(base.sensorimotorLearning.actionOutcomeLearning),novelty:c(base.episodicMemoryDynamics.noveltySignal)});
  const selfEvaluation=this.selfEvaluationEngine.step({dtMs:dt,errorAwareness:monitor.errorMonitoring,confidenceUpdating:uncertainty.confidenceUpdating,actionOutcome:c(base.sensorimotorLearning.actionOutcomeLearning),policyAdaptation:c(base.sensorimotorLearning.policyAdaptation),strategyMonitoring:monitor.controlAdjustment,uncertainty:uncertainty.epistemicUncertainty,reward:c(input.rewardSignal??base.actionPolicy.actionValue)});
  const integration=this.metacognitiveIntegrationEngine.step({dtMs:dt,monitor,uncertainty,evaluation:selfEvaluation,executiveSignal:c(actionConfidence*(1-conflict)),attention});
  return {...base,metacognitiveMonitoring:monitor,uncertaintyConfidence:uncertainty,selfEvaluationLearning:selfEvaluation,metacognitiveIntegration:integration};
 }
 public reset(){super.reset();this.monitoringEngine.reset();this.uncertaintyEngine.reset();this.selfEvaluationEngine.reset();this.metacognitiveIntegrationEngine.reset();}
}