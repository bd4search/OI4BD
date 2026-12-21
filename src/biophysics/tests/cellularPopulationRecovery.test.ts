import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {AstrocytePopulationEngine} from '../AstrocytePopulationEngine';
import {GlialMyelinPopulationEngine} from '../GlialMyelinPopulationEngine';
import {MicrogliaPopulationEngine} from '../MicrogliaPopulationEngine';
import {NeuronPopulationEngine} from '../NeuronPopulationEngine';
import {CellularPopulationIntegrationEngine} from '../CellularPopulationIntegrationEngine';
import {NeuralCircuit101to104} from '../NeuralCircuit101to104';
import {OrganicBrain} from '../OrganicBrain';
import {CellMembrane} from '../CellMembrane';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const json=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Cellular population recovery mismatch');
const astroInput=(dtMs:number)=>({dtMs,neuronalActivity:.8,glutamateLoad:.5,metabolicDemand:.6});
const myelinInput=(dtMs:number)=>({dtMs,axonalActivity:.7,metabolicReserve:.6,repairSignal:.8});
const microInput=(dtMs:number,currentTimeMs=1,synapticActivity=.7)=>({dtMs,currentTimeMs,synapticActivity,debrisLoad:2,inflammation:.3});
const neuronInput=(dtMs:number)=>({dtMs,excitatoryDrive:.8,inhibitoryDrive:.3,metabolicSupport:.8});
const integrationSignals={
  neuron:new NeuronPopulationEngine(1,1).step(neuronInput(.1)),
  astrocyte:new AstrocytePopulationEngine(2).step(astroInput(.1)),
  oligodendrocyte:new GlialMyelinPopulationEngine(2).step(myelinInput(.1)),
  microglia:new MicrogliaPopulationEngine(2,2).step(microInput(.1)),
  metabolicReserve:.6,networkIntegration:.4,
};
const cases=[
  {create:()=>new AstrocytePopulationEngine(2),input:astroInput},
  {create:()=>new GlialMyelinPopulationEngine(2),input:myelinInput},
  {create:()=>new MicrogliaPopulationEngine(2,2),input:microInput},
  {create:()=>new NeuronPopulationEngine(1,1),input:neuronInput},
  {create:()=>new CellularPopulationIntegrationEngine(),input:(dtMs:number)=>({...integrationSignals,dtMs})},
];
for(const {create,input} of cases){
  test(create().constructor.name+': JSON continuation preserves actual cells, histories and reset',()=>{
    const a=create(),b=create();b.importCheckpoint(json(a.exportCheckpoint()));
    for(let i=0;i<12;i++)a.step(input(.1) as any);
    b.importCheckpoint(json(a.exportCheckpoint()));equal(a.exportCheckpoint(),b.exportCheckpoint());
    for(let i=0;i<20;i++)equal(a.step(input([0,.02,.07][i%3]) as any),b.step(input([0,.02,.07][i%3]) as any));
    b.reset();equal(b.exportCheckpoint(),create().exportCheckpoint());
  });
  test(create().constructor.name+': strict schema/clock/shape guards and detached ownership',()=>{
    const a=create();a.step(input(.1) as any);const before=a.exportCheckpoint();
    for(const mutate of [(cp:any)=>{cp.schema='future';},(cp:any)=>{cp.extra=1;},(cp:any)=>{cp.timeMs=-1;},
      (cp:any)=>{cp.timeMs=NaN;},(cp:any)=>{delete cp.timeMs;},
      (cp:any)=>{if(cp.cells)cp.cells[0].extra=1;else cp.state.extra=1;}]){
      const bad=json(before);mutate(bad);assert.throws(()=>a.importCheckpoint(bad));equal(a.exportCheckpoint(),before);
    }
    const cp:any=json(before);a.importCheckpoint(cp);cp.timeMs=999;
    if(cp.cells)cp.cells[0].id='foreign';else cp.state.neuronDrive=99;
    equal(a.exportCheckpoint(),before);
  });
}

test('population topology binds exact cell counts, ordering, identities and E/I roles',()=>{
  for(const create of [()=>new AstrocytePopulationEngine(2),()=>new GlialMyelinPopulationEngine(2),
    ()=>new MicrogliaPopulationEngine(2,2),()=>new NeuronPopulationEngine(1,1)]){
    const a=create(),before=a.exportCheckpoint();
    for(const mutate of [(cp:any)=>{cp.cells.pop();},(cp:any)=>{cp.cells.reverse();},(cp:any)=>{cp.cells[1].id=cp.cells[0].id;},
      (cp:any)=>{cp.cells[0].id='foreign';},(cp:any)=>{cp.cells.push(cp.cells[0]);}]){
      const bad=json(before);mutate(bad);assert.throws(()=>a.importCheckpoint(bad));equal(a.exportCheckpoint(),before);
    }
  }
  const neurons=new NeuronPopulationEngine(1,1),cp=neurons.exportCheckpoint();
  cp.cells[0].checkpoint.identity.excitatory=false;assert.throws(()=>neurons.importCheckpoint(cp));
  assert.throws(()=>new NeuronPopulationEngine(2,0).importCheckpoint(new NeuronPopulationEngine(1,1).exportCheckpoint()));
});

test('child configuration and late-child errors reject before earlier cell imports',()=>{
  for(const [create,mutate] of [
    [()=>new AstrocytePopulationEngine(2),(cp:any)=>{cp.cells[0].checkpoint.state.extracellularKMm=8;cp.cells[1].checkpoint.config.bufferingRatePerSec=99;}],
    [()=>new GlialMyelinPopulationEngine(2),(cp:any)=>{cp.cells[1].checkpoint.config.targetVelocityMps=99;}],
    [()=>new MicrogliaPopulationEngine(2,2),(cp:any)=>{cp.cells[0].checkpoint.metabolicDebrisUnits=8;cp.cells[1].checkpoint.config.silenceThresholdMs=99;}],
    [()=>new NeuronPopulationEngine(1,1),(cp:any)=>{cp.cells[0].checkpoint.activity=.9;cp.cells[1].checkpoint.activity=2;}],
  ] as const){
    const a=create(),before=a.exportCheckpoint(),bad=json(before);mutate(bad);
    assert.throws(()=>a.importCheckpoint(bad));equal(a.exportCheckpoint(),before);
  }
});

test('pending microglial pruning tags and debris clearance continue, without re-registering/resetting cells',()=>{
  const a=new MicrogliaPopulationEngine(2,2),b=new MicrogliaPopulationEngine(2,2);
  a.step(microInput(.1,151,0));a.step(microInput(.1,152,0));
  const cp=json(a.exportCheckpoint());assert.equal(cp.cells[0].checkpoint.trackedSynapses[0].complementTagCount,2);
  b.importCheckpoint(cp);const nextA=a.step(microInput(.1,153,0)),nextB=b.step(microInput(.1,153,0));
  equal(nextA,nextB);assert.equal(nextB.totalPrunedSynapses,4);
  assert.equal(nextB.cells.M0.state,'Active_Phagocytic');
  equal(a.step(microInput(.1,154,1)),b.step(microInput(.1,154,1)));
  b.reset();equal(b.exportCheckpoint(),new MicrogliaPopulationEngine(2,2).exportCheckpoint());
});

test('population registration registry rejects foreign, duplicate, omitted or reordered microglial records',()=>{
  const a=new MicrogliaPopulationEngine(2,2),before=a.exportCheckpoint();
  for(const mutate of [(cp:any)=>{cp.registrations[0].synapseIds[0]='foreign';},
    (cp:any)=>{cp.cells[0].checkpoint.trackedSynapses[0].id='foreign';},
    (cp:any)=>{cp.cells[0].checkpoint.trackedSynapses.pop();},
    (cp:any)=>{cp.cells[0].checkpoint.trackedSynapses.reverse();},
    (cp:any)=>{cp.cells[0].checkpoint.trackedSynapses[1].id=cp.cells[0].checkpoint.trackedSynapses[0].id;}]){
    const bad=json(before);mutate(bad);assert.throws(()=>a.importCheckpoint(bad));equal(a.exportCheckpoint(),before);
  }
  assert.throws(()=>new MicrogliaPopulationEngine(2,3).importCheckpoint(before));
});

test('standalone microglial currentTime is an external timebase; joint circuit refuses future activity',()=>{
  const a=new MicrogliaPopulationEngine(1,1),b=new MicrogliaPopulationEngine(1,1);
  a.step(microInput(.1,500,1));b.importCheckpoint(json(a.exportCheckpoint()));
  equal(a.step(microInput(.1,501,1)),b.step(microInput(.1,501,1)));
  const c=new NeuralCircuit101to104();c.step(.1);const before=c.exportCellularPopulationCheckpoint(),bad=json(before);
  bad.microglia.cells[0].checkpoint.trackedSynapses[0].lastActiveTimeMs=500;
  assert.throws(()=>c.importCellularPopulationCheckpoint(bad),/ahead/);equal(c.exportCellularPopulationCheckpoint(),before);
});

test('restored astrocytic potassium affects next extracellular homeostasis, and no phantom lactate is added',()=>{
  const low=new AstrocytePopulationEngine(1),high=new AstrocytePopulationEngine(1),cp=high.exportCheckpoint();
  cp.cells[0].checkpoint.state.extracellularKMm=8;high.importCheckpoint(cp);
  const x=low.step(astroInput(.1)),y=high.step(astroInput(.1));
  assert.ok(y.meanExtracellularKMm>x.meanExtracellularKMm);assert.equal(y.totalLactateDelivered,0);
  const ix=new CellularPopulationIntegrationEngine().step({...integrationSignals,dtMs:.1,astrocyte:x});
  const iy=new CellularPopulationIntegrationEngine().step({...integrationSignals,dtMs:.1,astrocyte:y});
  assert.ok(iy.extracellularHomeostasis<ix.extracellularHomeostasis);
});

test('restored neuron activity memory and myelin fraction causally affect their next actual outputs',()=>{
  const a=new NeuronPopulationEngine(1,0),b=new NeuronPopulationEngine(1,0),cp=b.exportCheckpoint();
  cp.cells[0].checkpoint.activity=.9;b.importCheckpoint(cp);
  assert.ok(b.step(neuronInput(.01)).populationActivity>a.step(neuronInput(.01)).populationActivity);
  const low=new GlialMyelinPopulationEngine(1),high=new GlialMyelinPopulationEngine(1);
  high.step(myelinInput(10));const copy=new GlialMyelinPopulationEngine(1);copy.importCheckpoint(json(high.exportCheckpoint()));
  const next=copy.step(myelinInput(.1));equal(next,high.step(myelinInput(.1)));
  assert.ok(next.meanConductionVelocityMps>low.step(myelinInput(.1)).meanConductionVelocityMps);
});

test('neuron subcellular clocks and integration duplicate clock cannot contradict population time',()=>{
  const a=new NeuronPopulationEngine(1,1),before=a.exportCheckpoint(),bad=json(before);
  bad.timeMs=1;assert.throws(()=>a.importCheckpoint(bad),/clock/);equal(a.exportCheckpoint(),before);
  const b=new CellularPopulationIntegrationEngine(),cp=b.exportCheckpoint();cp.state.timeMs=1;
  assert.throws(()=>b.importCheckpoint(cp),/clock/);
});

test('joint population transaction repairs local clock drift but rejects inconsistent source clocks atomically',()=>{
  const c=new NeuralCircuit101to104();c.step(.1);const before=json(c.exportCellularPopulationCheckpoint());
  c.getAstrocytePopulation().step(astroInput(.02));c.getNeuronPopulation().step(neuronInput(.02));
  c.importCellularPopulationCheckpoint(before);equal(json(c.exportCellularPopulationCheckpoint()),before);
  for(const mutate of [(cp:any)=>{cp.myelin.timeMs+=1;},(cp:any)=>{cp.anchorTimeMs+=1;},
    (cp:any)=>{cp.wholeCircuitContinuation=true;},(cp:any)=>{cp.extra=1;},
    (cp:any)=>{cp.astrocytes.cells[0].checkpoint.state.extracellularKMm=8;cp.integration.state.populationHealth=2;}]){
    const bad=json(before);mutate(bad);assert.throws(()=>c.importCellularPopulationCheckpoint(bad));
    equal(json(c.exportCellularPopulationCheckpoint()),before);
  }
});

test('selected v6 restores population cells and rejects late cell errors before any other owner changes',()=>{
  const b=new OrganicBrain();b.step(.1);const before=json(b.captureSelectedPhysicalCheckpoint());
  assert.equal(before.schema,'oi.selected-physical-owners.v10');
  assert.equal(before.cellularPopulations.neurons.cells.length,16);
  b.getNeocortex().getMicrogliaPopulation().step(microInput(.1,.1,1));
  b.restoreSelectedPhysicalCheckpoint(before);equal(json(b.captureSelectedPhysicalCheckpoint()),before);
  const bad=json(before);bad.fluidSupport.controller.csf.state.electrolyteSinkCapacity=40;
  bad.cellularPopulations.integration.state.populationHealth=2;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(bad));equal(json(b.captureSelectedPhysicalCheckpoint()),before);
  const old:any=json(before);old.schema='oi.selected-physical-owners.v5';delete old.cellularPopulations;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(old),/explicit migration/);
  assert.throws(()=>new OrganicBrain().restoreSelectedPhysicalCheckpoint(before),/anchor/);
});

test('owner manifest covers all five actual population roots without claiming global recovery',()=>{
  const m=new OrganicBrain().getNeocortex().getRecoveryOwnerManifest();
  for(const id of ['neuronPopulationEngine','astrocytes','oligodendrocytePopulationEngine','microgliaPopulationEngine','integration']){
    const row=m.fields.find(r=>r.id===id)!;assert.equal(row.coverage,'cellular-population-owners');
    assert.ok(row.checkpointApi.export&&row.checkpointApi.validate&&row.checkpointApi.import);
  }
  assert.equal(m.wholeCircuitContinuation,false);assert.ok(m.uncoveredFieldIds.includes('cognitiveWorkspace'));
});

for(const activeChannelsEnabled of [true,false])test('membrane reset synchronizes ion-reversal caches: active='+activeChannelsEnabled,()=>{
  const config={activeChannelsEnabled},a=new CellMembrane(config),b=new CellMembrane(config);
  for(let i=0;i<20;i++){a.injectCurrent(1);a.step(.02);}
  a.reset();equal(a.exportCheckpoint(),b.exportCheckpoint());
  equal(a.step(0),b.step(0));a.injectCurrent(.4);b.injectCurrent(.4);
  for(let i=0;i<10;i++)equal(a.step(.02),b.step(.02));
  const previousVm=a.getState().membranePotentialMv;a.reset(false);
  assert.equal(a.getState().membranePotentialMv,previousVm);
  const cp=a.exportCheckpoint(),baseline=new CellMembrane(config).exportCheckpoint();
  for(const key of ['eNa','eK','eCa','eCl'] as const)assert.equal(cp.runtime[key],baseline.runtime[key]);
});

test('empty populations retain actual zero-cell topology without fabricated defaults',()=>{
  for(const create of [()=>new AstrocytePopulationEngine(0),()=>new GlialMyelinPopulationEngine(0),
    ()=>new MicrogliaPopulationEngine(0,0),()=>new NeuronPopulationEngine(0,0)]){
    const a=create(),b=create(),cp=json(a.exportCheckpoint());
    b.importCheckpoint(cp);equal(b.exportCheckpoint(),cp);assert.equal(cp.cells.length,0);
    const bad:any=json(cp);bad.cells.push({id:'fabricated',checkpoint:{}});
    assert.throws(()=>b.importCheckpoint(bad));equal(b.exportCheckpoint(),cp);
  }
});

test('a fresh Node process resumes all five supported populations with the same next controlled inputs',()=>{
  const owners=cases.map(({create,input})=>{
    const owner=create();for(let i=0;i<3;i++)owner.step(input(.1) as any);
    return {owner,input:input(.02)};
  });
  const saved=owners.map(({owner,input})=>({checkpoint:json(owner.exportCheckpoint()),input}));
  const expected=owners.map(({owner,input})=>owner.step(input as any));
  const modules=['AstrocytePopulationEngine','GlialMyelinPopulationEngine','MicrogliaPopulationEngine','NeuronPopulationEngine','CellularPopulationIntegrationEngine'];
  const code=`import fs from 'node:fs';
    ${modules.map(name=>'import {'+name+'} from '+JSON.stringify(new URL('../'+name+'.ts',import.meta.url).href)+';').join('\n')}
    const saved=JSON.parse(fs.readFileSync(0,'utf8'));
    const owners=[new AstrocytePopulationEngine(2),new GlialMyelinPopulationEngine(2),new MicrogliaPopulationEngine(2,2),
      new NeuronPopulationEngine(1,1),new CellularPopulationIntegrationEngine()];
    const result=owners.map((o,i)=>{o.importCheckpoint(saved[i].checkpoint);return o.step(saved[i].input);});
    process.stdout.write(JSON.stringify(result));`;
  const child=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],{
    cwd:fileURLToPath(new URL('../../../',import.meta.url)),input:JSON.stringify(saved),encoding:'utf8',timeout:20000,maxBuffer:4*1024*1024});
  assert.equal(child.status,0,child.stderr||String(child.error));equal(JSON.parse(child.stdout),json(expected));
});
