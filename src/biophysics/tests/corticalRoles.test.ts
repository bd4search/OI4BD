import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicBrain} from '../OrganicBrain';
import {LinguisticCortex} from '../LinguisticCortex';
import {corticalRoles,validateCorticalSubstrate,type CorticalSubstrate} from '../CorticalSubstrate';
const profile=():CorticalSubstrate=>({schema:'oi.cortical-substrate.v1',id:'synthetic-role-binding-only',revision:'1',
 source:{dataset:'synthetic test',species:'model',region:'test',tissueContext:'no measured tissue'},allowModelAssumptions:true,
 roles:Object.fromEntries(corticalRoles.map((r,i)=>[r,`source-cell-${i}`])),
 neurons:corticalRoles.map((role,i)=>({id:`source-cell-${i}`,sourceCellId:String(i+100),excitatory:i<4,subtype:i<4?'Pyramidal':'PVInterneuron',
  membrane:{activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false,
   passiveParameters:{capacitanceNf:1,leakConductanceUs:.03,restingPotentialMv:[-30,-70,-65,-65,-70,-60][i]}},
  evidence:{kind:'model-assumption',source:'regression fixture',conditions:'passive controls, not human calibration'}})),connections:[]});
test('regional readouts resolve actual mapped cells instead of legacy names',()=>{
 const brain=new OrganicBrain({corticalSubstrate:profile()}),state=brain.step(.01);
 assert.equal(brain.getCorticalRoleId('Sensory_A1'),'source-cell-0');
 assert.equal(brain.getCorticalRoleNeuron('Sensory_A1'),brain.getNeocortex().getNeuron('source-cell-0'));
 assert.equal(brain.getCorticalRoleVoltage('Sensory_A1',state.cortexState.neuronVoltages),state.cortexState.neuronVoltages['source-cell-0']);
 assert.ok(state.corpusCallosumState.leftToRight>0);assert.equal(state.corpusCallosumState.rightToLeft,0);
 assert.ok(state.gapJunctionState.currentCouplingNa<0);assert.deepEqual(brain.getCorticalSubstrateReport().missingRoles,[]);
 assert.equal(brain.getNeocortex().getNeuron('Sensory_A1'),undefined);
});
test('missing role bindings do not invent measured drive or perfect PV synchrony',()=>{
 const p=profile();delete p.roles;const brain=new OrganicBrain({corticalSubstrate:p}),state=brain.step(.01);
 assert.equal(brain.getCorticalRoleId('Sensory_A1'),undefined);
 assert.equal(state.corpusCallosumState.leftToRight,0);assert.equal(state.corpusCallosumState.rightToLeft,0);
 assert.equal(state.gapJunctionState.phaseSynchronyIndex,0);assert.equal(brain.getCorticalSubstrateReport().missingRoles.length,6);
});
test('language sensory injection targets the mapped owners',()=>{
 const brain=new OrganicBrain({corticalSubstrate:profile()}),cortex=new LinguisticCortex(brain),step=brain.step.bind(brain);
 let injection:Map<string,number>|undefined;
 brain.step=(...args:Parameters<OrganicBrain['step']>)=>{injection=args[1];return step(...args);};
 cortex.processIncomingMessage('hello');
 assert.ok(injection!.has('source-cell-0'));assert.ok(injection!.has('source-cell-1'));
 assert.equal(injection!.has('Sensory_A1'),false);assert.equal(injection!.has('Sensory_A2'),false);
});
test('unknown, aliased, unresolved and polarity-incompatible role mappings reject before construction',()=>{
 for(const change of [(p:CorticalSubstrate)=>{p.roles!.Sensory_A1='missing';},p=>{p.roles!.Sensory_A1='source-cell-4';},
  p=>{p.roles!.Sensory_A2='source-cell-0';},p=>{(p.roles as any).Unknown='source-cell-0';},p=>{p.neurons[4].subtype='SSTInterneuron';}]){
  const p=profile();change(p);assert.throws(()=>validateCorticalSubstrate(p));
 }
});
test('role mapping is cloned and checkpoint binding rejects changed roles with identical cells',()=>{
 const p=profile(),brain=new OrganicBrain({corticalSubstrate:p});p.roles!.Sensory_A1='changed';
 const cp=brain.exportCorticalMembraneCheckpoint(),different=profile();
 [different.roles!.Sensory_A1,different.roles!.Sensory_A2]=[different.roles!.Sensory_A2,different.roles!.Sensory_A1];
 const other=new OrganicBrain({corticalSubstrate:different}),before=other.exportCorticalMembraneCheckpoint();
 assert.throws(()=>other.importCorticalMembraneCheckpoint(cp),/substrate mismatch/);assert.deepEqual(other.exportCorticalMembraneCheckpoint(),before);
 assert.equal(brain.getCorticalRoleId('Sensory_A1'),'source-cell-0');
});
test('legacy fixture roles and explicit mapping survive reset without source-ID rewriting',()=>{
 const legacy=new OrganicBrain();assert.equal(legacy.getCorticalRoleId('Sensory_A1'),'Sensory_A1');
 const brain=new OrganicBrain({corticalSubstrate:profile()});brain.step(.01);brain.reset();
 assert.equal(brain.getCorticalRoleId('Associative_B1'),'source-cell-2');assert.equal(brain.getCorticalRoleNeuron('Sensory_A1')!.getState().membranePotential,-30);
});
test('equivalent reordered JSON recipes restore without weakening role/source identity checks',()=>{
 const brain=new OrganicBrain({corticalSubstrate:profile()}),cp=brain.exportCorticalMembraneCheckpoint();
 const reorder=(v:any):any=>Array.isArray(v)?v.map(reorder):v&&typeof v==='object'
  ?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,reorder(x)])):v;
 const restored=new OrganicBrain({corticalSubstrate:reorder(profile())});
 restored.importCorticalMembraneCheckpoint(cp);
 assert.deepEqual(restored.getNeocortex().exportMembraneCheckpoint(),cp.membranes);
});
test('unresolved custom cortical input is rejected before any controller/owner advances',()=>{
 const brain=new OrganicBrain({corticalSubstrate:profile()}),before=brain.exportCorticalMembraneCheckpoint();
 assert.throws(()=>brain.step(.1,new Map([['Sensory_A1',1]])),/Unresolved cortical input owner/);
 assert.deepEqual(brain.exportCorticalMembraneCheckpoint(),before);
 assert.throws(()=>brain.exportState(),/not materialized/);
 assert.doesNotThrow(()=>brain.step(.1,new Map([['source-cell-0',1],['Visual_Afferent',1]])));
});
