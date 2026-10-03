/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 18–20 direct verification.
 */
import { DendriticComputationEngine } from '../DendriticComputationEngine';
import { AxonInitialSegmentEngine } from '../AxonInitialSegmentEngine';
import { NeuronSubtypeEngine } from '../NeuronSubtypeEngine';
import { NeuralCircuit } from '../NeuralCircuit';

function assert(condition:boolean,message:string):void{if(!condition)throw new Error(message);}

function testDendriticComputation():void{
  const e=new DendriticComputationEngine();
  const basal=e.step([{branch:'basal',amplitudePa:10,dtMs:1,glutamateFraction:1}]);
  const coincident=e.step([
    {branch:'basal',amplitudePa:60,dtMs:10,glutamateFraction:1,bAPFraction:0.8},
    {branch:'tuft',amplitudePa:60,dtMs:10,glutamateFraction:1,bAPFraction:0.8},
  ]);
  assert(coincident.spatialCoincidence>basal.spatialCoincidence,'coincident branches must increase spatial coincidence');
  assert(coincident.nonlinearOutput>basal.nonlinearOutput,'active dendritic coincidence must increase nonlinear output');
  assert(coincident.nmdaCoincidence>0,'glutamatergic coincidence must activate NMDA-like state');
  assert(coincident.calciumPlateau>0,'strong dendritic coincidence must produce Ca2+ plateau state');
  e.reset();
  assert(e.getState().calciumPlateau===0,'dendritic reset must clear plateau state');
}

function testAis():void{
  const e=new AxonInitialSegmentEngine({baseThresholdMv:-45,refractoryMs:2});
  const spike=e.step(-35,0,1);
  assert(spike.actionPotential,'suprathreshold AIS voltage must initiate an AP');
  const refractory=e.step(-35,0,1);
  assert(!refractory.actionPotential && refractory.refractory,'AIS refractory period must block immediate retriggering');
  e.step(-65,2,1);
  const recovered=e.step(-35,2,1);
  assert(recovered.actionPotential,'AIS must recover after refractory interval');
  e.reset();
  assert(!e.wasSpikeInitiated(),'AIS reset must clear spike state');
}

function testSubtypes():void{
  const pyramidal=new NeuronSubtypeEngine('Pyramidal').getProfile();
  const pv=new NeuronSubtypeEngine('PVInterneuron').getProfile();
  const purkinje=new NeuronSubtypeEngine('Purkinje').getProfile();
  assert(pyramidal.excitatory && pyramidal.neurotransmitter==='Glutamate','pyramidal profile must be excitatory/glutamatergic');
  assert(!pv.excitatory && pv.neurotransmitter==='GABA','PV profile must be inhibitory/GABAergic');
  assert(purkinje.dendriticGain>pyramidal.dendriticGain,'Purkinje profile must expose distinct dendritic specialization');
}

function testIntegratedCircuit():void{
  const circuit=new NeuralCircuit();
  circuit.addNeuron('Pyramidal_1',true,'Pyramidal');
  circuit.addNeuron('PV_1',false,'PVInterneuron');
  circuit.connect('Pyramidal_1','PV_1','Excitatory',0.5,'basal');
  const state=circuit.step(0.1,new Map([['Pyramidal_1',2]]));
  assert(state.dendriticComputations.Pyramidal_1!==undefined,'integrated circuit must expose dendritic computation');
  assert(state.axonInitialSegments.Pyramidal_1!==undefined,'integrated circuit must expose AIS state');
  assert(state.neuronSubtypes.Pyramidal_1.subtype==='Pyramidal','integrated circuit must retain subtype identity');
  circuit.reset();
  const after=circuit.step(0.1);
  assert(after.dendriticComputations.Pyramidal_1!==undefined,'reset must preserve neuron engine registration');
}

testDendriticComputation();
testAis();
testSubtypes();
testIntegratedCircuit();
console.log('Phase 18-20 verification: PASSED');
