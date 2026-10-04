import { SpeechMotorControlEngine } from '../SpeechMotorControlEngine';
import { ProceduralSkillLearningEngine } from '../ProceduralSkillLearningEngine';
import { PredictiveProcessingEngine } from '../PredictiveProcessingEngine';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(v:boolean,m:string)=>{if(!v)throw new Error(m);};

const speech=new SpeechMotorControlEngine();
const low=speech.step({dtMs:20,semanticActivation:0.1,articulationPlanning:0.1,auditoryDrive:0.1,somatosensoryDrive:0.1,motorReadiness:0.1,cerebellarCorrection:0.1,attention:0.1,predictionGain:0.1});
const high=speech.step({dtMs:20,semanticActivation:0.9,articulationPlanning:0.9,auditoryDrive:0.8,somatosensoryDrive:0.8,motorReadiness:0.8,cerebellarCorrection:0.7,attention:0.9,predictionGain:0.9});
assert(high.articulationDrive>low.articulationDrive,'Phase 55: language planning must increase articulation drive');
assert(high.feedforwardMotorCommand>low.feedforwardMotorCommand,'Phase 55: motor command must follow speech planning');
speech.reset(); assert(speech.getState().articulationDrive===0,'Phase 55: reset failed');

const skill=new ProceduralSkillLearningEngine();
const b=skill.step({dtMs:20,repetition:0.1,rewardPredictionError:0.05,dopamineUm:0.05,cerebellarPredictionError:0.1,motorExecutionConfidence:0.1,basalGangliaSelection:0.1,corticalDrive:0.1,hippocampalContext:0.1,attention:0.1});
const l=skill.step({dtMs:20,repetition:0.9,rewardPredictionError:0.8,dopamineUm:0.8,cerebellarPredictionError:0.8,motorExecutionConfidence:0.9,basalGangliaSelection:0.9,corticalDrive:0.8,hippocampalContext:0.7,attention:0.9});
assert(l.reinforcementLearning>b.reinforcementLearning,'Phase 56: reward/dopamine must drive reinforcement learning');
assert(l.cerebellarSkillEncoding>b.cerebellarSkillEncoding,'Phase 56: error learning must drive cerebellar skill encoding');
assert(l.automaticity>b.automaticity,'Phase 56: convergent learning must increase automaticity');
skill.reset(); assert(skill.getState().automaticity===0,'Phase 56: reset failed');

const pred=new PredictiveProcessingEngine();
const p=pred.step({dtMs:20,sensoryEvidence:0.1,interoceptiveState:0.1,socialContext:0.1,languageState:0.1,motorCommand:0.1,recurrentCortex:0.1,attention:0.1,amygdalaSalience:0.1,globalBroadcast:0.1});
const q=pred.step({dtMs:20,sensoryEvidence:0.95,interoceptiveState:0.8,socialContext:0.9,languageState:0.9,motorCommand:0.9,recurrentCortex:0.8,attention:0.9,amygdalaSalience:0.8,globalBroadcast:0.9});
assert(q.globalPredictionError>p.globalPredictionError,'Phase 57: mismatch must increase global prediction error');
assert(q.learningDrive>p.learningDrive,'Phase 57: prediction error must drive learning');
pred.reset(); assert(pred.getState().learningDrive===0,'Phase 57: reset failed');

const circuit=new NeuralCircuit(); circuit.addNeuron('p',true,'Pyramidal');
const state=circuit.step(1);
assert(state.speechMotor.articulationDrive>=0,'Integrated Phase 55 state missing');
assert(state.proceduralSkill.automaticity>=0,'Integrated Phase 56 state missing');
assert(state.predictiveProcessing.learningDrive>=0,'Integrated Phase 57 state missing');
circuit.reset();
assert(circuit.getSpeechMotor().getState().articulationDrive===0,'Integrated Phase 55 reset failed');
assert(circuit.getProceduralSkill().getState().automaticity===0,'Integrated Phase 56 reset failed');
assert(circuit.getPredictiveProcessing().getState().learningDrive===0,'Integrated Phase 57 reset failed');
console.log('Phase 55-57 verification passed.');
