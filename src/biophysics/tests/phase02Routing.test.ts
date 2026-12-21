import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {PhysicalSignalDelay} from '../PhysicalSignalDelay';
import {DistributedConnectomeArchitecture} from '../DistributedConnectomeArchitecture';
import {DendriticArbor} from '../DendriticArbor';
import {NeuralCircuit} from '../NeuralCircuit';
import {OrganicBrain} from '../OrganicBrain';
import {chemicalContactIdentity} from '../ChemicalContactIdentity';
import {validateCorticalSubstrate,type CorticalSubstrate} from '../CorticalSubstrate';
import type {ThalamusInput} from '../Thalamus';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));

test('physical delay uses elapsed time, preserves discontinuities and never interpolates pre-echo',()=>{
 const a=new PhysicalSignalDelay(3),b=new PhysicalSignalDelay(3);
 for(const line of [a,b])line.append(1,0);
 a.append(1,1);for(let i=0;i<4;i++)b.append(.25,1);
 a.append(1,0);for(let i=0;i<4;i++)b.append(.25,0);
 a.append(1,0);b.append(1,0);
 assert.equal(a.sampleAt(3.999),0);assert.equal(b.sampleAt(3.999),0);
 assert.equal(a.sampleAt(4),1);assert.equal(b.sampleAt(4),1);
 a.append(1,0);b.append(1,0);assert.equal(a.sampleAt(5),0);assert.equal(b.sampleAt(5),0);
});

test('piecewise-linear delay is analytic and restorable; corrupt or incomplete history is atomic',()=>{
 const a=new PhysicalSignalDelay(2),b=new PhysicalSignalDelay(2);a.append(1,0,1);a.append(1,1,0);
 b.importCheckpoint(json(a.exportCheckpoint()));
 for(const line of [a,b])line.append(.5,0);
 assert.equal(a.sampleAt(),.5);assert.equal(b.sampleAt(),.5);
 const before=b.exportCheckpoint();
 // At t=2.5, delay=2, emission time .5 must still be covered. Discarding
 // already-played history before .5 is legal; losing .5 itself is not.
 for(const edit of [(s:typeof before)=>{s.segments=[];},s=>{s.segments[0].startMs=.6;},s=>{s.segments[0].endValue=2;},s=>{s.delayMs=3;},s=>{s.timeMs=NaN;}]){
  const bad=json(before);edit(bad);assert.throws(()=>b.importCheckpoint(bad));assert.deepEqual(b.exportCheckpoint(),before);
 }
 for(const dt of [-1,NaN,Infinity]){assert.throws(()=>b.append(dt,1));assert.deepEqual(b.exportCheckpoint(),before);}
 b.append(0,1);assert.deepEqual(b.exportCheckpoint(),before);
});

test('pruned delay history rejects unsupported past readout instead of fabricating silence',()=>{
 const line=new PhysicalSignalDelay(1);line.append(1,1);line.append(1,0);line.append(1,.5);
 assert.throws(()=>line.sampleAt(1.5),/predates retained history/);
 assert.equal(line.sampleAt(3),.5);
});

test('regional Cortex->Thalamus cannot transmit before its declared 6ms delay',()=>{
 const g=new DistributedConnectomeArchitecture();
 g.step(.02,{Cortex:1},1,0);assert.equal(g.getState().projections['Cortex->Thalamus#0'].excitation,0);
 g.step(5.98,{Cortex:1},1,0);assert.equal(g.getState().projections['Cortex->Thalamus#0'].excitation,0);
 g.step(.2,{Cortex:1},1,0);assert.ok(g.getState().projections['Cortex->Thalamus#0'].excitation>0);
 assert.ok(g.getState().regions.Thalamus.activity>0);
});

test('regional stepping is bounded, zero-time freezes learning, and getters preserve observed metrics',()=>{
 const g=new DistributedConnectomeArchitecture();const result=g.step(12,{Cortex:1});
 assert.deepEqual(g.getState(),result);const before=g.exportCheckpoint();
 assert.deepEqual(g.step(0,{Cortex:0}),before.state);assert.deepEqual(g.exportCheckpoint(),before);
 for(const dt of [-1,NaN,Infinity,101]){assert.throws(()=>g.step(dt,{}));assert.deepEqual(g.exportCheckpoint(),before);}
 assert.throws(()=>g.step(.1,{Unknown:1}));assert.throws(()=>g.step(.1,{Cortex:NaN}));assert.deepEqual(g.exportCheckpoint(),before);
});

test('regional delay/learning histories survive fresh-owner JSON continuation and late corruption is atomic',()=>{
 const a=new DistributedConnectomeArchitecture(),b=new DistributedConnectomeArchitecture();
 a.step(8,{Cortex:1,Brainstem:.3});const cp=json(a.exportCheckpoint());b.importCheckpoint(cp);
 for(let i=0;i<30;i++)assert.deepEqual(a.step(.05,{Cortex:.2}),b.step(.05,{Cortex:.2}));
 const before=b.exportCheckpoint(),bad=json(cp);bad.histories.at(-1)!.checkpoint.segments[0].startValue=99;
 assert.throws(()=>b.importCheckpoint(bad));assert.deepEqual(b.exportCheckpoint(),before);
 const mismatch=json(cp);mismatch.state.projections['Cortex->Thalamus#0'].delayMs=0;
 assert.throws(()=>b.importCheckpoint(mismatch));assert.deepEqual(b.exportCheckpoint(),before);
 const clock=json(cp);clock.histories.at(-1)!.checkpoint.timeMs+=1;assert.throws(()=>b.importCheckpoint(clock));
});

test('regional refinement converges, and reset restores initial weights, metrics and queues',()=>{
 const run=(dt:number)=>{const g=new DistributedConnectomeArchitecture();for(let i=0;i<Math.round(30/dt);i++)g.step(dt,{Cortex:1});return g;};
 const coarse=run(.1),fine=run(.05),reference=run(.025);
 const error=(a:DistributedConnectomeArchitecture,b:DistributedConnectomeArchitecture)=>Object.keys(a.getState().regions).reduce((sum,id)=>sum+Math.abs(a.getState().regions[id].activity-b.getState().regions[id].activity),0);
 assert.ok(error(fine,reference)<error(coarse,reference));assert.ok(error(coarse,reference)<.005);
 coarse.reset();assert.deepEqual(coarse.exportCheckpoint(),new DistributedConnectomeArchitecture().exportCheckpoint());
 assert.deepEqual(coarse.step(.2,{Cortex:1}),new DistributedConnectomeArchitecture().step(.2,{Cortex:1}));
});

test('bAP onset is physical-time based across subdivisions and explicit delay configurations',()=>{
 for(const delay of [.3,.6])for(const dt of [.02,.01,.005]){
  const a=new DendriticArbor({bapDelayMs:delay});let arrival:number|undefined;
  for(let i=0;i<Math.ceil((delay+.1)/dt);i++){
   const s=a.step(dt,i*dt<.04?30:-65);
   if(s.delayedBapIntensity>0&&arrival===undefined)arrival=s.timeMs;
   if(s.timeMs<delay-1e-10)assert.equal(s.delayedBapIntensity,0);
  }
  assert.ok(arrival!==undefined&&arrival>=delay-1e-10&&arrival<=delay+2*dt+1e-9,`${delay}/${dt}/${arrival}`);
 }
});

test('timed dendritic queues reject ambiguous legacy state and incompatible delay without partial restore',()=>{
 const a=new DendriticArbor(),b=new DendriticArbor();a.step(.1,30);const cp=json(a.exportCheckpoint());b.importCheckpoint(cp);
 assert.deepEqual(a.step(.3,-65),b.step(.3,-65));
 const before=b.exportCheckpoint(),legacy={schema:'oi.dendritic-arbor.v1',bapDelayBuffer:[0,1,1]};
 assert.throws(()=>b.importCheckpoint(legacy),/explicit migration/);assert.deepEqual(b.exportCheckpoint(),before);
 assert.throws(()=>new DendriticArbor({bapDelayMs:.6}).importCheckpoint(cp));
 const bad=json(cp);bad.bapDelay.timeMs+=.01;assert.throws(()=>b.importCheckpoint(bad));assert.deepEqual(b.exportCheckpoint(),before);
 b.reset();assert.deepEqual(b.exportCheckpoint(),new DendriticArbor().exportCheckpoint());
});

test('dendritic integration remains finite and converges under time refinement',()=>{
 const run=(dt:number)=>{const a=new DendriticArbor();for(let i=0;i<Math.round(2/dt);i++)a.step(dt,i*dt<.04?20:-65,2,4);return a.getState();};
 const a=run(.02),b=run(.01),r=run(.005);
 const error=(s:typeof a)=>Math.abs(s.basalVoltageMv-r.basalVoltageMv)+Math.abs(s.trunkVoltageMv-r.trunkVoltageMv)+Math.abs(s.tuftVoltageMv-r.tuftVoltageMv);
 assert.ok(error(b)<error(a));assert.ok(error(a)<.05);
});

function pair(){const c=new NeuralCircuit();c.addNeuron('a',false);c.addNeuron('b');return c;}
test('multiple chemical contacts never overwrite owners and implicit duplicates fail before mutation',()=>{
 const c=pair(),basal=c.connect('a','b','Inhibitory',.5,'basal',undefined,undefined,1,'source/1'),tuft=c.connect('a','b','Inhibitory',.5,'tuft',undefined,undefined,1,'source/2');
 assert.notEqual(basal.id,tuft.id);assert.notEqual(basal.synapse,tuft.synapse);assert.notEqual(basal.axon,tuft.axon);
 const before=c.exportSynapticCheckpoint();assert.equal(before.connections.length,2);
 assert.throws(()=>c.connect('a','b','Inhibitory',.5,'basal',undefined,undefined,1,'source/1'));assert.deepEqual(c.exportSynapticCheckpoint(),before);
 const legacy=pair();legacy.connect('a','b');assert.throws(()=>legacy.connect('a','b'));assert.ok(legacy.getConnection('a->b'));
 c.reset();assert.deepEqual(c.getMicroglia().getTrackedSynapses().map(x=>x.id).sort(),[basal.id,tuft.id].sort());
});

test('actual circuit routes contacts to basal/tuft in pA and does not relabel soma injection as tuft current',()=>{
 const c=pair();
 for(const [branch,label] of [['basal','one'],['tuft','two']] as const){
  const conn=c.connect('a','b','Inhibitory',.5,branch,undefined,undefined,1,label),step=conn.synapse.step.bind(conn.synapse);
  // Controlled current-source fixture at the synapse boundary, not human data.
  conn.synapse.step=(...args)=>({...step(...args),synapticCurrentNa:.001,cleftTransmitterMm:0,releasedMolecules:0});
 }
 const arbor=c.getArbor('b')!,step=arbor.step.bind(arbor);let observed=[0,0],soma=0;
 arbor.step=(dt,v,basal=0,tuft=0)=>{observed=[basal,tuft];return step(dt,v,basal,tuft);};
 const neuron=c.getNeuron('b')!,inject=neuron.injectCurrent.bind(neuron);
 neuron.injectCurrent=current=>{soma=current;inject(current);};
 c.step(.01,new Map([['b',.2]]));
 assert.ok(observed[0]<0&&observed[1]<0);assert.ok(Math.abs(observed[0]-observed[1])<1e-12);
 assert.ok(Math.abs((soma-.2)*1000-observed[0]-observed[1])<1e-10);
});

test('actual dendritic boundary uses start-of-interval soma voltage, not a future spike',()=>{
 const c=new NeuralCircuit(),n=c.addNeuron('n'),before=n.getState().membranePotentialMv;
 const arbor=c.getArbor('n')!,step=arbor.step.bind(arbor);let held:number|undefined;
 arbor.step=(dt,v,basal=0,tuft=0)=>{held=v;return step(dt,v,basal,tuft);};
 c.step(.01,new Map([['n',.2]]));assert.equal(held,before);
 assert.notEqual(n.getState().membranePotentialMv,before);
});

const profile=():CorticalSubstrate=>({schema:'oi.cortical-substrate.v1',id:'multi-contact-synthetic',revision:'1',source:{dataset:'synthetic',species:'model',region:'test',tissueContext:'no human measurement'},allowModelAssumptions:true,
 neurons:['a','b'].map((id,i)=>({id,sourceCellId:String(i),excitatory:i===1,subtype:i===1?'Pyramidal':'PVInterneuron',membrane:{activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false,passiveParameters:{capacitanceNf:1,leakConductanceUs:.03,restingPotentialMv:-65}},evidence:{kind:'model-assumption',source:'test',conditions:'passive control'}})),
 connections:['basal','tuft'].map((targetCompartment,i)=>({sourceId:'a',targetId:'b',sourceSynapseId:`synapse-${i}`,type:'Inhibitory',weight:.3,targetCompartment:targetCompartment as 'basal'|'tuft',axon:{numNodes:1,internodesPerNode:0,spatialSubdivisions:1},synapse:{},evidence:{kind:'model-assumption',source:'test',conditions:'not a measured human contact'}}))});
test('source-bound profile creates both contacts and checkpoint identity rejects swapping or losing one',()=>{
 const p=profile();validateCorticalSubstrate(p);const a=new OrganicBrain({corticalSubstrate:p}),b=new OrganicBrain({corticalSubstrate:p});
 const cp=a.getNeocortex().exportSynapticCheckpoint();assert.equal(cp.connections.length,2);
 assert.ok(a.getNeocortex().getConnection(chemicalContactIdentity('a','b','synapse-0')));
 b.getNeocortex().importSynapticCheckpoint(json(cp));assert.deepEqual(b.getNeocortex().exportSynapticCheckpoint(),cp);
 const wrong=json(cp);wrong.connections.reverse();assert.throws(()=>b.getNeocortex().importSynapticCheckpoint(wrong));assert.deepEqual(b.getNeocortex().exportSynapticCheckpoint(),cp);
 p.connections[1].sourceSynapseId=p.connections[0].sourceSynapseId;assert.throws(()=>validateCorticalSubstrate(p));
 const propagation=a.getNeocortex().exportPropagationCheckpoint();assert.equal(propagation.axons.length,2);
});

test('typed afferents replace fixed sensory fixtures without cross-modality peripheral activation',()=>{
 for(const [port,expected] of [['Visual_Afferent','visual'],['Auditory_Afferent','auditory'],['Somatosensory_Afferent','somatic']] as const){
  const c=new NeuralCircuit(),s=c.step(.01,new Map([[port,10]]));
  assert.equal(s.visualSensory.photoreceptorDrive>0,expected==='visual');
  assert.equal(s.auditorySensory.cochlearDrive>0,expected==='auditory');
  assert.equal(s.somatosensory.peripheralReceptorDrive>0,expected==='somatic');
 }
 const c=new NeuralCircuit();c.addNeuron('a');const s=c.step(.01,new Map([['a',1]]));
 assert.equal(s.visualSensory.photoreceptorDrive,0);assert.equal(s.auditorySensory.cochlearDrive,0);assert.equal(s.somatosensory.peripheralReceptorDrive,0);
});

test('whole-brain first-order relay inputs no longer infer all modalities from arbitrary current',()=>{
 function capture(inputs:Map<string,number>){
  const b=new OrganicBrain(),thalamus=b.getThalamus(),step=thalamus.step.bind(thalamus);let observed:ThalamusInput|undefined;
  thalamus.step=i=>{observed={...i};return step(i);};b.step(.01,inputs);return observed!;
 }
 const baseline=capture(new Map()),audio=capture(new Map([['Auditory_Afferent',10]])),direct=capture(new Map([['Sensory_A1',10]]));
 assert.equal(audio.visualDrive,baseline.visualDrive);assert.equal(audio.somatosensoryDrive,baseline.somatosensoryDrive);assert.ok(audio.auditoryDrive!>baseline.auditoryDrive!);
 for(const key of ['visualDrive','auditoryDrive','somatosensoryDrive'] as const)assert.equal(direct[key],baseline[key]);
});

test('controller advances the real regional delay owner, and reset clears its pending signal',()=>{
 const b=new OrganicBrain();b.step(.2,new Map([['Auditory_Afferent',5]]));
 assert.ok(b.getDistributedConnectome().exportCheckpoint().histories.some(h=>h.checkpoint.segments.length>0));
 b.reset();assert.deepEqual(b.getDistributedConnectome().exportCheckpoint(),new DistributedConnectomeArchitecture().exportCheckpoint());
});

test('a fresh Node process resumes pending regional and dendritic signals from the actual checkpoint',()=>{
 const graph=new DistributedConnectomeArchitecture(),dendrite=new DendriticArbor();
 graph.step(4,{Cortex:1});dendrite.step(.1,30);
 const checkpoint={graph:graph.exportCheckpoint(),dendrite:dendrite.exportCheckpoint()};
 graph.step(.1,{Cortex:.4});dendrite.step(.1,-65);
 const expected={graph:graph.exportCheckpoint(),dendrite:dendrite.exportCheckpoint()};
 const script=`import {readFileSync} from 'node:fs';
 import {DistributedConnectomeArchitecture} from './src/biophysics/DistributedConnectomeArchitecture.ts';
 import {DendriticArbor} from './src/biophysics/DendriticArbor.ts';
 const cp=JSON.parse(readFileSync(0,'utf8')),g=new DistributedConnectomeArchitecture(),d=new DendriticArbor();
 g.importCheckpoint(cp.graph);d.importCheckpoint(cp.dendrite);g.step(.1,{Cortex:.4});d.step(.1,-65);
 console.log(JSON.stringify({graph:g.exportCheckpoint(),dendrite:d.exportCheckpoint()}));`;
 const child=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',script],{cwd:fileURLToPath(new URL('../../../',import.meta.url)),input:JSON.stringify(checkpoint),encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024,windowsHide:true});
 assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),expected);
});
