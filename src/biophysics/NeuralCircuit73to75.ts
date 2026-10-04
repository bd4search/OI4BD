import { NeuralCircuit70to72, type Circuit70to72State, type Endocrine70to72Input } from './NeuralCircuit70to72';
import { ReinforcementLearningRefinementEngine, type ReinforcementLearningRefinementInput, type ReinforcementLearningRefinementState } from './ReinforcementLearningRefinementEngine';
import { ContinualLearningEngine, type ContinualLearningInput, type ContinualLearningState } from './ContinualLearningEngine';
import { ForgettingReconsolidationEngine, type ForgettingReconsolidationInput, type ForgettingReconsolidationState } from './ForgettingReconsolidationEngine';

export interface Learning73to75Input extends Endocrine70to72Input{
  reinforcementLearning?:Partial<Omit<ReinforcementLearningRefinementInput,'dtMs'>>;
  continualLearning?:Partial<Omit<ContinualLearningInput,'dtMs'>>;
  forgettingReconsolidation?:Partial<Omit<ForgettingReconsolidationInput,'dtMs'>>;
}
export interface Circuit73to75State extends Circuit70to72State{
  reinforcementLearning:ReinforcementLearningRefinementState;
  continualLearning:ContinualLearningState;
  forgettingReconsolidation:ForgettingReconsolidationState;
}
export class NeuralCircuit73to75 extends NeuralCircuit70to72{
 private reinforcementLearning=new ReinforcementLearningRefinementEngine();
 private continualLearning=new ContinualLearningEngine();
 private forgettingReconsolidation=new ForgettingReconsolidationEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:Learning73to75Input={}):Circuit73to75State{
  const base=super.step(dt,externalInjections,input);
  const da=base.neuromodulators.dopamineUm;
  const reward=base.goalDecision.rewardValue;
  const prediction=base.predictiveProcessing;
  const episodic=base.episodicMemory;
  const consolidation=base.memoryConsolidation;
  const hormonal=base.hormonalNeuromodulation;
  const rl=this.reinforcementLearning.step({
   dtMs:dt,
   reward,
   predictionError:prediction.globalPredictionError,
   dopamineUm:da,
   actionValue:base.goalDecision.optionValue,
   threatCost:base.goalDecision.threatCost,
   goalUtility:base.goalDecision.goalUtility,
   attention:base.brainStateControl.attention,
   explorationDrive:1-base.goalDecision.decisionConfidence,
   plasticitySupport:hormonal.plasticitySupport,
   ...input.reinforcementLearning
  });
  const continual=this.continualLearning.step({
   dtMs:dt,
   newLearningSignal:prediction.learningDrive,
   existingMemoryStrength:episodic.episodicStrength,
   predictionError:prediction.globalPredictionError,
   attention:base.brainStateControl.attention,
   plasticityGate:hormonal.plasticitySupport,
   consolidationGain:consolidation.consolidationGain,
   replayDrive:consolidation.replayDrive,
   taskSimilarity:base.goalDecision.decisionConfidence,
   interferencePressure:prediction.globalPredictionError,
   ...input.continualLearning
  });
  const recon=this.forgettingReconsolidation.step({
   dtMs:dt,
   memoryTrace:episodic.episodicStrength,
   episodicStrength:episodic.episodicStrength,
   retrievalCompetition:episodic.retrievalCompetition,
   predictionError:prediction.globalPredictionError,
   reinstatement:episodic.reinstatement,
   consolidationGain:consolidation.consolidationGain,
   attention:base.brainStateControl.attention,
   novelty:episodic.noveltySignal,
   plasticityGate:hormonal.plasticitySupport,
   salientProtection:consolidation.salientTraceProtection,
   decayPressure:continual.interferenceRisk,
   ...input.forgettingReconsolidation
  });
  return {...base,reinforcementLearning:rl,continualLearning:continual,forgettingReconsolidation:recon};
 }
 public reset():void{super.reset();this.reinforcementLearning.reset();this.continualLearning.reset();this.forgettingReconsolidation.reset();}
 public getReinforcementLearning():ReinforcementLearningRefinementEngine{return this.reinforcementLearning;}
 public getContinualLearning():ContinualLearningEngine{return this.continualLearning;}
 public getForgettingReconsolidation():ForgettingReconsolidationEngine{return this.forgettingReconsolidation;}
}
