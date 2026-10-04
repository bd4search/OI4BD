import { NeuralCircuit73to75, type Circuit73to75State, type Learning73to75Input } from './NeuralCircuit73to75';
import { WorkingMemoryDynamicsEngine, type WorkingMemoryDynamicsInput, type WorkingMemoryDynamicsState } from './WorkingMemoryDynamicsEngine';
import { CognitiveFlexibilityEngine, type CognitiveFlexibilityInput, type CognitiveFlexibilityState } from './CognitiveFlexibilityEngine';
import { MetacognitiveMonitoringEngine, type MetacognitiveMonitoringInput, type MetacognitiveMonitoringState } from './MetacognitiveMonitoringEngine';

export interface Cognition76to78Input extends Learning73to75Input{
  workingMemory?:Partial<Omit<WorkingMemoryDynamicsInput,'dtMs'>>;
  cognitiveFlexibility?:Partial<Omit<CognitiveFlexibilityInput,'dtMs'>>;
  metacognitiveMonitoring?:Partial<Omit<MetacognitiveMonitoringInput,'dtMs'>>;
}
export interface Circuit76to78State extends Circuit73to75State{
  workingMemoryDynamics:WorkingMemoryDynamicsState;
  cognitiveFlexibility:CognitiveFlexibilityState;
  metacognitiveMonitoring:MetacognitiveMonitoringState;
}
export class NeuralCircuit76to78 extends NeuralCircuit73to75{
 private workingMemoryDynamics=new WorkingMemoryDynamicsEngine();
 private cognitiveFlexibility=new CognitiveFlexibilityEngine();
 private metacognitiveMonitoring=new MetacognitiveMonitoringEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:Cognition76to78Input={}):Circuit76to78State{
  const base=super.step(dt,externalInjections,input);
  const pfc=base.prefrontalExecutive;
  const workspace=base.cognitiveWorkspace;
  const global=base.globalCognitive;
  const prediction=base.predictiveProcessing;
  const brain=base.brainStateControl;
  const wm=this.workingMemoryDynamics.step({
   dtMs:dt,
   incomingInformation:workspace.attentionSelection,
   goalRelevance:pfc.goalRepresentation,
   attention:brain.attention,
   distractorLoad:pfc.distractorSuppression,
   prefrontalMaintenance:pfc.dlPfcMaintenance,
   globalBroadcast:global.globalBroadcast,
   recurrentAmplification:workspace.recurrentAmplification,
   novelty:base.episodicMemory.noveltySignal,
   capacityPressure:pfc.workingMemoryStability,
   ...input.workingMemory
  });
  const flex=this.cognitiveFlexibility.step({
   dtMs:dt,
   setShifting:pfc.setShifting,
   goalStrength:pfc.goalRepresentation,
   workingMemoryStability:wm.workingMemoryStability,
   distractorLoad:1-pfc.distractorSuppression,
   predictionError:prediction.globalPredictionError,
   exploration:brain.exploration,
   attention:brain.attention,
   actionCompetition:base.goalDecision.conflict,
   learningGate:brain.learningGate,
   ...input.cognitiveFlexibility
  });
  const meta=this.metacognitiveMonitoring.step({
   dtMs:dt,
   decisionConfidence:base.goalDecision.decisionConfidence,
   predictionError:prediction.globalPredictionError,
   workingMemoryStability:wm.workingMemoryStability,
   globalCognitiveIntegration:global.cognitiveIntegration,
   memoryAccess:global.memoryAccess,
   goalUtility:base.goalDecision.goalUtility,
   threatCost:base.goalDecision.threatCost,
   attention:brain.attention,
   learningDrive:prediction.learningDrive,
   ...input.metacognitiveMonitoring
  });
  return {...base,workingMemoryDynamics:wm,cognitiveFlexibility:flex,metacognitiveMonitoring:meta};
 }
 public reset():void{super.reset();this.workingMemoryDynamics.reset();this.cognitiveFlexibility.reset();this.metacognitiveMonitoring.reset();}
 public getWorkingMemoryDynamics():WorkingMemoryDynamicsEngine{return this.workingMemoryDynamics;}
 public getCognitiveFlexibility():CognitiveFlexibilityEngine{return this.cognitiveFlexibility;}
 public getMetacognitiveMonitoring():MetacognitiveMonitoringEngine{return this.metacognitiveMonitoring;}
}
