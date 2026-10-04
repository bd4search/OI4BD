import { LargeScaleNetworkCouplingEngine } from '../LargeScaleNetworkCouplingEngine';
import { CrossFrequencyCoordinationEngine } from '../CrossFrequencyCoordinationEngine';
import { GlobalBrainStateTransitionEngine } from '../GlobalBrainStateTransitionEngine';
import { NeuralCircuit79to81 } from '../NeuralCircuit79to81';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const network=new LargeScaleNetworkCouplingEngine();
const n0=network.getState();
const n1=network.step({dtMs:20,defaultMode:.6,salience:.7,executive:.8,workspace:.8,globalIntegration:.8,thalamicRelay:.7,motorSelection:.6,memoryAccess:.7,internalExternalBalance:.5,arousal:.7});
assert(n1.networkIntegration>n0.networkIntegration,'Phase 79: network integration missing');
assert(n1.globalCommunication>0,'Phase 79: global communication missing');
assert(n1.frontoparietalCoupling>0,'Phase 79: frontoparietal coupling missing');
network.reset();
assert(network.getState().networkIntegration===0,'Phase 79: reset failed');

const cross=new CrossFrequencyCoordinationEngine();
const c0=cross.getState();
const c1=cross.step({dtMs:20,thetaPower:.8,gammaPower:.8,deltaPower:.2,thetaPhaseRad:0,recurrentAmplification:.8,workingMemoryStability:.8,memoryReplay:.7,attention:.8,arousal:.7,sleepFraction:.2});
assert(c1.thetaGammaPac>c0.thetaGammaPac,'Phase 80: theta-gamma PAC missing');
assert(c1.crossFrequencyCoherence>0,'Phase 80: cross-frequency coherence missing');
assert(c1.oscillatoryIntegration>0,'Phase 80: oscillatory integration missing');
cross.reset();
assert(cross.getState().thetaGammaPac===0,'Phase 80: reset failed');

const global=new GlobalBrainStateTransitionEngine();
const g0=global.getState();
const g1=global.step({dtMs:20,arousal:.8,attention:.8,exploration:.4,sleepFraction:.1,networkIntegration:.8,networkSegregation:.8,crossFrequencyCoherence:.8,homeostaticStability:.8,metabolicStress:.1,globalCommunication:.8,predictionError:.2});
assert(g1.integrationDrive>g0.integrationDrive,'Phase 81: integration drive missing');
assert(g1.globalStateGain>0,'Phase 81: global state gain missing');
assert(g1.stateConfidence>0,'Phase 81: state confidence missing');
global.reset();
assert(global.getState().globalStateGain===0,'Phase 81: reset failed');

const circuit=new NeuralCircuit79to81();
const state=circuit.step(20,new Map(),{
  largeScaleNetwork:{defaultMode:.6,salience:.7,executive:.8,workspace:.8,globalIntegration:.8},
  crossFrequency:{thetaPower:.8,gammaPower:.8,recurrentAmplification:.8,workingMemoryStability:.8,memoryReplay:.7,attention:.8,arousal:.7},
  globalBrainState:{arousal:.8,attention:.8,networkIntegration:.8,networkSegregation:.8,crossFrequencyCoherence:.8,homeostaticStability:.8,globalCommunication:.8,predictionError:.2}
});
assert(state.largeScaleNetworkCoupling.networkIntegration>0,'Integrated Phase 79 state missing');
assert(state.crossFrequencyCoordination.crossFrequencyCoherence>0,'Integrated Phase 80 state missing');
assert(state.globalBrainStateTransition.globalStateGain>0,'Integrated Phase 81 state missing');

circuit.reset();
const reset=circuit.step(1);
assert(reset.largeScaleNetworkCoupling.networkIntegration<.01,'Integrated Phase 79 reset failed');
assert(reset.crossFrequencyCoordination.crossFrequencyCoherence<.01,'Integrated Phase 80 reset failed');
assert(reset.globalBrainStateTransition.globalStateGain<.01,'Integrated Phase 81 reset failed');

console.log('Phase 79-81 verification passed.');
