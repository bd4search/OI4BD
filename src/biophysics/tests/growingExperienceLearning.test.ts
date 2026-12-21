import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {GrowingAssociativeMemory,type AssociativeExperience} from '../GrowingAssociativeMemory';
import {OrganicBrain} from '../OrganicBrain';
const f=(id:string,activation=1)=>({id,activation});
const json=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Growing learning mismatch');
const experience=(id:string):AssociativeExperience=>({id,sourceId:'fixture-source',features:[f('shared-cue'),f('context-'+id)],targets:[f('learned-target')]});

test('new experiences allocate more than eight features and retain more than 256 memories without folding or eviction',()=>{
  const m=new GrowingAssociativeMemory();
  for(let i=0;i<600;i++)m.learn(experience(String(i)));
  assert.equal(m.getState().experienceCount,600);assert.equal(m.getState().featureCount,602);
  assert.equal(m.getState().connectionCount,601);
  assert.ok(m.predict([f('context-0')]).some(p=>p.id==='learned-target'));
  assert.ok(m.predict([f('context-599')]).some(p=>p.id==='learned-target'));
  assert.equal(m.exportCheckpoint().experiences[0].id,'0');
});

test('experience alters actual weights and transfers to a cue/context combination never trained',()=>{
  const m=new GrowingAssociativeMemory();
  assert.deepEqual(m.predict([f('texture:soft'),f('context:unseen')]),[]);
  for(let i=0;i<4;i++){
    const result=m.learn({id:'soft-'+i,sourceId:'test-observation',features:[f('texture:soft'),f('location:'+i)],targets:[f('category:pliant')]});
    assert.ok(result.weightDelta>0);if(i===0){assert.equal(result.newFeatures,3);assert.equal(result.newConnections,2);}
  }
  m.learn({id:'hard',sourceId:'test-observation',features:[f('texture:hard')],targets:[f('category:rigid')]});
  const heldOut=[f('texture:soft'),f('context:never-observed')],before=m.exportCheckpoint(),predicted=m.predict(heldOut);
  assert.equal(predicted[0].id,'category:pliant');assert.ok(predicted[0].activation>0);
  assert.ok(!before.experiences.some(e=>JSON.stringify(e.features)===JSON.stringify(heldOut)));
  equal(m.exportCheckpoint(),before); // inference does not allocate or self-label.
});

test('cutting learned connections removes transfer despite retaining every experience and feature',()=>{
  const trained=new GrowingAssociativeMemory();trained.learn(experience('one'));trained.learn(experience('two'));
  const cp=trained.exportCheckpoint(),cut=new GrowingAssociativeMemory();
  for(const c of cp.connections)c.weight=0;cut.importCheckpoint(cp);
  assert.equal(trained.predict([f('shared-cue')])[0].id,'learned-target');
  assert.deepEqual(cut.predict([f('shared-cue')]),[]);
  assert.equal(cut.getState().experienceCount,trained.getState().experienceCount);
});

test('duplicate observations cannot self-reinforce and conflicting IDs cannot overwrite learning',()=>{
  const m=new GrowingAssociativeMemory(),e=experience('same');m.learn(e);const before=m.exportCheckpoint();
  assert.equal(m.learn(e).learned,false);equal(m.exportCheckpoint(),before);
  assert.equal(m.learn({...e,features:[...e.features].reverse()}).learned,false);equal(m.exportCheckpoint(),before);
  assert.throws(()=>m.learn({...e,targets:[f('another-target')]}),/Conflicting/);equal(m.exportCheckpoint(),before);
  assert.throws(()=>m.learn({...e,sourceId:'different-source'}),/Conflicting/);equal(m.exportCheckpoint(),before);
});

test('distinct experience IDs strengthen but never exceed saturation; independent truth is not established',()=>{
  const m=new GrowingAssociativeMemory();let last=0;
  for(let i=0;i<100;i++){
    m.learn({id:'e'+i,sourceId:'s',features:[f('cue')],targets:[f('target')]});
    const w=m.exportCheckpoint().connections[0].weight;assert.ok(w>=last&&w<=1);last=w;
  }
  assert.ok(last>.9);assert.equal(m.exportCheckpoint().connections[0].observations,100);
});

test('budget rejection is atomic and explicit, not truncation, eviction or a partial learned graph',()=>{
  for(const config of [{maxFeatures:3},{maxConnections:2},{maxExperiences:1}]){
    const m=new GrowingAssociativeMemory(config);m.learn(experience('a'));const before=m.exportCheckpoint();
    assert.throws(()=>m.learn(experience('b')),/budget/);equal(m.exportCheckpoint(),before);
    assert.equal(m.predict([f('context-a')])[0].id,'learned-target');
  }
  const m=new GrowingAssociativeMemory({maxConnections:2});
  assert.throws(()=>m.learn({id:'wide',sourceId:'s',features:[f('a'),f('b')],targets:[f('x'),f('y')]}),/budget/);
  assert.equal(m.getState().experienceCount,0);
});

test('numeric scripts and exact feature identities remain distinct; unknown cues do not fabricate targets',()=>{
  const m=new GrowingAssociativeMemory();
  m.learn({id:'ascii',sourceId:'s',features:[f('12.5')],targets:[f('ascii-value')]});
  m.learn({id:'bengali',sourceId:'s',features:[f('১২.৫')],targets:[f('bengali-value')]});
  assert.equal(m.predict([f('12.5')])[0].id,'ascii-value');
  assert.equal(m.predict([f('১২.৫')])[0].id,'bengali-value');
  const before=m.exportCheckpoint();assert.deepEqual(m.predict([f('unknown')]),[]);equal(m.exportCheckpoint(),before);
});

test('malformed experiences reject before registry or connection mutation',()=>{
  const m=new GrowingAssociativeMemory();m.learn(experience('good'));const before=m.exportCheckpoint();
  for(const bad of [null,{...experience('bad'),features:[]},{...experience('bad'),features:new Array(2)},
    {...experience('bad'),features:[f('a'),f('a')]},{...experience('bad'),targets:[f('shared-cue')]},
    {...experience('bad'),features:[f('a',NaN)]},{...experience('bad'),features:[f('a',-1)]},
    {...experience('bad'),extra:1}]){
    assert.throws(()=>m.learn(bad));equal(m.exportCheckpoint(),before);
  }
});

test('JSON recovery retains feature identity, ordered history, next weight updates and recall-drive decay',()=>{
  const a=new GrowingAssociativeMemory(),b=new GrowingAssociativeMemory();a.learn(experience('1'));a.recall([f('shared-cue')]);a.step(.1);
  b.importCheckpoint(json(a.exportCheckpoint()));equal(a.getState(),b.getState());
  equal(a.learn(experience('2')),b.learn(experience('2')));equal(a.recall([f('shared-cue')]),b.recall([f('shared-cue')]));
  a.step(.02);b.step(.02);equal(a.exportCheckpoint(),b.exportCheckpoint());
  const cp=a.exportCheckpoint();a.importCheckpoint(cp);cp.experiences[0].features[0].id='corrupt';assert.notDeepEqual(a.exportCheckpoint(),cp);
  a.reset();equal(a.exportCheckpoint(),new GrowingAssociativeMemory().exportCheckpoint());
});

test('invalid graph/experience evidence, counters, clocks and configuration reject atomically',()=>{
  const m=new GrowingAssociativeMemory();m.learn(experience('a'));const before=m.exportCheckpoint();
  for(const change of [(cp:any)=>{cp.features.push(cp.features[0]);},(cp:any)=>{cp.connections[0].post='unregistered';},
    (cp:any)=>{cp.connections[0].weight=2;},(cp:any)=>{cp.connections[0].observations=2;},
    (cp:any)=>{cp.connections.pop();},(cp:any)=>{cp.experiences[0].targets[0].id='unregistered';},
    (cp:any)=>{cp.features.push('unsupported');},(cp:any)=>{cp.experiences=new Array(1);},
    (cp:any)=>{cp.timeMs=NaN;},(cp:any)=>{cp.config.learningRate=.9;},(cp:any)=>{cp.extra=1;}]){
    const bad=json(before);change(bad);assert.throws(()=>m.importCheckpoint(bad));equal(m.exportCheckpoint(),before);
  }
});

test('the actual OrganicBrain owns growing experience learning; learned recall drives a real cortical feedback current',()=>{
  const brain=new OrganicBrain();brain.step(.1);
  brain.learnExperience(experience('brain-1'));brain.learnExperience(experience('brain-2'));
  assert.equal(brain.recallExperience([f('shared-cue'),f('new-context')])[0].id,'learned-target');
  const saved=json(brain.captureSelectedPhysicalCheckpoint()),cut=json(saved);
  assert.equal(saved.schema,'oi.selected-physical-owners.v10');
  for(const c of cut.memorySupport.hippocampus.children.experience.connections)c.weight=0;
  cut.memorySupport.hippocampus.children.experience.recallDrive=0;
  const low=new OrganicBrain(),high=new OrganicBrain();low.step(.1);high.step(.1);
  low.restoreSelectedPhysicalCheckpoint(cut);high.restoreSelectedPhysicalCheckpoint(saved);
  const a=low.step(.1),b=high.step(.1);
  assert.ok(b.hippocampusState.experienceMemory.recallDrive>a.hippocampusState.experienceMemory.recallDrive);
  const lc=low.getCorticalRoleNeuron('Associative_B1')!.exportCheckpoint().runtime.injectedCurrentNanoAmps;
  const hc=high.getCorticalRoleNeuron('Associative_B1')!.exportCheckpoint().runtime.injectedCurrentNanoAmps;
  assert.ok(hc>lc);
  const invalid=json(saved);invalid.memorySupport.hippocampus.children.experience.connections[0].weight=2;
  const before=json(brain.captureSelectedPhysicalCheckpoint());assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(invalid));
  equal(json(brain.captureSelectedPhysicalCheckpoint()),before);
});

test('fresh Node process resumes learned novel-context inference and the exact next learning update',()=>{
  const a=new GrowingAssociativeMemory();a.learn(experience('one'));const cp=json(a.exportCheckpoint());
  const next=experience('next'),query=[f('shared-cue'),f('not-in-training')];
  const expected={update:a.learn(next),predictions:a.recall(query),checkpoint:a.exportCheckpoint()};
  const code=`import fs from 'node:fs';import {GrowingAssociativeMemory} from ${JSON.stringify(new URL('../GrowingAssociativeMemory.ts',import.meta.url).href)};
    const m=new GrowingAssociativeMemory();m.importCheckpoint(JSON.parse(fs.readFileSync(0,'utf8')));
    const update=m.learn(${JSON.stringify(next)}),predictions=m.recall(${JSON.stringify(query)});
    process.stdout.write(JSON.stringify({update,predictions,checkpoint:m.exportCheckpoint()}));`;
  const child=spawnSync(process.execPath,['--import','tsx','--input-type=module','-e',code],{
    cwd:fileURLToPath(new URL('../../../',import.meta.url)),encoding:'utf8',input:JSON.stringify(cp),timeout:20000,maxBuffer:2*1024*1024});
  assert.equal(child.status,0,child.stderr||String(child.error));equal(JSON.parse(child.stdout),json(expected));
});
