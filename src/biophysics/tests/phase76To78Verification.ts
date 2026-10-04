import { WorkingMemoryDynamicsEngine } from '../WorkingMemoryDynamicsEngine';
import { CognitiveFlexibilityEngine } from '../CognitiveFlexibilityEngine';
import { MetacognitiveMonitoringEngine } from '../MetacognitiveMonitoringEngine';
import { NeuralCircuit76to78 } from '../NeuralCircuit76to78';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const wm=new WorkingMemoryDynamicsEngine();
const w0=wm.getState();
const w1=wm.step({dtMs:20,incomingInformation:.8,goalRelevance:.8,attention:.9,distractorLoad:.2,prefrontalMaintenance:.8,globalBroadcast:.8,recurrentAmplification:.7,novelty:.7,capacityPressure:.4});
assert(w1.encodingGate>w0.encodingGate,'Phase 76: encoding gate must respond');
assert(w1.maintenanceActivity>0,'Phase 76: maintenance missing');
assert(w1.workingMemoryStability>0,'Phase 76: stability missing');
wm.reset();
assert(wm.getState().maintenanceActivity===0,'Phase 76: reset failed');

const flex=new CognitiveFlexibilityEngine();
const f0=flex.getState();
const f1=flex.step({dtMs:20,setShifting:.8,goalStrength:.5,workingMemoryStability:.8,distractorLoad:.2,predictionError:.6,exploration:.7,attention:.8,actionCompetition:.2,learningGate:.8});
assert(f1.switchReadiness>f0.switchReadiness,'Phase 77: switch readiness missing');
assert(f1.ruleUpdating>0,'Phase 77: rule updating missing');
assert(f1.adaptiveControl>0,'Phase 77: adaptive control missing');
flex.reset();
assert(flex.getState().switchReadiness===0,'Phase 77: reset failed');

const meta=new MetacognitiveMonitoringEngine();
const m0=meta.getState();
const m1=meta.step({dtMs:20,decisionConfidence:.7,predictionError:.5,workingMemoryStability:.8,globalCognitiveIntegration:.8,memoryAccess:.7,goalUtility:.7,threatCost:.2,attention:.8,learningDrive:.6});
assert(m1.errorMonitoring>m0.errorMonitoring,'Phase 78: error monitoring missing');
assert(m1.confidenceCalibration>0,'Phase 78: confidence calibration missing');
assert(m1.metacognitiveSignal>0,'Phase 78: metacognitive signal missing');
meta.reset();
assert(meta.getState().metacognitiveSignal===0,'Phase 78: reset failed');

const circuit=new NeuralCircuit76to78();
const state=circuit.step(20,new Map(),{
  workingMemory:{incomingInformation:.8,goalRelevance:.8,attention:.9,distractorLoad:.2,prefrontalMaintenance:.8,globalBroadcast:.8},
  cognitiveFlexibility:{setShifting:.8,goalStrength:.6,workingMemoryStability:.8,predictionError:.5,exploration:.7,attention:.8,learningGate:.8},
  metacognitiveMonitoring:{decisionConfidence:.7,predictionError:.5,workingMemoryStability:.8,globalCognitiveIntegration:.8,memoryAccess:.7,goalUtility:.7,threatCost:.2,attention:.8,learningDrive:.6}
});
assert(state.workingMemoryDynamics.workingMemoryStability>0,'Integrated Phase 76 state missing');
assert(state.cognitiveFlexibility.adaptiveControl>0,'Integrated Phase 77 state missing');
assert(state.metacognitiveMonitoring.metacognitiveSignal>0,'Integrated Phase 78 state missing');

circuit.reset();
const reset=circuit.step(1);
assert(reset.workingMemoryDynamics.maintenanceActivity<.01,'Integrated Phase 76 reset failed');
assert(reset.cognitiveFlexibility.switchReadiness<.01,'Integrated Phase 77 reset failed');
assert(reset.metacognitiveMonitoring.metacognitiveSignal<.01,'Integrated Phase 78 reset failed');

console.log('Phase 76-78 verification passed.');
