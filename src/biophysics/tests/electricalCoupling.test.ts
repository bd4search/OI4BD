import assert from 'node:assert/strict';
import {test} from 'node:test';
import {electricalCurrents} from '../ElectricalCoupling';
import {NeuralCircuit} from '../NeuralCircuit';
import {OrganicBrain} from '../OrganicBrain';
import {type CorticalSubstrate,validateCorticalSubstrate} from '../CorticalSubstrate';
const passive=(rest:number,capacitanceNf=.1)=>({activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false,
 passiveParameters:{capacitanceNf,leakConductanceUs:.001,restingPotentialMv:rest}});
const circuit=(g=.01)=>{const c=new NeuralCircuit();c.addNeuron('a',false,'PVInterneuron',passive(-50));c.addNeuron('b',false,'PVInterneuron',passive(-70));c.connectElectrical('a','b',g);return c;};
test('Ohmic transfer has physical units and equal opposite currents over a network',()=>{
 const current=electricalCurrents(new Map([['a',-50],['b',-70],['c',-60]]),[
  {cellA:'a',cellB:'b',conductanceUs:.01},{cellA:'b',cellB:'c',conductanceUs:.02}]);
 assert.equal(current.get('a'),-.2);assert.equal(current.get('b'),.4);assert.equal(current.get('c'),-.2);
 assert.ok(Math.abs([...current.values()].reduce((a,b)=>a+b,0))<1e-14);
 const voltages={a:-50,b:-70,c:-60};
 const power=[...current].reduce((s,[id,i])=>s+voltages[id as keyof typeof voltages]*i,0);
 assert.ok(Math.abs(power-(-.01*20**2-.02*10**2))<1e-12); // Passive dissipation, not ATP credit.
});
test('actual membranes respond reciprocally; conductance ablation removes transfer',()=>{
 const on=circuit(),off=circuit(0),state=on.step(.01),control=off.step(.01);
 assert.ok(state.neuronVoltages.a<control.neuronVoltages.a);assert.ok(state.neuronVoltages.b>control.neuronVoltages.b);
 assert.ok(Math.abs((state.neuronVoltages.a+state.neuronVoltages.b)-(-120))<1e-8);
 assert.equal(state.electricalCoupling!.injectedCurrentsNa.a,-.2);assert.equal(state.electricalCoupling!.netCurrentNa,0);
 assert.equal(state.electricalCoupling!.scope,'last-circuit-substep');
});
test('electrical integration converges toward the passive two-cell analytic solution',()=>{
 const expected=20*.001/.021+(20-20*.001/.021)*Math.exp(-.021/.1);
 const errors=[.1,.05,.025].map(h=>{const c=circuit();let s;for(let i=0;i<Math.round(1/h);i++)s=c.step(h);return Math.abs((s!.neuronVoltages.a-s!.neuronVoltages.b)-expected);});
 assert.ok(errors[2]<errors[1]&&errors[1]<errors[0],JSON.stringify(errors));
});
test('solver refines for tiny capacitance and rejects impossible budgets before stepping',()=>{
 const refined=new NeuralCircuit();refined.addNeuron('a',false,'PVInterneuron',passive(-50,.001));refined.addNeuron('b',false,'PVInterneuron',passive(-70,.001));refined.connectElectrical('a','b',.1);
 assert.ok(refined.validateStepBudget(.01).count>1);const evolved=refined.step(.01);
 assert.ok(evolved.electricalCoupling!.dtMs<.01);assert.ok(Math.abs(evolved.neuronVoltages.a-evolved.neuronVoltages.b)<20);
 const c=new NeuralCircuit();c.addNeuron('a',false,'PVInterneuron',passive(-50,.000001));c.addNeuron('b',false,'PVInterneuron',passive(-70,.000001));c.connectElectrical('a','b',10);
 const before=c.exportMembraneCheckpoint();assert.throws(()=>c.step(100),/budget exceeded/);assert.deepEqual(c.exportMembraneCheckpoint(),before);
 assert.throws(()=>c.connectElectrical('b','a',.01),/duplicate/);assert.throws(()=>c.connectElectrical('a','absent',.01));
});
const evidence={kind:'model-assumption' as const,source:'synthetic regression',conditions:'not a human cell fit'};
const profile=():CorticalSubstrate=>({schema:'oi.cortical-substrate.v1',id:'test-electrical-profile',revision:'1',
 source:{dataset:'synthetic fixture',species:'model',region:'test',tissueContext:'not tissue'},allowModelAssumptions:true,
 neurons:[{id:'a',sourceCellId:'1',excitatory:false,subtype:'PVInterneuron',membrane:passive(-50),evidence},
  {id:'b',sourceCellId:'2',excitatory:false,subtype:'PVInterneuron',membrane:passive(-70),evidence}],connections:[],
 electricalConnections:[{cellA:'a',cellB:'b',conductanceUs:.01,evidence}]});
test('source-bound profile connects the current path and checkpoint binds its conductance',()=>{
 const p=profile();p.roles={Inhibitory_PV1:'a',Inhibitory_PV2:'b'};
 const a=new OrganicBrain({corticalSubstrate:p}),state=a.step(.01);assert.equal(state.cortexState.electricalCoupling!.netCurrentNa,0);
 assert.equal(state.gapJunctionState.conductanceUs,.01);
 assert.equal(a.getCorticalSubstrateReport().declaredElectricalConnections,1);
 const cp=a.exportCorticalMembraneCheckpoint();p.electricalConnections![0].conductanceUs=.02;
 const other=new OrganicBrain({corticalSubstrate:p});assert.throws(()=>other.importCorticalMembraneCheckpoint(cp),/substrate mismatch/);
});
test('unresolved, repeated, negative, nonfinite and undocumented electrical connections reject',()=>{
 for(const change of [(p:CorticalSubstrate)=>{p.electricalConnections![0].cellA='missing';},p=>{p.electricalConnections![0].conductanceUs=-1;},
  p=>{p.electricalConnections![0].conductanceUs=NaN;},p=>{p.electricalConnections!.push({...p.electricalConnections![0],cellA:'b',cellB:'a'});},
  p=>{p.electricalConnections![0].evidence={...evidence,source:''};}]){const p=profile();change(p);assert.throws(()=>validateCorticalSubstrate(p));}
 assert.throws(()=>electricalCurrents(new Map([['a',Infinity],['b',0]]),[{cellA:'a',cellB:'b',conductanceUs:.01}]));
});
test('whole-brain solver budget fails before controller or membrane owners advance',()=>{
 const p=profile();for(const n of p.neurons)n.membrane=passive(-60,.000001);p.electricalConnections![0].conductanceUs=10;
 const brain=new OrganicBrain({corticalSubstrate:p}),before=brain.exportCorticalMembraneCheckpoint();
 assert.throws(()=>brain.step(100),/budget exceeded/);assert.deepEqual(brain.exportCorticalMembraneCheckpoint(),before);
 assert.throws(()=>brain.exportState(),/not materialized/);
});
