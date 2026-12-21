import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {EpisodicMemoryDynamicsEngine} from '../EpisodicMemoryDynamicsEngine';
import {SleepCircadianRegulationEngine} from '../SleepCircadianRegulationEngine';
import {MemoryConsolidationReplayEngine} from '../MemoryConsolidationReplayEngine';
import {HippocampalCorticalIntegrationEngine} from '../HippocampalCorticalIntegrationEngine';
import {BiologicalMemorySubstrateEngine} from '../BiologicalMemorySubstrateEngine';
import {HippocampusCircuit} from '../HippocampusCircuit';
import {NeuralCircuit} from '../NeuralCircuit';
import {OrganicBrain} from '../OrganicBrain';
const json=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Memory region recovery mismatch');
const pattern=[1,1,0,0,1,0,0,0],cue=[1,0,0,0,1,0,0,0];
const episodic=(dtMs:number)=>({dtMs,sensoryContext:.8,hippocampalDrive:.7,corticalContext:.4,attention:.7,goalRelevance:.5,predictionError:.6,memoryTrace:.5});
const sleep=(dtMs:number)=>({dtMs,lightDrive:.2,activityLoad:.8,arousal:.1,attention:.1,metabolicStress:.4,sleepInitiationBias:.8});
const consolidation=(dtMs:number)=>({dtMs,sleepState:'NREM' as const,slowWaveActivity:.8,spindleDrive:.6,hippocampalDrive:.7,
  corticalContext:.5,episodicStrength:.8,memoryTrace:.6,plasticityGate:.5,neuromodulatorySupport:.7});
const routing=(dtMs:number)=>({dtMs,hippocampalActivity:.7,corticalActivity:.4,replayDrive:.8,attentionGate:.5,consolidationDrive:.6,sensoryContext:.8});
for(const {create,input} of [
  {create:()=>new EpisodicMemoryDynamicsEngine(),input:episodic},
  {create:()=>new SleepCircadianRegulationEngine(),input:sleep},
  {create:()=>new MemoryConsolidationReplayEngine(),input:consolidation},
  {create:()=>new HippocampalCorticalIntegrationEngine(),input:routing},
]){
  test(create().constructor.name+': driven JSON continuation and reset',()=>{
    const a=create(),b=create();b.importCheckpoint(json(a.exportCheckpoint()));
    for(let i=0;i<20;i++)a.step(input(.1) as any);
    b.importCheckpoint(json(a.exportCheckpoint()));equal(a.exportCheckpoint(),b.exportCheckpoint());
    for(let i=0;i<30;i++)equal(a.step(input([0,.02,.1][i%3]) as any),b.step(input([0,.02,.1][i%3]) as any));
    b.reset();equal(b.exportCheckpoint(),create().exportCheckpoint());
  });
  test(create().constructor.name+': strict detached state and malformed rejection',()=>{
    const a=create();a.step(input(1) as any);const before=a.exportCheckpoint();
    for(const mutate of [(cp:any)=>{cp.schema='future';},(cp:any)=>{cp.extra=1;},(cp:any)=>{cp.state.extra=1;},
      (cp:any)=>{delete cp.state[Object.keys(cp.state)[0]];},
      ...[-1,2,NaN,Infinity].map(value=>(cp:any)=>{const k=Object.keys(cp.state).find(k=>typeof cp.state[k]==='number')!;cp.state[k]=value;})]){
      const bad=json(before);mutate(bad);assert.throws(()=>a.importCheckpoint(bad));equal(a.exportCheckpoint(),before);
    }
    const cp:any=json(before);a.importCheckpoint(cp);cp.state[Object.keys(cp.state)[0]]=999;equal(a.exportCheckpoint(),before);
  });
}

test('sparse engram ledger retains capacity, insertion order, activity times and exact next updates',()=>{
  const a=new BiologicalMemorySubstrateEngine(3),b=new BiologicalMemorySubstrateEngine(3);
  a.encode('a',.8);a.step(3,false,.4);a.encode('b',.6);a.retrieve('a');a.encode('c',.4);
  b.importCheckpoint(json(a.exportCheckpoint()));equal(a.exportCheckpoint(),b.exportCheckpoint());
  for(let i=0;i<20;i++){equal(a.step(.1,i%2===0,.7),b.step(.1,i%2===0,.7));equal(a.retrieve('b'),b.retrieve('b'));}
  equal(a.encode('d',.9),b.encode('d',.9));equal(a.exportCheckpoint(),b.exportCheckpoint());
  b.reset();equal(b.exportCheckpoint(),new BiologicalMemorySubstrateEngine(3).exportCheckpoint());
});

test('equal-strength eviction keeps original ledger order after recovery',()=>{
  const a=new BiologicalMemorySubstrateEngine(2),b=new BiologicalMemorySubstrateEngine(2);
  a.encode('first',.5);a.encode('second',.5);b.importCheckpoint(json(a.exportCheckpoint()));
  a.encode('third',.2);b.encode('third',.2);equal(a.exportCheckpoint(),b.exportCheckpoint());
  assert.deepEqual(b.exportCheckpoint().traces.map(r=>r.id),['second','third']);
});

test('engram config, sparse holes, duplicate IDs, future activity and late invalid trace reject atomically',()=>{
  const a=new BiologicalMemorySubstrateEngine(3);a.encode('a',.6);a.step(.1,false);a.encode('b',.7);
  const before=a.exportCheckpoint();
  for(const mutate of [(cp:any)=>{cp.config.maxTraces=4;},(cp:any)=>{cp.traces[1].id='a';},
    (cp:any)=>{cp.traces[1].lastActivityMs=cp.timeMs+1;},(cp:any)=>{cp.traces[0].strength=.1;cp.traces[1].consolidation=2;},
    (cp:any)=>{cp.traces=new Array(2);},(cp:any)=>{cp.traces.push(cp.traces[0],cp.traces[0]);},
    (cp:any)=>{cp.timeMs=-1;},(cp:any)=>{cp.traces[0].extra=1;}]){
    const bad=json(before);mutate(bad);assert.throws(()=>a.importCheckpoint(bad));equal(a.exportCheckpoint(),before);
  }
  const detached=json(before);a.importCheckpoint(detached);detached.traces[0].strength=0;equal(a.exportCheckpoint(),before);
});

test('hippocampus preserves learned matrix, library, trace history and sleep RNG continuation',()=>{
  const a=new HippocampusCircuit(),b=new HippocampusCircuit();
  for(let i=0;i<3;i++){a.encodeMemory(pattern);a.step(.1);}a.recallMemory(cue);
  a.getOscillator().setMode('slowWaveSleep');a.step(.1);const cp=json(a.exportCheckpoint());
  b.importCheckpoint(cp);equal(b.exportCheckpoint(),cp);equal(a.getState(),b.getState());
  for(let i=0;i<20;i++){equal(a.step(.1),b.step(.1));if(i%4===0)equal(a.recallMemory(cue),b.recallMemory(cue));}
  equal(a.encodeMemory([0,0,1,1,0,0,0,0]),b.encodeMemory([0,0,1,1,0,0,0,0]));equal(a.exportCheckpoint(),b.exportCheckpoint());
  const saved=json(b.exportCheckpoint());b.reset();assert.equal(b.exportCheckpoint().timeMs,0);assert.equal(b.exportCheckpoint().memoryLibrary.length,0);
  b.importCheckpoint(saved);equal(b.exportCheckpoint(),saved);
});

test('hippocampal nested shape, dimensions, ranges, library holes and late owner error reject without partial restore',()=>{
  const a=new HippocampusCircuit();a.encodeMemory(pattern);a.step(.1);const before=a.exportCheckpoint();
  for(const mutate of [(cp:any)=>{cp.vectorSize=7;},(cp:any)=>{cp.activity.ec.pop();},(cp:any)=>{cp.weights[0].pop();},
    (cp:any)=>{cp.weights[0][1]=3;},(cp:any)=>{cp.memoryLibrary[0][0]=NaN;},(cp:any)=>{cp.memoryLibrary=new Array(2);},
    (cp:any)=>{cp.timeMs+=1;},(cp:any)=>{cp.children.memory.timeMs+=1;},(cp:any)=>{cp.children.oscillator.rng.draws=-1;},
    (cp:any)=>{cp.weights[0][1]=.1;cp.children.corticalIntegration.state.encodingDrive=2;},
    (cp:any)=>{cp.lastAccuracy=101;},(cp:any)=>{cp.extra=1;},(cp:any)=>{delete cp.activity.dg;}]){
    const bad=json(before);mutate(bad);assert.throws(()=>a.importCheckpoint(bad));equal(a.exportCheckpoint(),before);
  }
  const detached=json(before);a.importCheckpoint(detached);detached.memoryLibrary[0][0]=0;equal(a.exportCheckpoint(),before);
});

test('hippocampal public readouts do not expose retained activity arrays',()=>{
  const a=new HippocampusCircuit();const encoded=a.encodeMemory(pattern);let before=a.exportCheckpoint();encoded.ec[0]=0;encoded.dg[0]=0;encoded.ca3[0]=0;
  equal(a.exportCheckpoint(),before);
  const state=a.step(.1);before=a.exportCheckpoint();state.ca1Activity[0]=0;state.subiculumOutput[0]=0;state.ecActivity[0]=0;
  equal(a.exportCheckpoint(),before);
  const recalled=a.recallMemory(cue);before=a.exportCheckpoint();recalled.recalledPattern[0]=0;equal(a.exportCheckpoint(),before);
  const read=a.getState();before=a.exportCheckpoint();read.ca3Activity[0]=0;read.memoryLibrary[0][0]=0;read.ca3RecurrentWeights[0][1]=0;
  equal(a.exportCheckpoint(),before);
});

test('invalid patterns, frames and late malformed legacy payload are rejected before mutation',()=>{
  const a=new HippocampusCircuit();a.encodeMemory(pattern);a.step(.1);const before=a.exportCheckpoint();
  for(const p of [[1],new Array(8),[NaN,1,0,0,0,0,0,0],[-2,1,0,0,0,0,0,0]]){
    assert.throws(()=>a.encodeMemory(p));assert.throws(()=>a.recallMemory(p));equal(a.exportCheckpoint(),before);
  }
  assert.throws(()=>a.recallMemory(cue,[1]));equal(a.exportCheckpoint(),before);
  for(const dt of [-1,NaN,Infinity]){assert.throws(()=>a.step(dt));equal(a.exportCheckpoint(),before);}
  const legacy=a.exportEngramState();legacy.ca3Weights[0][1]=.1;legacy.memoryLibrary[0].pop();
  assert.throws(()=>a.importEngramState(legacy));equal(a.exportCheckpoint(),before);
  a.importEngramState({lastAccuracy:80});assert.equal(a.exportCheckpoint().lastAccuracy,80);
});

test('restored CA3 weights, not only the library label, drive actual next pattern completion',()=>{
  const learned=new HippocampusCircuit();for(let i=0;i<3;i++)learned.encodeMemory([1,1,0,0,0,0,0,0]);
  const cp=json(learned.exportCheckpoint()),ablated=new HippocampusCircuit(),zero=json(cp);
  zero.weights=zero.weights.map(row=>row.map(()=>0));ablated.importCheckpoint(zero);
  const recovered=new HippocampusCircuit();recovered.importCheckpoint(cp);
  const partial=[1,0,0,0,0,0,0,0];assert.equal(recovered.recallMemory(partial).recalledPattern[1],1);
  assert.equal(ablated.recallMemory(partial).recalledPattern[1],0);
});

test('sleep enum and consolidation history affect the next genuine regulatory computation',()=>{
  const awake=new SleepCircadianRegulationEngine(),sleeping=new SleepCircadianRegulationEngine();
  const cp=awake.exportCheckpoint();cp.state.sleepPressure=.8;awake.importCheckpoint(cp);
  cp.state.sleepState='NREM';sleeping.importCheckpoint(cp);
  assert.ok(sleeping.step({...sleep(10),activityLoad:0,metabolicStress:0}).sleepPressure<
    awake.step({...sleep(10),activityLoad:0,metabolicStress:0}).sleepPressure);
  const a=new MemoryConsolidationReplayEngine(),b=new MemoryConsolidationReplayEngine();
  assert.ok(a.step(consolidation(1)).rippleCoupling>b.step({...consolidation(1),sleepState:'Wake'}).rippleCoupling);
  for(const state of ['Wake','NREM','REM'] as const){
    const s=sleeping.exportCheckpoint();s.state.sleepState=state;awake.importCheckpoint(s);assert.equal(awake.getState().sleepState,state);
  }
  const bad:any=awake.exportCheckpoint();bad.state.sleepState='fictional';assert.throws(()=>awake.importCheckpoint(bad));
});

test('circuit memory group binds anchor and validates final member before earlier imports',()=>{
  const c=new NeuralCircuit();c.addNeuron('a');c.step(.1);const before=c.exportMemoryRegulatorCheckpoint();
  const bad=json(before);bad.episodic.state.episodicStrength=.9;bad.consolidation.state.replayDrive=2;
  assert.throws(()=>c.importMemoryRegulatorCheckpoint(bad));equal(c.exportMemoryRegulatorCheckpoint(),before);
  c.getEpisodicMemory().step(episodic(10));c.importMemoryRegulatorCheckpoint(json(before));equal(c.exportMemoryRegulatorCheckpoint(),before);
  const wrong=json(before);wrong.anchorTimeMs+=1;assert.throws(()=>c.importMemoryRegulatorCheckpoint(wrong));
});

test('current selected bundle restores hippocampal clock drift and does not store duplicate oscillator ownership',()=>{
  const b=new OrganicBrain();b.step(.1);b.getHippocampus().encodeMemory(pattern);
  const before=json(b.captureSelectedPhysicalCheckpoint());assert.equal(before.schema,'oi.selected-physical-owners.v10');
  assert.deepEqual(Object.keys(before.oscillators).sort(),['brain','cortex']);
  b.getHippocampus().step(.02);b.getNeocortex().getMemoryConsolidation().step(consolidation(10));
  b.restoreSelectedPhysicalCheckpoint(before);equal(json(b.captureSelectedPhysicalCheckpoint()),before);
  const bad=json(before);bad.memorySupport.cortex.episodic.state.episodicStrength=.8;
  bad.memorySupport.hippocampus.children.corticalIntegration.state.encodingDrive=2;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(bad));equal(json(b.captureSelectedPhysicalCheckpoint()),before);
  const duplicate:any=json(before);duplicate.oscillators.hippocampus=duplicate.memorySupport.hippocampus.children.oscillator;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(duplicate),/shape/);
  const old:any=json(before);old.schema='oi.selected-physical-owners.v6';delete old.memorySupport;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(old),/explicit migration/);
  assert.throws(()=>new OrganicBrain().restoreSelectedPhysicalCheckpoint(before),/anchor/);
});

test('fresh process resumes exact hippocampal encode/recall and next seeded sleeping frame',()=>{
  const a=new HippocampusCircuit();a.encodeMemory(pattern);a.getOscillator().setMode('slowWaveSleep');a.step(.1);
  const cp=json(a.exportCheckpoint()),expected={recall:a.recallMemory(cue),frame:a.step(.1)};
  const code=`import fs from 'node:fs';import {HippocampusCircuit} from ${JSON.stringify(new URL('../HippocampusCircuit.ts',import.meta.url).href)};
    const a=new HippocampusCircuit();a.importCheckpoint(JSON.parse(fs.readFileSync(0,'utf8')));
    process.stdout.write(JSON.stringify({recall:a.recallMemory(${JSON.stringify(cue)}),frame:a.step(.1)}));`;
  const child=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],{
    cwd:fileURLToPath(new URL('../../../',import.meta.url)),encoding:'utf8',input:JSON.stringify(cp),timeout:20000,maxBuffer:1024*1024});
  assert.equal(child.status,0,child.stderr||String(child.error));equal(JSON.parse(child.stdout),json(expected));
});

test('hippocampal library and capped trace ledger remain distinct after more than 256 encodes',()=>{
  const a=new HippocampusCircuit(),b=new HippocampusCircuit();
  for(let i=0;i<260;i++)a.encodeMemory(pattern);
  const cp=json(a.exportCheckpoint());
  assert.equal(cp.memoryLibrary.length,260);assert.equal(cp.children.memory.traces.length,256);
  assert.equal(cp.children.memory.traces[0].id,'pattern-5');
  b.importCheckpoint(cp);equal(b.exportCheckpoint(),cp);
  equal(a.encodeMemory(pattern),b.encodeMemory(pattern));equal(a.step(.1),b.step(.1));equal(a.exportCheckpoint(),b.exportCheckpoint());
});

test('valid legacy partial engram import does not invent missing trace or oscillator history',()=>{
  const a=new HippocampusCircuit();a.encodeMemory(pattern);
  const legacy=a.exportEngramState(),b=new HippocampusCircuit(),before=b.exportCheckpoint();
  b.importEngramState(legacy);const cp=b.exportCheckpoint();
  assert.equal(cp.memoryLibrary.length,1);assert.equal(cp.children.memory.traces.length,0);
  equal(cp.children.oscillator,before.children.oscillator);
  const restored=new HippocampusCircuit();restored.importCheckpoint(json(cp));equal(restored.exportCheckpoint(),cp);
});

test('signed normalized document vectors remain valid EC/library state, not rectified DG activity',()=>{
  const vector=[-.5,.5,-.5,.5,0,0,0,0],a=new HippocampusCircuit(),b=new HippocampusCircuit();
  a.encodeMemory(vector);a.step(.1);const cp=json(a.exportCheckpoint());
  assert.equal(cp.activity.ec[0],-.5);assert.equal(cp.memoryLibrary[0][0],-.5);
  assert.ok(cp.activity.dg.every(v=>v>=0));b.importCheckpoint(cp);
  equal(a.recallMemory(vector),b.recallMemory(vector));equal(a.step(.1),b.step(.1));
  const legacy=new HippocampusCircuit();legacy.importEngramState(a.exportEngramState());
  assert.equal(legacy.exportEngramState().memoryLibrary[0][0],-.5);
  const bad=json(cp);bad.activity.dg[0]=-.5;assert.throws(()=>b.importCheckpoint(bad));
});
