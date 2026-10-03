import { BasalGangliaActionSelectionEngine } from '../BasalGangliaActionSelectionEngine';
import { CerebellarMotorLearningEngine } from '../CerebellarMotorLearningEngine';
import { MotorSystemIntegrationEngine } from '../MotorSystemIntegrationEngine';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(ok:boolean,msg:string)=>{if(!ok) throw new Error(msg);};

const bg=new BasalGangliaActionSelectionEngine();
const low=bg.step({dtMs:20,corticalDrive:0.1,thalamicDrive:0.1,dopamineUm:0.2});
const high=bg.step({dtMs:20,corticalDrive:0.9,thalamicDrive:0.8,dopamineUm:1.4});
assert(high.actionSelection>low.actionSelection,'Phase 37: strong cortical/DA drive should increase selected action');
assert(high.d1DirectPathway>low.d1DirectPathway,'Phase 37: D1 pathway should respond to dopamine/cortical drive');
bg.reset(); assert(bg.getState().actionSelection===0,'Phase 37: reset');

const cb=new CerebellarMotorLearningEngine();
const accurate=cb.step({dtMs:20,motorContext:0.8,sensoryPrediction:0.7,sensoryFeedback:0.7,actionDrive:0.8});
const error=cb.step({dtMs:20,motorContext:0.8,sensoryPrediction:0.2,sensoryFeedback:0.9,actionDrive:0.8});
assert(error.predictionError>accurate.predictionError,'Phase 38: sensory mismatch should increase prediction error');
assert(error.climbingFiberError>accurate.climbingFiberError,'Phase 38: error should drive climbing-fiber signal');
assert(error.adaptationFraction>=accurate.adaptationFraction,'Phase 38: error should support adaptation');
cb.reset(); assert(cb.getState().adaptationFraction===0,'Phase 38: reset');

const motor=new MotorSystemIntegrationEngine();
const ms=motor.step({dtMs:20,corticalMotorDrive:0.8,thalamicRelay:0.7,basalGanglia:high,cerebellum:error,arousalGain:0.8});
assert(ms.motorCommand>0,'Phase 39: integrated motor command should be generated');
assert(ms.corticospinalDrive>0,'Phase 39: corticospinal drive should be generated');
motor.reset(); assert(motor.getState().motorCommand===0,'Phase 39: reset');

const circuit=new NeuralCircuit();
circuit.addNeuron('motor',true,'Pyramidal');
const integrated=circuit.step(10,new Map([['motor',1.0]]));
assert(integrated.basalGanglia!==undefined,'Integrated basal ganglia state missing');
assert(integrated.cerebellarMotor!==undefined,'Integrated cerebellar state missing');
assert(integrated.motorSystem!==undefined,'Integrated motor state missing');
assert(circuit.getMotorSystem().getState().motorCommand>=0,'Integrated motor getter invalid');
circuit.reset();
assert(circuit.getMotorSystem().getState().motorCommand===0,'NeuralCircuit motor reset failed');

console.log('Phase 37–39 verification passed.');
