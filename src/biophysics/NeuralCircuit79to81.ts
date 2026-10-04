import { NeuralCircuit76to78, type Circuit76to78State, type Cognition76to78Input } from './NeuralCircuit76to78';
import { LargeScaleNetworkCouplingEngine, type LargeScaleNetworkCouplingInput, type LargeScaleNetworkCouplingState } from './LargeScaleNetworkCouplingEngine';
import { CrossFrequencyCoordinationEngine, type CrossFrequencyCoordinationInput, type CrossFrequencyCoordinationState } from './CrossFrequencyCoordinationEngine';
import { GlobalBrainStateTransitionEngine, type GlobalBrainStateTransitionInput, type GlobalBrainStateTransitionState } from './GlobalBrainStateTransitionEngine';

export interface Network79to81Input extends Cognition76to78Input{
  largeScaleNetwork?:Partial<Omit<LargeScaleNetworkCouplingInput,'dtMs'>>;
  crossFrequency?:Partial<Omit<CrossFrequencyCoordinationInput,'dtMs'>>;
  globalBrainState?:Partial<Omit<GlobalBrainStateTransitionInput,'dtMs'>>;
}
export interface Circuit79to81State extends Circuit76to78State{
  largeScaleNetworkCoupling:LargeScaleNetworkCouplingState;
  crossFrequencyCoordination:CrossFrequencyCoordinationState;
  globalBrainStateTransition:GlobalBrainStateTransitionState;
}
export class NeuralCircuit79to81 extends NeuralCircuit76to78{
 private largeScaleNetworkCoupling=new LargeScaleNetworkCouplingEngine();
 private crossFrequencyCoordination=new CrossFrequencyCoordinationEngine();
 private globalBrainStateTransition=new GlobalBrainStateTransitionEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:Network79to81Input={}):Circuit79to81State{
  const base=super.step(dt,externalInjections,input);
  const osc=base.oscillator;
  const networks=this.largeScaleNetworkCoupling.step({
   dtMs:dt,
   defaultMode:base.defaultMode.internalSimulation,
   salience:base.interoceptiveSalience.salienceDrive,
   executive:base.prefrontalExecutive.cognitiveControl,
   workspace:base.cognitiveWorkspace.broadcastAvailability,
   globalIntegration:base.globalCognitive.cognitiveIntegration,
   thalamicRelay:base.thalamocortical.tonicTransmission,
   motorSelection:base.goalDecision.decisionConfidence,
   memoryAccess:base.globalCognitive.memoryAccess,
   internalExternalBalance:base.globalCognitive.internalExternalBalance,
   arousal:base.brainStateControl.arousal,
   ...input.largeScaleNetwork
  });
  const cross=this.crossFrequencyCoordination.step({
   dtMs:dt,
   thetaPower:osc.thetaPower,
   gammaPower:osc.gammaPower,
   deltaPower:base.sleepCircadian.slowWaveActivity,
   thetaPhaseRad:osc.thetaPhaseRad,
   recurrentAmplification:base.cognitiveWorkspace.recurrentAmplification,
   workingMemoryStability:base.workingMemoryDynamics.workingMemoryStability,
   memoryReplay:base.memoryConsolidation.replayDrive,
   attention:base.brainStateControl.attention,
   arousal:base.brainStateControl.arousal,
   sleepFraction:base.sleepCircadian.slowWaveActivity,
   ...input.crossFrequency
  });
  const global=this.globalBrainStateTransition.step({
   dtMs:dt,
   arousal:base.brainStateControl.arousal,
   attention:base.brainStateControl.attention,
   exploration:base.brainStateControl.exploration,
   sleepFraction:base.sleepCircadian.slowWaveActivity,
   networkIntegration:networks.networkIntegration,
   networkSegregation:networks.networkSegregation,
   crossFrequencyCoherence:cross.crossFrequencyCoherence,
   homeostaticStability:base.brainBodyHomeostasis.homeostaticStability,
   metabolicStress:base.metabolicStress.metabolicStress,
   globalCommunication:networks.globalCommunication,
   predictionError:base.predictiveProcessing.globalPredictionError,
   ...input.globalBrainState
  });
  return {...base,largeScaleNetworkCoupling:networks,crossFrequencyCoordination:cross,globalBrainStateTransition:global};
 }
 public reset():void{super.reset();this.largeScaleNetworkCoupling.reset();this.crossFrequencyCoordination.reset();this.globalBrainStateTransition.reset();}
 public getLargeScaleNetworkCoupling():LargeScaleNetworkCouplingEngine{return this.largeScaleNetworkCoupling;}
 public getCrossFrequencyCoordination():CrossFrequencyCoordinationEngine{return this.crossFrequencyCoordination;}
 public getGlobalBrainStateTransition():GlobalBrainStateTransitionEngine{return this.globalBrainStateTransition;}
}
