import { DefaultModeCognitionEngine } from '../DefaultModeCognitionEngine';
import { CognitiveWorkspaceEngine } from '../CognitiveWorkspaceEngine';
import { GlobalCognitiveIntegrationEngine } from '../GlobalCognitiveIntegrationEngine';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(v:boolean,m:string)=>{if(!v)throw new Error(m);};

const dm=new DefaultModeCognitionEngine();
const external=dm.step({dtMs:20,hippocampalMemoryDrive:0.2,recurrentCorticalDrive:0.2,sensoryLoad:0.9,attentionExternal:0.9,selfRelevance:0.2,memoryRetrieval:0.2,prospectionDemand:0.1,socialContext:0.1,arousal:0.8});
const internal=dm.step({dtMs:20,hippocampalMemoryDrive:0.9,recurrentCorticalDrive:0.8,sensoryLoad:0.1,attentionExternal:0.1,selfRelevance:0.9,memoryRetrieval:0.9,prospectionDemand:0.8,socialContext:0.7,arousal:0.8});
assert(internal.internalSimulation>external.internalSimulation,'Phase 49: internal demands must increase internal simulation');
assert(internal.medialTemporalMemoryCoupling>external.medialTemporalMemoryCoupling,'Phase 49: memory input must increase medial-temporal coupling');
dm.reset(); assert(dm.getState().internalSimulation===0,'Phase 49: reset failed');

const ws=new CognitiveWorkspaceEngine();
const weak=ws.step({dtMs:20,visualDrive:0.1,auditoryDrive:0.1,somatosensoryDrive:0.1,olfactoryDrive:0.1,internalDrive:0.1,salienceDrive:0.1,goalStrength:0.1,attentionGain:0.1,thalamicRelay:0.2,arousal:0.2,recurrentCorticalDrive:0.1});
const strong=ws.step({dtMs:20,visualDrive:0.8,auditoryDrive:0.7,somatosensoryDrive:0.7,olfactoryDrive:0.6,internalDrive:0.7,salienceDrive:0.9,goalStrength:0.9,attentionGain:0.9,thalamicRelay:0.9,arousal:0.9,recurrentCorticalDrive:0.8});
assert(strong.attentionSelection>weak.attentionSelection,'Phase 50: relevant high-gain input must increase attention selection');
assert(strong.workspaceIgnition>weak.workspaceIgnition,'Phase 50: sufficiently amplified content must increase workspace ignition');
assert(strong.broadcastAvailability>weak.broadcastAvailability,'Phase 50: ignition must increase broadcast availability');
ws.reset(); assert(ws.getState().broadcastAvailability===0,'Phase 50: reset failed');

const gc=new GlobalCognitiveIntegrationEngine();
const low=gc.step({dtMs:20,arousal:0.2,attentionSelection:0.1,workspaceIgnition:0.1,broadcastAvailability:0.1,recurrentAmplification:0.1,thalamicRelay:0.2,gammaPower:0.1,thetaPower:0.1,hippocampalMemoryDrive:0.1,prefrontalControl:0.1,interoceptiveSalience:0.1,motorSelection:0.1,internalDrive:0.2,externalDrive:0.8});
const high=gc.step({dtMs:20,arousal:0.9,attentionSelection:0.9,workspaceIgnition:0.9,broadcastAvailability:0.9,recurrentAmplification:0.9,thalamicRelay:0.9,gammaPower:0.8,thetaPower:0.7,hippocampalMemoryDrive:0.8,prefrontalControl:0.9,interoceptiveSalience:0.7,motorSelection:0.8,internalDrive:0.8,externalDrive:0.3});
assert(high.consciousAccess>low.consciousAccess,'Phase 51: stronger workspace/arousal must increase conscious access state');
assert(high.globalBroadcast>low.globalBroadcast,'Phase 51: conscious access must increase global broadcast');
assert(high.cognitiveIntegration>low.cognitiveIntegration,'Phase 51: global integration must increase with distributed inputs');
gc.reset(); assert(gc.getState().consciousAccess===0,'Phase 51: reset failed');

const circuit=new NeuralCircuit(); circuit.addNeuron('p',true,'Pyramidal');
const state=circuit.step(1);
assert(state.defaultMode.internalSimulation>=0,'Integrated Phase 49 state missing');
assert(state.cognitiveWorkspace.broadcastAvailability>=0,'Integrated Phase 50 state missing');
assert(state.globalCognitive.cognitiveIntegration>=0,'Integrated Phase 51 state missing');
circuit.reset();
assert(circuit.getDefaultMode().getState().internalSimulation===0,'Integrated Phase 49 reset failed');
assert(circuit.getCognitiveWorkspace().getState().broadcastAvailability===0,'Integrated Phase 50 reset failed');
assert(circuit.getGlobalCognitive().getState().consciousAccess===0,'Integrated Phase 51 reset failed');
console.log('Phase 49-51 verification passed.');