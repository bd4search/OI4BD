import assert from 'node:assert/strict';import {test} from 'node:test';
import {OrganicBrain} from '../OrganicBrain';
import {validateCorticalSubstrate,inspectStructuralConnections,type CorticalSubstrate} from '../CorticalSubstrate';
const fixture=():CorticalSubstrate=>({schema:'oi.cortical-substrate.v1',id:'test-only-not-human-data',revision:'1',
 source:{dataset:'synthetic regression fixture',species:'model',region:'test compartment',tissueContext:'no tissue measured'},allowModelAssumptions:true,
 neurons:[
  {id:'test-excitatory',sourceCellId:'9007199254740993',excitatory:true,subtype:'Pyramidal',membrane:{electricalParameterization:'area-density',surfaceAreaUm2:1200,specificCapacitanceUfPerCm2:.47,specificLeakConductanceMsPerCm2:.3},evidence:{kind:'model-assumption',source:'test fixture only',conditions:'not human calibration'}},
  {id:'test-inhibitory',sourceCellId:'9007199254740995',excitatory:false,subtype:'PVInterneuron',membrane:{activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false,passiveParameters:{capacitanceNf:.05,leakConductanceUs:.005,restingPotentialMv:-70}},evidence:{kind:'model-assumption',source:'test fixture only',conditions:'passive RC control'}}],
 connections:[{sourceId:'test-inhibitory',targetId:'test-excitatory',sourceSynapseId:'9007199254740997',type:'Inhibitory',weight:.25,targetCompartment:'basal',axon:{numNodes:1,internodesPerNode:0,spatialSubdivisions:1},synapse:{},evidence:{kind:'model-assumption',source:'test only',conditions:'explicit normalized multiplier, not measured conductance'}}]});
test('explicit substrate replaces the fixed six-cell fixture and applies cell parameters',()=>{
 const p=fixture(),brain=new OrganicBrain({corticalSubstrate:p}),c=brain.getNeocortex();
 assert.equal(c.getNeuron('Sensory_A1'),undefined);assert.ok(c.getNeuron('test-excitatory'));
 assert.ok(Math.abs(c.getNeuron('test-excitatory')!.getState().capacitance-.00564)<1e-12);
 assert.equal(c.getNeuron('test-inhibitory')!.getState().membranePotential,-70);
 const state=c.step(.01);assert.equal(Object.keys(state.neuronVoltages).length,2);assert.equal(state.synapticWeights['test-inhibitory->test-excitatory'],.25);
 assert.equal(brain.getCorticalSubstrateReport().completeHumanWiring,false);
});
test('profile metadata and configuration are detached from caller and exported mutations',()=>{
 const p=fixture(),brain=new OrganicBrain({corticalSubstrate:p});p.neurons[0].sourceCellId='changed';
 const cp=brain.exportCorticalSubstrate()!;assert.equal(cp.neurons[0].sourceCellId,'9007199254740993');cp.neurons.length=0;
 assert.equal(brain.exportCorticalSubstrate()!.neurons.length,2);
 assert.deepEqual(new OrganicBrain({corticalSubstrate:brain.exportCorticalSubstrate()}).getCorticalSubstrateReport(),brain.getCorticalSubstrateReport());
});
test('opt-in substrate participates in the reduced brain controller without adding legacy cells',()=>{
 const brain=new OrganicBrain({corticalSubstrate:fixture()});
 brain.step(.01,new Map([['test-excitatory',.01]]));
 const cp=brain.exportCorticalMembraneCheckpoint();assert.equal(cp.membranes.neurons.length,2);
 assert.ok(cp.membranes.neurons.every(n=>Number.isFinite(n.checkpoint.runtime.timeMs)));
 assert.equal(brain.getNeocortex().getNeuron('Sensory_A1'),undefined);
 assert.equal(brain.getCorticalSubstrateReport().allCellParametersCalibrated,false);
});
test('unresolved endpoints, duplicate cells/synapses and conflicting polarity are rejected',()=>{
 for(const edit of [(p:CorticalSubstrate)=>p.connections[0].targetId='missing',p=>p.neurons.push(p.neurons[0]),p=>p.neurons[1].sourceCellId=p.neurons[0].sourceCellId,p=>p.connections.push(p.connections[0]),p=>p.connections[0].type='Excitatory']){
  const p=fixture();edit(p);assert.throws(()=>new OrganicBrain({corticalSubstrate:p}));
 }
});
test('missing provenance, implicit capacitance and non-finite/unbounded configs are rejected',()=>{
 for(const edit of [(p:CorticalSubstrate)=>p.neurons[0].evidence.source='',p=>p.neurons[0].membrane.electricalParameterization='lumped-reference',p=>{delete p.neurons[0].membrane.surfaceAreaUm2;},p=>p.connections[0].weight=NaN,p=>p.connections[0].axon.numNodes=100,p=>p.allowModelAssumptions=false]){
  const p=fixture();edit(p);assert.throws(()=>validateCorticalSubstrate(p));
 }
 const p=fixture();(p as any).callback=()=>true;assert.throws(()=>validateCorticalSubstrate(p));
});
test('structural IDs never become fabricated electrical weights or lossy numbers',()=>{
 const r=inspectStructuralConnections([{preNeuronId:'9007199254740993',postNeuronId:'9007199254740995'},{preNeuronId:'1'}]);
 assert.equal(r.resolvedEndpoints,1);assert.equal(r.missingEndpoints,1);assert.equal(r.runnableElectricalCircuit,false);
 assert.throws(()=>inspectStructuralConnections([{preNeuronId:9007199254740993,postNeuronId:'2'}]));
 assert.equal(r.humanWiringValidated,false);
});
test('legacy constructor preserves existing topology and admits no human-equivalence claim',()=>{
 const brain=new OrganicBrain(),r=brain.getCorticalSubstrateReport();assert.equal(r.mode,'legacy-six-cell-fixture');
 assert.equal(brain.getNeocortex().exportMembraneCheckpoint().neurons.length,6);assert.equal(r.allCellParametersCalibrated,false);
});
test('source-bound membrane restore rejects a different circuit before mutating owners',()=>{
 const p=fixture(),a=new OrganicBrain({corticalSubstrate:p}),b=new OrganicBrain({corticalSubstrate:p});
 a.getNeocortex().step(.01);const cp=JSON.parse(JSON.stringify(a.exportCorticalMembraneCheckpoint()));
 b.importCorticalMembraneCheckpoint(cp);assert.deepEqual(b.exportCorticalMembraneCheckpoint(),cp);
 assert.equal(cp.wholeBrainContinuation,false);
 const changed=fixture();changed.connections[0].weight=.5;
 const other=new OrganicBrain({corticalSubstrate:changed}),before=other.exportCorticalMembraneCheckpoint();
 assert.throws(()=>other.importCorticalMembraneCheckpoint(cp),/substrate mismatch/);
 assert.deepEqual(other.exportCorticalMembraneCheckpoint(),before);
 assert.throws(()=>new OrganicBrain().importCorticalMembraneCheckpoint(cp),/substrate mismatch/);
});
test('conflicting receptor chemistry, unsafe cell IDs and negative conductance are rejected',()=>{
 for(const edit of [(p:CorticalSubstrate)=>p.connections[0].synapse.type='Glutamate',p=>p.connections[0].synapse.receptorType='AMPA',p=>p.connections[0].synapse.gReceptor_uS=-1,p=>p.connections[0].synapse.cleftWidthNm=0,p=>p.neurons[0].id='__proto__']){
  const p=fixture();edit(p);assert.throws(()=>validateCorticalSubstrate(p));
 }
});
test('invalid whole-brain clock/input is rejected before runtime owners change',()=>{
 const brain=new OrganicBrain();brain.step(.1);const state=brain.exportState().state,membranes=brain.getNeocortex().exportMembraneCheckpoint();
 for(const dt of [0,-1,NaN,Infinity,101]){assert.throws(()=>brain.step(dt));assert.deepEqual(brain.exportState().state,state);assert.deepEqual(brain.getNeocortex().exportMembraneCheckpoint(),membranes);}
 assert.throws(()=>brain.step(.1,new Map([['x',NaN]])));assert.deepEqual(brain.exportState().state,state);
 assert.throws(()=>brain.step(.1,new Map(),NaN));assert.deepEqual(brain.exportState().state,state);
 assert.throws(()=>brain.step(.1,new Map(),0,Infinity));assert.deepEqual(brain.exportState().state,state);
});
