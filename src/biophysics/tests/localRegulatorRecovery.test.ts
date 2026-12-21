import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {DendriticComputationEngine} from '../DendriticComputationEngine';
import {AxonInitialSegmentEngine} from '../AxonInitialSegmentEngine';
import {Oligodendrocyte} from '../Oligodendrocyte';
import {Microglia} from '../Microglia';
import {ComplementSynapseSurveillance} from '../ComplementSynapseSurveillance';
import {GlialMetabolicInteractionEngine} from '../GlialMetabolicInteractionEngine';
import {NeuralCircuit} from '../NeuralCircuit';
import {OrganicBrain} from '../OrganicBrain';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Local regulator state mismatch');
const dendriticDrive=(dtMs:number,amplitudePa=60)=>[
  {branch:'basal' as const,amplitudePa,dtMs,glutamateFraction:1,bAPFraction:.8},
  {branch:'tuft' as const,amplitudePa,dtMs,glutamateFraction:1,bAPFraction:.8}];
function circuit(){const c=new NeuralCircuit();c.addNeuron('a');c.addNeuron('b');c.connect('a','b');return c;}

test('dendritic plateau and all actual retained variables continue after JSON restore',()=>{
  const a=new DendriticComputationEngine(),b=new DendriticComputationEngine();
  for(let i=0;i<10;i++)a.step(dendriticDrive(.1));assert.ok(a.getState().calciumPlateau>0);
  b.importCheckpoint(json(a.exportCheckpoint()));
  for(let i=0;i<50;i++)equal(a.step(dendriticDrive(.02,i%3?10:60)),b.step(dendriticDrive(.02,i%3?10:60)));
  equal(a.exportCheckpoint(),b.exportCheckpoint());
  b.reset();equal(b.exportCheckpoint(),new DendriticComputationEngine().exportCheckpoint());
});

test('AIS restores the hidden fractional refractory interval, not just its boolean report',()=>{
  const a=new AxonInitialSegmentEngine(),b=new AxonInitialSegmentEngine();
  a.step(20,.1);a.step(-65,.37);const cp=json(a.exportCheckpoint());
  assert.ok(cp.runtime.refractoryRemainingMs>1&&cp.runtime.refractoryRemainingMs<2);
  b.importCheckpoint(cp);
  for(let i=0;i<50;i++)equal(a.step(i%3?20:-65,.07,1.2),b.step(i%3?20:-65,.07,1.2));
  equal(a.exportCheckpoint(),b.exportCheckpoint());b.reset();equal(b.exportCheckpoint(),new AxonInitialSegmentEngine().exportCheckpoint());
});

test('oligodendrocyte restores myelin/support state including reset and zero-step producer shapes',()=>{
  const a=new Oligodendrocyte(),b=new Oligodendrocyte();
  b.importCheckpoint(json(a.exportCheckpoint()));a.step(0,0,0);b.importCheckpoint(json(a.exportCheckpoint()));
  for(let i=0;i<12;i++)a.step(3,i%2,.6);b.importCheckpoint(json(a.exportCheckpoint()));
  for(let i=0;i<40;i++)equal(a.step(.2,i%2,i%3/2),b.step(.2,i%2,i%3/2));
  b.reset();equal(b.exportCheckpoint(),new Oligodendrocyte().exportCheckpoint());
});

test('glial metabolic state preserves concentrations above one without relabeling them as fractions',()=>{
  const a=new GlialMetabolicInteractionEngine(),b=new GlialMetabolicInteractionEngine();
  const input={dtMs:1,spikeRateHz:35,atpPercentage:70,astrocyteLactateSupport:.4,oligodendrocyteSupport:.3,glutamateMm:2,extracellularKMm:4.5};
  a.step(input);b.importCheckpoint(json(a.exportCheckpoint()));equal(a.getState(),b.getState());
  assert.equal(b.getState().extracellularPotassium,4.5);
  equal(a.step({...input,dtMs:0}),b.step({...input,dtMs:0}));
  b.reset();equal(b.exportCheckpoint(),new GlialMetabolicInteractionEngine().exportCheckpoint());
});

test('microglial ledger resumes exact pending pruning, active phenotype and debris clearance',()=>{
  const a=new Microglia({silenceThresholdMs:5}),b=new Microglia({silenceThresholdMs:5});
  a.registerSynapse('a');a.registerSynapse('b');a.recordSynapticActivity('b',5);a.depositDebris(10);
  a.step(6,.5);a.step(7,.5);assert.equal(a.exportCheckpoint().trackedSynapses[0].complementTagCount,2);
  b.importCheckpoint(json(a.exportCheckpoint()));equal(a.step(8,.5),b.step(8,.5));
  assert.equal(b.isSynapsePruned('a'),true);assert.equal(b.getState().state,'Active_Phagocytic');
  const active=json(b.exportCheckpoint()),fresh=new Microglia({silenceThresholdMs:5});fresh.importCheckpoint(active);
  for(let t=9;t<15;t++){equal(a.step(t,.2),b.step(t,.2));equal(a.getState(),b.getState());}
  assert.equal(fresh.isSynapsePruned('a'),true);fresh.reset();equal(fresh.exportCheckpoint(),new Microglia({silenceThresholdMs:5}).exportCheckpoint());
});

test('complement surveillance preserves sparse records and future update results',()=>{
  const a=new ComplementSynapseSurveillance(),b=new ComplementSynapseSurveillance();
  a.update('x',0,900);a.update('y',.8,300,.7);b.importCheckpoint(json(a.exportCheckpoint()));
  equal(a.get('x'),b.get('x'));equal(a.update('y',.1,700,.2),b.update('y',.1,700,.2));
  b.reset();equal(b.exportCheckpoint(),new ComplementSynapseSurveillance().exportCheckpoint());
});

const malformedCases=[
  {name:'dendritic',make:()=>new DendriticComputationEngine(),mutate:(cp:any)=>{cp.runtime.calciumPlateau=2;}},
  {name:'AIS',make:()=>new AxonInitialSegmentEngine(),mutate:(cp:any)=>{cp.runtime.refractoryRemainingMs=3;}},
  {name:'oligodendrocyte',make:()=>new Oligodendrocyte(),mutate:(cp:any)=>{cp.runtime.nodeSpacingUm=4;}},
  {name:'glial metabolism',make:()=>new GlialMetabolicInteractionEngine(),mutate:(cp:any)=>{cp.state.supportFraction=2;}},
  {name:'microglia',make:()=>{const o=new Microglia();o.registerSynapse('x');return o;},mutate:(cp:any)=>{cp.trackedSynapses[0].isPruned=true;}},
  {name:'complement',make:()=>{const o=new ComplementSynapseSurveillance();o.update('x',0,100);return o;},mutate:(cp:any)=>{cp.records[0].state.complementC3=1;}},
];
for(const entry of malformedCases)test(`${entry.name}: late malformed state cannot mutate owner; copies are detached`,()=>{
  const owner=entry.make(),before=owner.exportCheckpoint();owner.validateCheckpoint(json(before));equal(owner.exportCheckpoint(),before);
  const bad:any=json(before);entry.mutate(bad);assert.throws(()=>owner.importCheckpoint(bad));equal(owner.exportCheckpoint(),before);
  const extra:any=json(before);extra.unowned=0;assert.throws(()=>owner.importCheckpoint(extra));equal(owner.exportCheckpoint(),before);
  const alias:any=json(before);owner.importCheckpoint(alias);alias.schema='changed';equal(owner.exportCheckpoint(),before);
});

test('configuration mismatches do not partially mutate dendritic, AIS or myelin owners',()=>{
  const rows=[
    [new DendriticComputationEngine(),new DendriticComputationEngine({tauMs:30})],
    [new AxonInitialSegmentEngine(),new AxonInitialSegmentEngine({refractoryMs:3})],
    [new Oligodendrocyte(),new Oligodendrocyte({targetVelocityMps:80})],
    [new Microglia(),new Microglia({silenceThresholdMs:5})],
  ];
  for(const [a,b] of rows){const before=a.exportCheckpoint();assert.throws(()=>a.importCheckpoint(b.exportCheckpoint()));equal(a.exportCheckpoint(),before);}
});

test('circuit-local group binds all neuron maps and glial synapse identities before import',()=>{
  const c=circuit();c.step(.1);const before=c.exportLocalRegulatorCheckpoint();
  for(const change of [(cp:typeof before)=>{cp.dendriticComputations[0].id='foreign';},cp=>{cp.axonInitialSegments.pop();},
    cp=>{cp.oligodendrocytes[0].checkpoint.runtime.potassiumSupport=2;},
    cp=>{cp.microglia.trackedSynapses[0].id='foreign';},cp=>{cp.microglia.trackedSynapses[0].lastActiveTimeMs=1;},
    cp=>{cp.complement.records[0].id='foreign';},cp=>{cp.anchorTimeMs+=1;},cp=>{(cp as any).wholeCircuitContinuation=true;}]){
    const bad=json(before);change(bad);assert.throws(()=>c.importLocalRegulatorCheckpoint(bad));equal(c.exportLocalRegulatorCheckpoint(),before);
  }
  c.reset();assert.equal(c.exportLocalRegulatorCheckpoint().anchorTimeMs,0);c.importLocalRegulatorCheckpoint(json(c.exportLocalRegulatorCheckpoint()));
});

test('restored dendritic plateau changes the next actual membrane integration',()=>{
  const a=circuit(),b=circuit();a.step(.1);b.step(.1);const cp=json(b.exportLocalRegulatorCheckpoint());
  cp.dendriticComputations[0].checkpoint.runtime.calciumPlateau=1;b.importLocalRegulatorCheckpoint(cp);
  a.step(.01);b.step(.01);assert.notEqual(a.getNeuron('a')!.getState().membranePotential,b.getNeuron('a')!.getState().membranePotential);
});

test('restored AIS refractory state changes next actual initiation decision',()=>{
  const a=circuit(),b=circuit();a.step(.1);b.step(.1);const cp=json(b.exportLocalRegulatorCheckpoint());
  cp.axonInitialSegments[0].checkpoint.runtime.refractoryRemainingMs=2;cp.axonInitialSegments[0].checkpoint.runtime.lastSpike=true;
  cp.axonInitialSegments[0].checkpoint.runtime.thresholdShiftMv=1.5;a.importLocalRegulatorCheckpoint(cp);
  cp.axonInitialSegments[0].checkpoint.runtime.refractoryRemainingMs=0;cp.axonInitialSegments[0].checkpoint.runtime.lastSpike=false;
  b.importLocalRegulatorCheckpoint(cp);
  a.getNeuron('a')!.setMembranePotential(-20);b.getNeuron('a')!.setMembranePotential(-20);
  const x=a.step(.01),y=b.step(.01);assert.notEqual(x.axonInitialSegments.a.actionPotential,y.axonInitialSegments.a.actionPotential);
});

test('current selected bundle repairs local regulators, refuses incomplete v2, and rejects late invalid glia atomically',()=>{
  const brain=new OrganicBrain();brain.step(.1);const before=json(brain.captureSelectedPhysicalCheckpoint());
  assert.equal(before.schema,'oi.selected-physical-owners.v10');
  brain.getNeocortex().getDendriticComputation('Sensory_A1')!.step(dendriticDrive(.1));
  brain.restoreSelectedPhysicalCheckpoint(json(before));equal(brain.captureSelectedPhysicalCheckpoint(),before);
  const bad=json(before);bad.localRegulators.complement.records[0].state.complementC3=2;
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(bad));equal(brain.captureSelectedPhysicalCheckpoint(),before);
  const old:any=json(before);old.schema='oi.selected-physical-owners.v2';delete old.localRegulators;
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(old),/explicit migration/);
  equal(brain.captureSelectedPhysicalCheckpoint(),before);
});

test('inactive pruned axon retains its local clock while active axon clock mismatch is still rejected',()=>{
  const brain=new OrganicBrain();brain.step(.1);const cp=brain.captureSelectedPhysicalCheckpoint(),first=cp.localRegulators.microglia.trackedSynapses[0];
  // Explicit initial-state intervention, not a claim of naturally acquired pruning.
  first.isPruned=true;first.complementTagCount=3;brain.restoreSelectedPhysicalCheckpoint(cp);brain.step(.1);
  const saved=json(brain.captureSelectedPhysicalCheckpoint()),axon=saved.propagation.axons.find(row=>row.id===first.id)!;
  assert.ok(axon.checkpoint.timeMs<saved.anchorTimeMs);
  brain.restoreSelectedPhysicalCheckpoint(json(saved));equal(brain.captureSelectedPhysicalCheckpoint(),saved);
  const active=json(saved),edge=active.propagation.axons.find(row=>row.id!==first.id)!;edge.checkpoint.timeMs-=.01;
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(active));equal(brain.captureSelectedPhysicalCheckpoint(),saved);
  const protectedEdge=json(saved);protectedEdge.synapses.connections.find(row=>row.id===first.id)!.pnn[0].matrixDensity=1;
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(protectedEdge),/axon checkpoint clock/);
});
