import { WholeSystemHomeostasisEngine } from '../WholeSystemHomeostasisEngine';
import { WholeBrainClosedLoopIntegrationEngine } from '../WholeBrainClosedLoopIntegrationEngine';
import { BiologicalIntegrationValidationEngine } from '../BiologicalIntegrationValidationEngine';
import { NeuralCircuit82to84 } from '../NeuralCircuit82to84';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const home=new WholeSystemHomeostasisEngine();
let hs=home.getState();
for(let k=0;k<30;k++) hs=home.step({dtMs:20,cellularEnergy:.85,metabolicReserve:.85,metabolicStress:.1,homeostaticStability:.9,allostaticLoad:.1,brainBodyFeedback:.2,endocrineBalance:.8,autonomicBalance:.85,networkIntegration:.8,networkSegregation:.8,globalStateGain:.8,predictiveError:.1,recoveryState:.85});
assert(hs.integratedStability>.4,'Phase 82: integrated stability failed to build');
assert(hs.homeostaticReserve>.4,'Phase 82: reserve failed to build');
assert(hs.wholeSystemError<.6,'Phase 82: whole-system error remains excessive');
home.reset();
assert(home.getState().integratedStability===0,'Phase 82: reset failed');

const loop=new WholeBrainClosedLoopIntegrationEngine();
let ls=loop.getState();
for(let k=0;k<30;k++) ls=loop.step({dtMs:20,homeostaticError:.1,brainBodyFeedback:.7,metabolicStress:.1,networkIntegration:.8,globalCommunication:.8,globalStateGain:.8,predictionError:.1,learningDrive:.7,memoryStability:.8,workingMemoryStability:.8,metacognitiveSignal:.7,reinforcementGain:.7,arousal:.7,attention:.8,recoveryCapacity:.8});
assert(ls.feedbackCoherence>.3,'Phase 83: feedback coherence failed');
assert(ls.integrationIntegrity>.3,'Phase 83: integration integrity failed');
assert(ls.closedLoopGain>0,'Phase 83: closed-loop gain missing');
loop.reset();
assert(loop.getState().integrationIntegrity===0,'Phase 83: reset failed');

const validation=new BiologicalIntegrationValidationEngine();
let vs=validation.getState();
for(let k=0;k<30;k++) vs=validation.step({dtMs:20,wholeSystemStability:.85,wholeSystemError:.1,closedLoopError:.1,integrationIntegrity:.8,feedbackCoherence:.8,networkIntegration:.8,globalStateGain:.8,homeostaticReserve:.8,recoveryCapacity:.8,learningDrive:.7,memoryStability:.8,workingMemoryStability:.8,metacognitiveSignal:.7,phaseCoverage:1,resetIntegrity:1});
assert(vs.biologicalIntegrationScore>.4,'Phase 84: integration score failed');
assert(vs.validationPass,'Phase 84: biological integration validation did not pass');
validation.reset();
assert(!validation.getState().validationPass,'Phase 84: reset failed');

const circuit=new NeuralCircuit82to84();
let state=circuit.step(20,new Map(),{
 wholeSystemHomeostasis:{cellularEnergy:.85,metabolicReserve:.85,metabolicStress:.1,homeostaticStability:.9,allostaticLoad:.1,recoveryState:.85},
 wholeBrainClosedLoop:{homeostaticError:.1,brainBodyFeedback:.7,metabolicStress:.1,networkIntegration:.8,globalCommunication:.8,globalStateGain:.8,predictionError:.1,learningDrive:.7,memoryStability:.8,workingMemoryStability:.8,metacognitiveSignal:.7,reinforcementGain:.7,recoveryCapacity:.8},
 biologicalValidation:{phaseCoverage:1,resetIntegrity:1}
});
for(let k=0;k<30;k++) state=circuit.step(20);
assert(state.wholeSystemHomeostasis.integratedStability>0,'Integrated Phase 82 state missing');
assert(state.wholeBrainClosedLoop.integrationIntegrity>0,'Integrated Phase 83 state missing');
assert(state.biologicalIntegrationValidation.biologicalIntegrationScore>0,'Integrated Phase 84 state missing');

circuit.reset();
const reset=circuit.step(1);
assert(reset.wholeSystemHomeostasis.integratedStability<.01,'Integrated Phase 82 reset failed');
assert(reset.wholeBrainClosedLoop.integrationIntegrity<.01,'Integrated Phase 83 reset failed');
assert(!reset.biologicalIntegrationValidation.validationPass,'Integrated Phase 84 reset failed');

console.log('Phase 82-84 verification passed.');
