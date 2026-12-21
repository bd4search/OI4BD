import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {OrganicBrain} from '../OrganicBrain';
import {Retina} from '../Retina';
import {Cochlea} from '../Cochlea';
const json=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
const equal=(actual:unknown,expected:unknown)=>assert.ok(isDeepStrictEqual(actual,expected),'Recovery owner state mismatch');

for(const kind of ['retina','cochlea'] as const)test(`${kind}: actual scalar owner JSON continuation and strict validation`,()=>{
  const a=kind==='retina'?new Retina():new Cochlea(),b=kind==='retina'?new Retina():new Cochlea();
  for(let i=0;i<20;i++)a.step(.1,i%3/2,.4);
  b.importCheckpoint(json(a.exportCheckpoint()));
  for(let i=0;i<30;i++)equal(a.step([.01,.2,1][i%3],i%4/3,.6),b.step([.01,.2,1][i%3],i%4/3,.6));
  const before=b.exportCheckpoint();
  for(const change of [(cp:any)=>{cp.state.timeMs=-1;},cp=>{cp.state.timeMs=NaN;},
    cp=>{cp.state.extra=0;},cp=>{delete cp.state.timeMs;},cp=>{cp.schema='future';},
    cp=>{const key=Object.keys(cp.state).find(k=>k!=='timeMs')!;cp.state[key]=2;}]){
    const bad=json(before);change(bad);assert.throws(()=>b.importCheckpoint(bad));equal(b.exportCheckpoint(),before);
  }
  const detached=a.exportCheckpoint();b.importCheckpoint(detached);detached.state.timeMs=999;
  assert.notEqual(b.getState().timeMs,999);
  b.reset();equal(b.exportCheckpoint(),(kind==='retina'?new Retina():new Cochlea()).exportCheckpoint());
});

test('retinal configuration cannot silently change during recovery',()=>{
  const a=new Retina({adaptationTauMs:200}),b=new Retina();
  const before=b.exportCheckpoint();assert.throws(()=>b.importCheckpoint(a.exportCheckpoint()));equal(b.exportCheckpoint(),before);
});

test('actual direct-owner manifest is detached, discovers new roots, and never claims closure',()=>{
  const brain=new OrganicBrain();brain.step(.01);const before=brain.captureSelectedPhysicalCheckpoint();
  const manifest=brain.getRecoveryOwnerManifest();
  assert.ok(manifest.owners.length>30);
  assert.ok(manifest.owners.some(o=>o.id==='retina'&&o.checkpointApi.validate));
  assert.ok(manifest.owners.some(o=>o.id==='neocortex'&&o.selectedCoverage==='partial-owner'));
  assert.ok(manifest.uncoveredOrPartialOwnerIds.includes('cognitiveMemory'));
  assert.equal(manifest.fullBrainRecovery,false);assert.equal(manifest.nestedClosureAudited,false);
  manifest.owners[0].id='changed';equal(brain.captureSelectedPhysicalCheckpoint(),before);
  (brain as any).futureOwner=new Retina();
  assert.ok(brain.getRecoveryOwnerManifest().uncoveredOrPartialOwnerIds.includes('futureOwner'));
  (brain as any).futureScalar=1;
  assert.ok(brain.getRecoveryOwnerManifest().controllerScalars.includes('futureScalar'));
});

test('one selected transaction repairs clock drift without rewinding unselected owners',()=>{
  const brain=new OrganicBrain();brain.step(.1);
  const saved=json(brain.captureSelectedPhysicalCheckpoint());
  const cognition=brain.getCognitiveMemory().snapshot(),anchor=brain.getOwnedClockReport().clocksMs.controller;
  brain.getRetina().step(.05,1,1);brain.getCochlea().step(.05,1,1);
  brain.getCorticalRoleNeuron('Sensory_A1')!.step(.01);
  brain.getOscillator().step(.02,.5);
  assert.equal(brain.getOwnedClockReport().aligned,false);
  assert.throws(()=>brain.captureSelectedPhysicalCheckpoint(),/aligned/);
  brain.restoreSelectedPhysicalCheckpoint(saved);
  equal(brain.captureSelectedPhysicalCheckpoint(),saved);equal(brain.getCognitiveMemory().snapshot(),cognition);
  assert.equal(brain.getOwnedClockReport().clocksMs.controller,anchor);
  assert.equal(brain.getOwnedClockReport().aligned,true);
  assert.throws(()=>brain.exportState(),/not materialized/);
  brain.step(.01);assert.equal(brain.getOwnedClockReport().aligned,true);
});

test('late malformed owner, extra fields and contradictory clocks cannot partially commit',()=>{
  const brain=new OrganicBrain();brain.step(.1);
  const before=brain.captureSelectedPhysicalCheckpoint(),report=brain.exportState().state;
  for(const change of [(cp:typeof before)=>{cp.memorySupport.hippocampus.children.oscillator.rng.draws=-1;},
    cp=>{cp.sensory.retina.state.timeMs+=.01;},cp=>{cp.propagation.arbors[0].checkpoint.timeMs+=.01;},
    cp=>{cp.body.organism.state.timeMs+=.01;},cp=>{(cp as any).extra=1;},
    cp=>{(cp.sensory as any).extra=1;},cp=>{(cp as any).wholeBrainContinuation=true;},
    cp=>{(cp.membranes.membranes as any).extra=1;},
    cp=>{(cp.membranes.membranes.neurons[0] as any).extra=1;},
    cp=>{cp.controllerContext.ageDays+=1;},cp=>{cp.anchorTimeMs+=.01;}]){
    const bad=json(before);change(bad);assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(bad));
    equal(brain.captureSelectedPhysicalCheckpoint(),before);equal(brain.exportState().state,report);
  }
});

test('selected bundle refuses restart-clock teleport and unselected clock drift',()=>{
  const source=new OrganicBrain();source.step(.1);const cp=source.captureSelectedPhysicalCheckpoint();
  const fresh=new OrganicBrain(),initial=fresh.captureSelectedPhysicalCheckpoint();
  assert.throws(()=>fresh.restoreSelectedPhysicalCheckpoint(cp),/anchor/);equal(fresh.captureSelectedPhysicalCheckpoint(),initial);
  source.getCognitiveMemory().step({dtMs:.01} as any);
  assert.throws(()=>source.restoreSelectedPhysicalCheckpoint(cp),/Unselected recovery clock drift/);
});

test('validation is read-only, valid detached JSON restores to another matching anchor, reset remains canonical',()=>{
  const source=new OrganicBrain(),target=new OrganicBrain();source.step(.01);target.step(.01);
  const cp=json(source.captureSelectedPhysicalCheckpoint()),before=target.captureSelectedPhysicalCheckpoint();
  target.validateSelectedPhysicalCheckpoint(cp);equal(target.captureSelectedPhysicalCheckpoint(),before);
  target.restoreSelectedPhysicalCheckpoint(cp);equal(target.captureSelectedPhysicalCheckpoint(),cp);
  cp.membranes.membranes.neurons[0].checkpoint.runtime.Vm=0;
  assert.notEqual(target.getCorticalRoleNeuron('Sensory_A1')!.getState().membranePotential,0);
  target.reset();assert.equal(target.captureSelectedPhysicalCheckpoint().anchorTimeMs,0);
  assert.equal(target.getRecoveryOwnerManifest().fullBrainRecovery,false);
});

test('fresh process restores selected state only after constructing its matching anchor',()=>{
  const source=new OrganicBrain();source.step(.01);const cp=source.captureSelectedPhysicalCheckpoint();
  const digest=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
  const expected={selectedDigest:digest(cp),retina:source.getRetina().step(.02,1,.5),
    cochlea:source.getCochlea().step(.02,.4,.6)};
  const code=`import fs from 'node:fs';import {createHash} from 'node:crypto';
    import {OrganicBrain} from ${JSON.stringify(new URL('../OrganicBrain.ts',import.meta.url).href)};
    const cp=JSON.parse(fs.readFileSync(0,'utf8')),b=new OrganicBrain();b.step(.01);
    b.restoreSelectedPhysicalCheckpoint(cp);
    const selectedDigest=createHash('sha256').update(JSON.stringify(b.captureSelectedPhysicalCheckpoint())).digest('hex');
    process.stdout.write(JSON.stringify({selectedDigest,retina:b.getRetina().step(.02,1,.5),cochlea:b.getCochlea().step(.02,.4,.6)}));`;
  const child=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],{
    cwd:fileURLToPath(new URL('../../../',import.meta.url)),encoding:'utf8',input:JSON.stringify(cp),timeout:20000,maxBuffer:1024*1024});
  assert.equal(child.status,0,child.stderr||String(child.error));equal(JSON.parse(child.stdout),expected);
  // No claim about the next WHOLE controller frame: unselected state is absent.
});
