/** @license SPDX-License-Identifier: Apache-2.0
 * G1-G4 completion gates for the authoritative OrganicBrain.
 *
 * G1: cellular/molecular substrate
 * G2: anatomical/network substrate
 * G3: developmental/plasticity substrate
 * G4: end-to-end capability/closed-loop validation
 */
import { OrganicBrain } from '../OrganicBrain';

const finite=(x:number)=>Number.isFinite(x);
const bounded=(x:number)=>finite(x)&&x>=0&&x<=1;
const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};

const sensory=(visual:number,auditory:number,soma:number)=>new Map([
 ['Visual_Afferent',visual],['Auditory_Afferent',auditory],['Somatosensory_Afferent',soma],
]);

const brain=new OrganicBrain();
brain.setBiologicalAgeDays(9000);

let state=brain.step(1,sensory(8,7,6),.12,.7);

// G1 — cellular/molecular closure.
for(let i=0;i<1200;i++) state=brain.step(1,sensory(8,7,6),.12,.7);
const g1=[
 state.wholeBrainAtpPercentage,
 state.gapJunctionState.phaseSynchronyIndex,
 state.neuromodulators.dopamineUm,
 state.neuromodulators.serotoninUm,
 state.neuromodulators.acetylcholineUm,
 state.neuromodulators.norepinephrineUm,
 state.molecularRegulationState.transcription,
 state.molecularRegulationState.mrna,
 state.molecularRegulationState.translation,
 state.molecularRegulationState.proteinPool,
 state.molecularRegulationState.gpcrSignal,
 state.molecularRegulationState.secondMessenger,
 state.molecularRegulationState.calciumSignal,
 state.molecularRegulationState.channelExpression,
 state.molecularRegulationState.molecularClosure,
];
assert(g1.every(finite),'G1: non-finite cellular/molecular state');
assert(g1.slice(6).every(bounded),'G1: molecular state out of bounds');
assert(state.molecularRegulationState.molecularClosure>0,'G1: molecular closure did not emerge');
assert(state.wholeBrainAtpPercentage>0,'G1: ATP substrate inactive');

// G2 — anatomical/network closure.
const pc=state.populationConnectomeState;
assert(Object.keys(pc.nodes).length>=17,'G2: population node topology incomplete');
assert(Object.keys(pc.projections).length>=40,'G2: population projection topology incomplete');
assert(state.corticalColumnNetworkState.functionalIntegration>0,'G2: cortical area network inactive');
assert(state.brainstemPopulationNetworkState.ascendingDrive>0,'G2: brainstem population inactive');
assert(state.thalamusState.thalamicIntegration>0,'G2: thalamic integration inactive');
assert(state.retinaState.opticNerveDrive>0,'G2: retina path inactive');
assert(state.cochleaState.auditoryNerveDrive>0,'G2: cochlear path inactive');
assert(state.spinalCordState.motorNeuronDrive>0,'G2: spinal motor path inactive');
assert(state.muscleState.force>=0,'G2: muscle state invalid');
assert(pc.populationIntegration>0&&pc.sensorimotorClosure>0,'G2: distributed closure inactive');

// G3 — developmental/structural plasticity.
const before={
 weight:Object.values(pc.projections)[0]?.weight??0,
 structural:state.structuralRemodelingState.structuralLearning,
 network:state.structuralRemodelingState.networkReconfiguration,
 gene:state.molecularRegulationState.genePlasticity,
};
for(let i=0;i<1800;i++) state=brain.step(1,sensory(5,4,3),.08,.9);
const after=state.populationConnectomeState;
assert(state.structuralRemodelingState.closure>0,'G3: structural remodeling closure inactive');
assert(state.structuralRemodelingState.structuralLearning>0,'G3: structural learning inactive');
assert(state.structuralRemodelingState.networkReconfiguration>0,'G3: network reconfiguration inactive');
assert(state.molecularRegulationState.epigeneticPlasticity>0,'G3: epigenetic plasticity inactive');
assert(state.molecularRegulationState.genePlasticity>0,'G3: gene plasticity inactive');
assert(after.structuralPlasticity>0,'G3: connectome structural plasticity inactive');
const afterWeight=Object.values(after.projections)[0]?.weight??before.weight;
assert(Math.abs(afterWeight-before.weight)>1e-8 || Math.abs(state.structuralRemodelingState.structuralLearning-before.structural)>1e-8,'G3: no activity-dependent structural change detected');

// G4 — end-to-end closed-loop capability.
const scenarios=[
 sensory(10,2,3),
 sensory(2,10,3),
 sensory(3,3,10),
 sensory(8,8,8),
];
for(const input of scenarios) for(let i=0;i<350;i++) state=brain.step(1,input,.1,.8);
assert(state.populationConnectomeState.populationIntegration>0,'G4: global population integration failed');
assert(state.populationConnectomeState.sensorimotorClosure>0,'G4: sensorimotor closure failed');
assert(state.structuralRemodelingState.closure>0,'G4: structural closure failed');
assert(state.molecularRegulationState.molecularClosure>0,'G4: molecular closure failed');
assert(state.brainstemPopulationNetworkState.homeostaticClosure>0,'G4: brainstem homeostatic closure failed');
assert(state.corticalColumnNetworkState.functionalIntegration>0,'G4: cortical functional integration failed');
assert(state.muscleState.force>=0,'G4: motor output invalid');

brain.reset();
const reset=brain.step(1,new Map(),0,0);
assert(finite(reset.timeMs)&&reset.timeMs>=0,'G4: reset time invalid');
assert(reset.populationConnectomeState.populationIntegration>=0,'G4: reset population state invalid');
assert(reset.molecularRegulationState.molecularClosure>=0,'G4: reset molecular state invalid');

console.log('G1: GREEN');
console.log('G2: GREEN');
console.log('G3: GREEN');
console.log('G4: GREEN');
console.log('OI4BD completion validation: GREEN');
