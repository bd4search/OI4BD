import { PrefrontalExecutiveControlEngine } from '../PrefrontalExecutiveControlEngine';
import { InteroceptiveSalienceNetworkEngine } from '../InteroceptiveSalienceNetworkEngine';
import { BrainstemAutonomicIntegrationEngine } from '../BrainstemAutonomicIntegrationEngine';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(v:boolean,m:string)=>{if(!v)throw new Error(m);};

const pfc=new PrefrontalExecutiveControlEngine();
const weak=pfc.step({dtMs:10,sensoryEvidence:0.3,workingMemoryLoad:0.7,goalStrength:0.2,distractorLoad:0.8,actionCompetition:0.8,dopamineUm:0.03,attentionGain:0.2});
const strong=pfc.step({dtMs:10,sensoryEvidence:0.8,workingMemoryLoad:0.3,goalStrength:0.9,distractorLoad:0.1,actionCompetition:0.2,dopamineUm:0.5,attentionGain:0.9});
assert(strong.cognitiveControl>weak.cognitiveControl,'Phase 46: stronger goals/attention must increase cognitive control');
assert(strong.distractorSuppression>weak.distractorSuppression,'Phase 46: reduced distractor load must support suppression');
pfc.reset(); assert(pfc.getState().cognitiveControl===0,'Phase 46: reset failed');

const insula=new InteroceptiveSalienceNetworkEngine();
const calm=insula.step({dtMs:10,visceralSignal:0.1,cardiovascularSignal:0.1,respiratorySignal:0.1,thermalSignal:0.1,painSignal:0.05,amygdalaSalience:0.1,hypothalamicError:0.1,attentionGain:0.4});
const salient=insula.step({dtMs:10,visceralSignal:0.8,cardiovascularSignal:0.7,respiratorySignal:0.7,thermalSignal:0.6,painSignal:0.8,amygdalaSalience:0.9,hypothalamicError:0.8,attentionGain:0.8});
assert(salient.salienceDrive>calm.salienceDrive,'Phase 47: stronger bodily/limbic signals must increase salience');
assert(salient.actionUrgency>calm.actionUrgency,'Phase 47: prediction error must increase action urgency');
insula.reset(); assert(insula.getState().salienceDrive===0,'Phase 47: reset failed');

const brainstem=new BrainstemAutonomicIntegrationEngine();
const baseline=brainstem.step({dtMs:10,hypothalamicAutonomicDrive:0.2,interoceptiveDrive:0.2,amygdalaDefenseDrive:0.1,arousal:0.3,sleepFraction:0.5,cardiovascularError:0.1,respiratoryError:0.1,gastrointestinalDrive:0.2});
const stress=brainstem.step({dtMs:10,hypothalamicAutonomicDrive:0.8,interoceptiveDrive:0.8,amygdalaDefenseDrive:0.9,arousal:0.9,sleepFraction:0.1,cardiovascularError:0.8,respiratoryError:0.7,gastrointestinalDrive:0.4});
assert(stress.sympatheticOutput>baseline.sympatheticOutput,'Phase 48: stress must increase sympathetic output');
assert(stress.nucleusTractusSolitarius>baseline.nucleusTractusSolitarius,'Phase 48: visceral input must increase NTS state');
brainstem.reset(); assert(brainstem.getState().sympatheticOutput===0,'Phase 48: reset failed');

const circuit=new NeuralCircuit(); circuit.addNeuron('p',true,'Pyramidal'); const state=circuit.step(1);
assert(state.prefrontalExecutive.cognitiveControl>=0,'Integrated PFC state missing');
assert(state.interoceptiveSalience.salienceDrive>=0,'Integrated interoceptive state missing');
assert(state.brainstemAutonomic.medullaryAutonomicDrive>=0,'Integrated brainstem state missing');
circuit.reset();
assert(circuit.getPrefrontalExecutive().getState().cognitiveControl===0,'Integrated PFC reset failed');
assert(circuit.getInteroceptiveSalience().getState().salienceDrive===0,'Integrated interoceptive reset failed');
assert(circuit.getBrainstemAutonomic().getState().sympatheticOutput===0,'Integrated brainstem reset failed');
console.log('Phase 46-48 verification passed.');
