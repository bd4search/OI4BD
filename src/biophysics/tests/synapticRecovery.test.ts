import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SynapticJunction} from '../SynapticJunction';
import {NeurotransmitterPool} from '../NeurotransmitterPool';
import {SynapticPlasticityEngine} from '../SynapticPlasticityEngine';
import {HomeostaticSynapticScalingEngine} from '../HomeostaticSynapticScalingEngine';
import {NeuralCircuit} from '../NeuralCircuit';
import type {PostsynapticReceptorType} from '../PostsynapticReceptorEngine';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
const make=(receptorType:PostsynapticReceptorType)=>new SynapticJunction(receptorType.startsWith('GABA')?'GABA':'Glutamate',{receptorType});
function warm(j:SynapticJunction){for(let i=0;i<120;i++)j.step(i%40<12?30:-65,.1,.8,8,.4);}

for(const type of ['AMPA','NMDA','GABA-A','GABA-B'] as const)test(`${type}: all junction owners continue exactly across JSON restore`,()=>{
 const a=make(type),b=make(type);warm(a);
 const cp=json(a.exportCheckpoint());b.importCheckpoint(cp);
 assert.ok(cp.owners.recycling.runtime.fusedVesiclesPending>0||cp.owners.recycling.runtime.completedRecyclingVesicles>0);
 assert.deepEqual(b.exportCheckpoint(),a.exportCheckpoint());
 for(let i=0;i<60;i++){
  const v=i%30<8?25:-65,atp=i<30?1:.3;
  assert.deepEqual(b.step(v,.1,atp,4,.6),a.step(v,.1,atp,4,.6));
 }
 assert.deepEqual(b.exportCheckpoint(),a.exportCheckpoint());
 cp.owners.pool.runtime.rrp=0;assert.notEqual(b.exportCheckpoint().owners.pool.runtime.rrp,0);
});

test('pool checkpoint preserves fractional counts; quantal release cannot overdraw fractional RRP',()=>{
 const a=new NeurotransmitterPool(),b=new NeurotransmitterPool();
 a.triggerRelease(1);a.mobilizeReserveToRrp(3,1); // actual RRP = 0.6, rounded getState() = 1
 const exactCount=a.exportCheckpoint().runtime.rrp;
 assert.equal(a.getState().rrp,1);assert.ok(Math.abs(exactCount-.6)<1e-15);
 b.importCheckpoint(json(a.exportCheckpoint()));
 assert.equal(b.exportCheckpoint().runtime.rrp,exactCount);
 assert.equal(a.triggerRelease(1),0);assert.equal(b.triggerRelease(1),0);
 assert.ok(a.exportCheckpoint().runtime.rrp>=0);
 assert.deepEqual(a.exportCheckpoint(),b.exportCheckpoint());
});

test('plasticity and scaling dynamic enums and hidden traces survive both potentiation and depression',()=>{
 const a=new SynapticPlasticityEngine(),b=new SynapticPlasticityEngine();
 for(const ca of [10,1]){
  a.step({nmdaCalciumMicroMolar:ca,postsynapticCalciumMicroMolar:ca,retrogradeSuppression:.2,dtMs:100});
  b.importCheckpoint(json(a.exportCheckpoint()));
  assert.deepEqual(a.step({nmdaCalciumMicroMolar:ca,postsynapticCalciumMicroMolar:ca,retrogradeSuppression:.1,dtMs:1}),
    b.step({nmdaCalciumMicroMolar:ca,postsynapticCalciumMicroMolar:ca,retrogradeSuppression:.1,dtMs:1}));
 }
 const x=new HomeostaticSynapticScalingEngine(),y=new HomeostaticSynapticScalingEngine();
 for(const rate of [0,100]){
  x.step(rate,1000);y.importCheckpoint(json(x.exportCheckpoint()));assert.deepEqual(x.step(rate,1),y.step(rate,1));
 }
 const bad=json(a.exportCheckpoint()) as any;bad.runtime.lastResult.direction='fabricated';
 const before=a.exportCheckpoint();assert.throws(()=>a.importCheckpoint(bad));assert.deepEqual(a.exportCheckpoint(),before);
});

test('late spine or GPCR corruption cannot partially commit earlier junction owners',()=>{
 const j=make('GABA-B');warm(j);const before=j.exportCheckpoint();
 const spine=json(before);spine.spine.runtime.Vm=NaN;
 const gpcr=json(before);gpcr.owners.receptor.gpcr[0].activeFraction=2;
 const config=json(before);config.owners.release.config.activationTauMs*=2;
 for(const bad of [spine,gpcr,config]){assert.throws(()=>j.importCheckpoint(bad));assert.deepEqual(j.exportCheckpoint(),before);}
});

test('junction zero-time is a complete no-op even with a fusion-ready release engine',()=>{
 const j=make('AMPA');warm(j);
 j.getPresynapticReleaseEngine().step(30,1,1);
 const before=j.exportCheckpoint();j.step(40,0,1,20,.9);
 assert.deepEqual(j.exportCheckpoint(),before);
 for(const dt of [-1,NaN,Infinity]){assert.throws(()=>j.step(20,dt));assert.deepEqual(j.exportCheckpoint(),before);}
});

test('zero receptor current clears a stale spine injection on the next positive frame',()=>{
 const j=make('AMPA');j.getPostsynapticSpine().injectCurrent(5);
 j.step(-65,.01);assert.equal(j.getPostsynapticSpine().getState().injectedCurrent,0);
});

function circuit(){const c=new NeuralCircuit();for(const id of ['a','b','c'])c.addNeuron(id);
 const one=c.connect('a','b'),two=c.connect('b','c');return {c,one,two};}
test('circuit validates every junction and topology before any commit, without claiming whole-circuit recovery',()=>{
 const a=circuit(),b=circuit();warm(a.one.synapse);warm(a.two.synapse);
 for(const edge of [a.one,a.two]){
  edge.nmda!.step(-20,.1,.2);edge.plasticity!.registerPreSpike(10);edge.plasticity!.registerPostSpike(12);
  edge.retrograde!.generateRetrogradeMessengers(-10,5,1);edge.pnn!.updateMatrix(2,100);
 }
 const cp=json(a.c.exportSynapticCheckpoint()),before=b.c.exportSynapticCheckpoint();
 const bad=json(cp);bad.connections.at(-1)!.checkpoint.owners.pool.runtime.rrp=-1;
 assert.throws(()=>b.c.importSynapticCheckpoint(bad));assert.deepEqual(b.c.exportSynapticCheckpoint(),before);
 const late=json(cp);late.connections.at(-1)!.plasticity[0].runtime.causalLtpProtectionMs=-1;
 assert.throws(()=>b.c.importSynapticCheckpoint(late));assert.deepEqual(b.c.exportSynapticCheckpoint(),before);
 const membrane=b.c.exportMembraneCheckpoint(),clocks=b.c.getOwnedClockReadout();
 b.c.importSynapticCheckpoint(cp);assert.deepEqual(b.c.exportSynapticCheckpoint(),cp);
 assert.deepEqual(b.c.exportMembraneCheckpoint(),membrane);assert.deepEqual(b.c.getOwnedClockReadout(),clocks);
 const wrong=json(cp);wrong.connections[0].targetId='c';assert.throws(()=>b.c.importSynapticCheckpoint(wrong));
 assert.equal(cp.wholeCircuitContinuation,false);
 for(let i=0;i<20;i++){
  const x=a.one,y=b.one;
  assert.deepEqual(x.nmda!.step(-40,.01,.1),y.nmda!.step(-40,.01,.1));
  assert.equal(x.plasticity!.registerPreSpike(13+i),y.plasticity!.registerPreSpike(13+i));
  assert.deepEqual(x.plasticity!.step(-.1,.1),y.plasticity!.step(-.1,.1));
  x.retrograde!.generateRetrogradeMessengers(-10,3,.1);y.retrograde!.generateRetrogradeMessengers(-10,3,.1);
  assert.deepEqual(x.retrograde!.getState(),y.retrograde!.getState());
  assert.deepEqual(x.pnn!.updateMatrix(2,.1),y.pnn!.updateMatrix(2,.1));
 }
});

test('inhibitory edge restore cannot silently acquire excitatory accessory owners',()=>{
 const a=new NeuralCircuit(),b=new NeuralCircuit();
 for(const c of [a,b]){c.addNeuron('a');c.addNeuron('b');c.connect('a','b','Inhibitory');}
 const cp=json(a.exportSynapticCheckpoint());assert.equal(cp.connections[0].nmda.length,0);
 b.importSynapticCheckpoint(cp);assert.deepEqual(b.exportSynapticCheckpoint(),cp);
 const bad=json(cp) as any;bad.connections[0].nmda=[{}];
 assert.throws(()=>b.importSynapticCheckpoint(bad));assert.deepEqual(b.exportSynapticCheckpoint(),cp);
 const different=new NeuralCircuit();different.addNeuron('a');different.addNeuron('b');
 different.connect('a','b','Inhibitory',.5,'basal',undefined,undefined,2);
 const before=different.exportSynapticCheckpoint();
 assert.throws(()=>different.importSynapticCheckpoint(cp));assert.deepEqual(different.exportSynapticCheckpoint(),before);
});
