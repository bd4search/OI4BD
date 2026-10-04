import { NeuralCircuit79to81, type Circuit79to81State, type Network79to81Input } from './NeuralCircuit79to81';
import { WholeSystemHomeostasisEngine, type WholeSystemHomeostasisInput, type WholeSystemHomeostasisState } from './WholeSystemHomeostasisEngine';
import { WholeBrainClosedLoopIntegrationEngine, type WholeBrainClosedLoopIntegrationInput, type WholeBrainClosedLoopIntegrationState } from './WholeBrainClosedLoopIntegrationEngine';
import { BiologicalIntegrationValidationEngine, type BiologicalIntegrationValidationInput, type BiologicalIntegrationValidationState } from './BiologicalIntegrationValidationEngine';

export interface WholeSystem82to84Input extends Network79to81Input{
  wholeSystemHomeostasis?:Partial<Omit<WholeSystemHomeostasisInput,'dtMs'>>;
  wholeBrainClosedLoop?:Partial<Omit<WholeBrainClosedLoopIntegrationInput,'dtMs'>>;
  biologicalValidation?:Partial<Omit<BiologicalIntegrationValidationInput,'dtMs'>>;
}
export interface Circuit82to84State extends Circuit79to81State{
  wholeSystemHomeostasis:WholeSystemHomeostasisState;
  wholeBrainClosedLoop:WholeBrainClosedLoopIntegrationState;
  biologicalIntegrationValidation:BiologicalIntegrationValidationState;
}
export class NeuralCircuit82to84 extends NeuralCircuit79to81{
 private wholeSystemHomeostasis=new WholeSystemHomeostasisEngine();
 private wholeBrainClosedLoop=new WholeBrainClosedLoopIntegrationEngine();
 private biologicalIntegrationValidation=new BiologicalIntegrationValidationEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:WholeSystem82to84Input={}):Circuit82to84State{
  const base=super.step(dt,externalInjections,input);
  const home=base.brainBodyHomeostasis;
  const energy=base.cellularEnergy;
  const metabolic=base.metabolicStress;
  const whole=this.wholeSystemHomeostasis.step({
   dtMs:dt,
   cellularEnergy:energy.supplyDemandBalance,
   metabolicReserve:metabolic.metabolicReserve,
   metabolicStress:metabolic.metabolicStress,
   homeostaticStability:home.homeostaticStability,
   allostaticLoad:home.allostaticLoad,
   brainBodyFeedback:home.brainBodyFeedback,
   endocrineBalance:home.endocrineBalance,
   autonomicBalance:home.autonomicBalance,
   networkIntegration:base.largeScaleNetworkCoupling.networkIntegration,
   networkSegregation:base.largeScaleNetworkCoupling.networkSegregation,
   globalStateGain:base.globalBrainStateTransition.globalStateGain,
   predictiveError:base.predictiveProcessing.globalPredictionError,
   recoveryState:home.recoveryState,
   ...input.wholeSystemHomeostasis
  });
  const closed=this.wholeBrainClosedLoop.step({
   dtMs:dt,
   homeostaticError:whole.wholeSystemError,
   brainBodyFeedback:home.brainBodyFeedback,
   metabolicStress:metabolic.metabolicStress,
   networkIntegration:base.largeScaleNetworkCoupling.networkIntegration,
   globalCommunication:base.largeScaleNetworkCoupling.globalCommunication,
   globalStateGain:base.globalBrainStateTransition.globalStateGain,
   predictionError:base.predictiveProcessing.globalPredictionError,
   learningDrive:base.predictiveProcessing.learningDrive,
   memoryStability:base.forgettingReconsolidation.memoryStability,
   workingMemoryStability:base.workingMemoryDynamics.workingMemoryStability,
   metacognitiveSignal:base.metacognitiveMonitoring.metacognitiveSignal,
   reinforcementGain:base.reinforcementLearning.reinforcementGain,
   arousal:base.brainStateControl.arousal,
   attention:base.brainStateControl.attention,
   recoveryCapacity:whole.recoveryCapacity,
   ...input.wholeBrainClosedLoop
  });
  const validation=this.biologicalIntegrationValidation.step({
   dtMs:dt,
   wholeSystemStability:whole.integratedStability,
   wholeSystemError:whole.wholeSystemError,
   closedLoopError:closed.closedLoopError,
   integrationIntegrity:closed.integrationIntegrity,
   feedbackCoherence:closed.feedbackCoherence,
   networkIntegration:base.largeScaleNetworkCoupling.networkIntegration,
   globalStateGain:base.globalBrainStateTransition.globalStateGain,
   homeostaticReserve:whole.homeostaticReserve,
   recoveryCapacity:whole.recoveryCapacity,
   learningDrive:base.predictiveProcessing.learningDrive,
   memoryStability:base.forgettingReconsolidation.memoryStability,
   workingMemoryStability:base.workingMemoryDynamics.workingMemoryStability,
   metacognitiveSignal:base.metacognitiveMonitoring.metacognitiveSignal,
   phaseCoverage:1,
   resetIntegrity:1,
   ...input.biologicalValidation
  });
  return {...base,wholeSystemHomeostasis:whole,wholeBrainClosedLoop:closed,biologicalIntegrationValidation:validation};
 }
 public reset():void{super.reset();this.wholeSystemHomeostasis.reset();this.wholeBrainClosedLoop.reset();this.biologicalIntegrationValidation.reset();}
 public getWholeSystemHomeostasis():WholeSystemHomeostasisEngine{return this.wholeSystemHomeostasis;}
 public getWholeBrainClosedLoop():WholeBrainClosedLoopIntegrationEngine{return this.wholeBrainClosedLoop;}
 public getBiologicalIntegrationValidation():BiologicalIntegrationValidationEngine{return this.biologicalIntegrationValidation;}
}
