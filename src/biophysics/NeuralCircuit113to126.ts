import { NeuralCircuit109to112, type OrganicBrain109to112Input, type OrganicBrain109to112State } from './NeuralCircuit109to112';
import { UnifiedMemoryArchitectureEngine, type UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import { MemoryReconsolidationForgettingEngine, type MemoryReconsolidationState } from './MemoryReconsolidationForgettingEngine';
import { EpisodicMemoryDynamicsEngine, type EpisodicMemoryState } from './EpisodicMemoryDynamicsEngine';
import { WorkingMemoryDynamicsEngine, type WorkingMemoryDynamicsState } from './WorkingMemoryDynamicsEngine';
import { ProceduralSkillLearningEngine, type ProceduralSkillState } from './ProceduralSkillLearningEngine';
import { LanguageSemanticProcessingEngine, type LanguageSemanticState } from './LanguageSemanticProcessingEngine';
import { OrganicLanguageLearningEngine, type OrganicLanguageLearningState } from './OrganicLanguageLearningEngine';
import { ConversationLearningEngine, type ConversationLearningState } from './ConversationLearningEngine';

export interface OrganicBrain113to126Input extends OrganicBrain109to112Input{
 languageExposure?:number;languageFeedback?:number;conversationSalience?:number;conversationFeedback?:number;
 socialCue?:number;turnCoherence?:number;predictionError?:number;interference?:number;
}
export interface OrganicBrain113to126State extends OrganicBrain109to112State{
 episodicMemoryDynamics:EpisodicMemoryState;workingMemoryDynamics:WorkingMemoryDynamicsState;proceduralSkill:ProceduralSkillState;
 languageSemantic:LanguageSemanticState;unifiedMemory:UnifiedMemoryState;memoryReconsolidation:MemoryReconsolidationState;
 languageLearning:OrganicLanguageLearningState;conversationLearning:ConversationLearningState;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class NeuralCircuit113to126 extends NeuralCircuit109to112{
 private episodicEngine=new EpisodicMemoryDynamicsEngine();
 private workingEngine=new WorkingMemoryDynamicsEngine();
 private proceduralEngine=new ProceduralSkillLearningEngine();
 private languageEngine=new LanguageSemanticProcessingEngine();
 private unifiedMemoryEngine=new UnifiedMemoryArchitectureEngine();
 private reconsolidationEngine=new MemoryReconsolidationForgettingEngine();
 private languageLearningEngine=new OrganicLanguageLearningEngine();
 private conversationEngine=new ConversationLearningEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain113to126Input={}):OrganicBrain113to126State{
  const base=super.step(dt,externalInjections,input);
  const sensory=c(base.unifiedOrganicBrainRuntime.corticalDrive);
  const attention=c(base.unifiedOrganicBrainRuntime.liveIntegrationGain);
  const hip=c(base.episodicMemory.episodicStrength);
  const prediction=c(input.predictionError??base.predictiveProcessing.globalPredictionError);
  const episodic=this.episodicEngine.step({dtMs:dt,sensoryContext:sensory,hippocampalDrive:hip,corticalContext:c(base.globalCognitive.cognitiveIntegration),attention,goalRelevance:c(base.goalDecision.goalUtility),predictionError:prediction,memoryTrace:c(base.distributedEngram.meanSynapticTrace)});
  const working=this.workingEngine.step({dtMs:dt,incomingInformation:sensory,goalRelevance:c(base.goalDecision.goalUtility),attention,distractorLoad:c(1-base.thalamocortical.sensoryGate),prefrontalMaintenance:c(base.globalCognitive.cognitiveIntegration),globalBroadcast:c(base.unifiedOrganicBrainRuntime.crossScaleCoherence),recurrentAmplification:c(base.distributedConnectome.networkIntegration),novelty:episodic.noveltySignal,capacityPressure:c(sensory)});
  const procedural=this.proceduralEngine.step({dtMs:dt,repetition:sensory,rewardPredictionError:prediction,dopamineUm:c(base.unifiedOrganicBrainRuntime.affectiveDrive),cerebellarPredictionError:c(base.cerebellarMotor.predictionError),motorExecutionConfidence:c(base.cerebellarMotor.motorCorrection),basalGangliaSelection:c(base.goalDecision.actionBias),corticalDrive:sensory,hippocampalContext:hip,attention});
  const language=this.languageEngine.step({dtMs:dt,auditoryDrive:sensory,visualOrthographicDrive:sensory,lexicalCue:c(base.predictiveProcessing.learningDrive),memoryContext:c(base.distributedEngram.distributedRecallPriming),workspaceBroadcast:working.broadcastReadiness,attention,recurrentCortex:c(base.distributedConnectome.networkIntegration),goalStrength:c(base.goalDecision.goalUtility)});
  const unified=this.unifiedMemoryEngine.step({dtMs:dt,engram:base.distributedEngram,episodic,working,procedural,language,emotionalSalience:c(base.amygdala.salienceArousal),attention});
  const recon=this.reconsolidationEngine.step({dtMs:dt,memory:unified,engram:base.distributedEngram,retrievalCue:c(input.retrievalCue??base.distributedEngram.distributedRecallPriming),predictionError:prediction,sleepConsolidation:c(base.engramConsolidation.consolidationGain),interference:c(working.overloadRisk),salience:c(base.amygdala.salienceArousal)});
  const languageLearning=this.languageLearningEngine.step({dtMs:dt,language,memory:unified,exposure:c(input.languageExposure??sensory),feedback:c(input.languageFeedback??prediction),novelty:episodic.noveltySignal,attention,reward:c(base.unifiedOrganicBrainRuntime.affectiveDrive)});
  const conversation=this.conversationEngine.step({dtMs:dt,inputSalience:c(input.conversationSalience??sensory),language:languageLearning,memory:unified,novelty:episodic.noveltySignal,feedback:c(input.conversationFeedback??prediction),socialCue:c(input.socialCue??base.amygdala.salienceArousal),turnCoherence:c(input.turnCoherence??working.broadcastReadiness)});
  return {...base,episodicMemoryDynamics:episodic,workingMemoryDynamics:working,proceduralSkill:procedural,languageSemantic:language,unifiedMemory:unified,memoryReconsolidation:recon,languageLearning,conversationLearning:conversation};
 }
 public reset():void{super.reset();this.episodicEngine.reset();this.workingEngine.reset();this.proceduralEngine.reset();this.languageEngine.reset();this.unifiedMemoryEngine.reset();this.reconsolidationEngine.reset();this.languageLearningEngine.reset();this.conversationEngine.reset();}
}
