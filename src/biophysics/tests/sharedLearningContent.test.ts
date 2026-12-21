import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {OrganicBrain} from '../OrganicBrain';
import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';
import {SharedBrainPersistence} from '../SharedBrainPersistence';
import {atomicWriteFileSync} from '../../utils/atomicWriteFile';
import {parseMorphologySwc} from '../MorphologyCable';
const make=()=>new SharedBrainConversationEngine('main',['alice','bob'],new OrganicBrain());
const f=(id:string)=>({id,activation:1});
const privateQuery={visibility:'speaker-private',features:[f('marker')]};
const generalQuery={visibility:'shared-general',features:[f('common-marker')]};
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'oi-learning-content-'));
const options=(dir:string)=>({primaryAccountId:'alice',file:path.join(dir,'shared.json'),initializeIfMissing:true});
const cleanup=(dir:string)=>{assert.equal(path.dirname(dir),path.resolve(os.tmpdir()));assert.ok(path.basename(dir).startsWith('oi-learning-content-'));fs.rmSync(dir,{recursive:true,force:true});};
const rehash=(e:any)=>{e.sha256=crypto.createHash('sha256').update(JSON.stringify(e.payload)).digest('hex');return JSON.stringify(e);};
const mode=process.argv[2];
if(mode==='learning-write'||mode==='learning-read'){
  const dir=process.argv[3],r=make(),s=await SharedBrainPersistence.open(r,options(dir));
  try{
    if(mode==='learning-write'){
      await s.observeFeatures('alice',{...privateQuery,id:'private-one'});
      await s.observeFeatures('alice',{...generalQuery,id:'public-one',confirmedGeneral:true});
      fs.writeFileSync(path.join(dir,'expected.json'),JSON.stringify(r.brain.getHippocampus().exportLearningContent()));
    }else{
      assert.deepEqual(r.brain.getHippocampus().exportLearningContent(),JSON.parse(fs.readFileSync(path.join(dir,'expected.json'),'utf8')));
      assert.equal((await s.predictFeatures('alice',privateQuery)).predictions.length,1);
      assert.equal((await s.predictFeatures('bob',privateQuery)).predictions.length,0);
      assert.equal((await s.predictFeatures('bob',generalQuery)).predictions.length,1);
      assert.equal(r.brain.getHippocampus().getAssemblies().getState().timeMs,0);
      assert.equal(r.brain.getHippocampus().getAssemblies().getState().recallDrive,0);
    }
  }finally{await s.close();}
}else{
test('content recovery retains graph/prototypes but explicitly preserves destination clocks and clears transient drives',()=>{
  const a=new OrganicBrain(),b=new OrganicBrain();a.step(.2);b.step(.03);
  a.learnExperience({id:'guided',sourceId:'fixture',features:[f('cue')],targets:[f('target')]});a.recallExperience([f('cue')]);
  a.observeExperience({id:'auto',sourceId:'fixture',features:[f('a'),f('b')]});a.recallAssembly([f('a'),f('b')]);
  const content=a.getHippocampus().exportLearningContent();assert.ok(!JSON.stringify(content).includes('timeMs'));assert.ok(!JSON.stringify(content).includes('recallDrive'));
  b.getHippocampus().importLearningContent(content);assert.equal(b.getOwnedClockReport().aligned,true);
  assert.equal(b.getHippocampus().getAssemblies().getState().timeMs,.03);assert.equal(b.getHippocampus().getAssemblies().getState().recallDrive,0);
  assert.equal(b.getHippocampus().getExperienceMemory().getState().recallDrive,0);
  assert.deepEqual(b.getHippocampus().exportLearningContent(),content);assert.deepEqual(a.recallAssembly([f('a'),f('b')]),b.recallAssembly([f('a'),f('b')]));
  const before=b.getHippocampus().exportCheckpoint(),bad=structuredClone(content);bad.assemblies.observations[0].sourceId='forged';
  assert.throws(()=>b.getHippocampus().importLearningContent(bad));assert.deepEqual(b.getHippocampus().exportCheckpoint(),before);
});
test('single-file shared content commit is speaker-scoped, explicitly published, idempotent and read-only on query',async()=>{
  const dir=temp(),r=make(),s=await SharedBrainPersistence.open(r,options(dir));
  try{
    const first=await s.observeFeatures('alice',{...privateQuery,id:'one'}),bytes=fs.readFileSync(options(dir).file),before=await r.checkpoint(),hp=r.brain.getHippocampus().exportCheckpoint();
    assert.equal(first.learned,true);assert.equal((await s.observeFeatures('alice',{...privateQuery,id:'one'})).learned,false);
    assert.deepEqual(fs.readFileSync(options(dir).file),bytes);assert.deepEqual(await r.checkpoint(),before);
    assert.equal((await s.predictFeatures('alice',privateQuery)).predictions.length,1);assert.equal((await s.predictFeatures('bob',privateQuery)).predictions.length,0);
    assert.deepEqual(fs.readFileSync(options(dir).file),bytes);assert.deepEqual(r.brain.getHippocampus().exportCheckpoint(),hp);
    await assert.rejects(s.observeFeatures('bob',{...generalQuery,id:'no',confirmedGeneral:true}),/Founder/);
    await assert.rejects(s.observeFeatures('outsider',{...privateQuery,id:'no'}),/authorized/);
    assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
    await s.observeFeatures('alice',{...generalQuery,id:'yes',confirmedGeneral:true});assert.equal((await s.predictFeatures('bob',generalQuery)).predictions.length,1);
    const e=JSON.parse(fs.readFileSync(options(dir).file,'utf8'));assert.equal(e.payload.schema,'oi.shared-session-bundle.v4');
    assert.equal(e.payload.learning.assemblies.observations[0].sourceId,'account:alice');
  }finally{await s.close();cleanup(dir);}
});
test('failed durable commit rolls new weights/prototypes and pre-existing recall drives back, with unchanged bytes',async()=>{
  const dir=temp(),r=make();let fail=false;
  r.brain.observeExperience({id:'seed',sourceId:'s',features:[f('seed')]});r.brain.recallAssembly([f('seed')]);
  const s=await SharedBrainPersistence.open(r,{...options(dir),writer:(file,bytes)=>{if(fail)throw new Error('fixture pre-write failure');atomicWriteFileSync(file,bytes);}});
  try{
    const before=r.brain.getHippocampus().exportCheckpoint(),language=await r.checkpoint(),bytes=fs.readFileSync(options(dir).file);fail=true;
    await assert.rejects(s.observeFeatures('alice',{...privateQuery,id:'failed'}));
    assert.deepEqual(r.brain.getHippocampus().exportCheckpoint(),before);assert.deepEqual(await r.checkpoint(),language);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
  }finally{await s.close();cleanup(dir);}
});
test('late corrupt learned history is rejected before changing language, cells or another learned owner',async()=>{
  const dir=temp(),s=await SharedBrainPersistence.open(make(),options(dir));await s.observeFeatures('alice',{...privateQuery,id:'one'});await s.close();
  try{
    const e=JSON.parse(fs.readFileSync(options(dir).file,'utf8'));e.payload.learning.assemblies.observations[0].sourceId='forged';fs.writeFileSync(options(dir).file,rehash(e));
    const r=make(),before=await r.checkpoint(),hp=r.brain.getHippocampus().exportCheckpoint(),mem=r.brain.getNeocortex().exportMembraneCheckpoint(),bytes=fs.readFileSync(options(dir).file);
    await assert.rejects(SharedBrainPersistence.open(r,{...options(dir),initializeIfMissing:false}));
    assert.deepEqual(await r.checkpoint(),before);assert.deepEqual(r.brain.getHippocampus().exportCheckpoint(),hp);assert.deepEqual(r.brain.getNeocortex().exportMembraneCheckpoint(),mem);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
  }finally{cleanup(dir);}
});
test('legacy v3 is not rewritten on open, rejects merging nonempty new content, and upgrades only on mutation',async()=>{
  const dir=temp(),s=await SharedBrainPersistence.open(make(),options(dir));await s.close();
  try{
    const e=JSON.parse(fs.readFileSync(options(dir).file,'utf8'));delete e.payload.learning;e.payload.schema='oi.shared-session-bundle.v3';e.payload.scope='conversation-documents-archive-and-cortical-membranes-not-full-brain';
    fs.writeFileSync(options(dir).file,rehash(e));const bytes=fs.readFileSync(options(dir).file),nonempty=make();nonempty.brain.observeExperience({id:'new',sourceId:'s',features:[f('x')]});
    await assert.rejects(SharedBrainPersistence.open(nonempty,{...options(dir),initializeIfMissing:false}),/migration/);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
    const restored=await SharedBrainPersistence.open(make(),{...options(dir),initializeIfMissing:false});
    try{assert.deepEqual(fs.readFileSync(options(dir).file),bytes);await restored.observeFeatures('alice',{...privateQuery,id:'one'});assert.equal(JSON.parse(fs.readFileSync(options(dir).file,'utf8')).payload.schema,'oi.shared-session-bundle.v4');}
    finally{await restored.close();}
  }finally{cleanup(dir);}
});
test('self-consistent graph history still cannot claim a different account for a private server namespace',async()=>{
  const dir=temp(),s=await SharedBrainPersistence.open(make(),options(dir));await s.observeFeatures('alice',{...privateQuery,id:'one'});await s.close();
  try{
    const e=JSON.parse(fs.readFileSync(options(dir).file,'utf8')),a=e.payload.learning.assemblies;
    a.observations[0].sourceId='account:bob';a.learner.experiences[0].sourceId='account:bob';fs.writeFileSync(options(dir).file,rehash(e));
    const r=make(),before=await r.checkpoint(),bytes=fs.readFileSync(options(dir).file);
    await assert.rejects(SharedBrainPersistence.open(r,{...options(dir),initializeIfMissing:false}),/Foreign scoped/);
    assert.deepEqual(await r.checkpoint(),before);assert.equal(r.brain.getHippocampus().getAssemblies().getState().assemblyCount,0);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
  }finally{cleanup(dir);}
});
test('late acknowledgement failure keeps possibly committed learning and seals requests until verified reopen',async()=>{
  const dir=temp(),r=make();let late=false;
  const s=await SharedBrainPersistence.open(r,{...options(dir),writer:(file,bytes)=>{atomicWriteFileSync(file,bytes);if(late)throw new Error('fixture error after committed rename');}});
  try{
    late=true;await assert.rejects(s.observeFeatures('alice',{...privateQuery,id:'one'}),/uncertain/);
    assert.equal(r.brain.getHippocampus().getAssemblies().getState().assemblyCount,1);
    assert.equal(JSON.parse(fs.readFileSync(options(dir).file,'utf8')).payload.learning.assemblies.observations.length,1);
    await assert.rejects(s.predictFeatures('alice',privateQuery),/unavailable/);await s.close();
    const reopened=await SharedBrainPersistence.open(make(),{...options(dir),initializeIfMissing:false});
    try{assert.equal((await reopened.predictFeatures('alice',privateQuery)).predictions.length,1);assert.equal((await reopened.predictFeatures('bob',privateQuery)).predictions.length,0);}finally{await reopened.close();}
  }finally{await s.close();cleanup(dir);}
});
test('unsupported anatomical runtime is refused before creating a misleading content-only file or lock',async()=>{
  const dir=temp();try{
    const brain=new OrganicBrain({anatomicalLearning:{profile:{schema:'oi.morphology-cable.v1',source:{dataset:'fixture',specimenId:'1',morphologySha256:'a'.repeat(64)},
      coordinateUnit:'um',unitEvidence:{source:'synthetic',independentlyVerified:false},parameters:{specificCapacitanceUfPerCm2:1,specificLeakMsPerCm2:.1,axialResistivityOhmCm:150,restingPotentialMv:-65},
      parameterEvidence:{kind:'model-assumption',source:'fixture',conditions:'passive'},nodes:parseMorphologySwc('1 1 0 0 0 2 -1')},readoutNodes:['1'],activationScaleMv:10,minimumActivation:.001}});
    await assert.rejects(SharedBrainPersistence.open(new SharedBrainConversationEngine('main',['alice'],brain),options(dir)),/anatomical runtime/);
    assert.deepEqual(fs.readdirSync(dir),[]);
  }finally{cleanup(dir);}
});
test('malformed structured observations cannot smuggle speaker/source fields or collapse numeric scripts',async()=>{
  const dir=temp(),r=make(),s=await SharedBrainPersistence.open(r,options(dir));try{
    const bytes=fs.readFileSync(options(dir).file);
    for(const input of [{...privateQuery,id:'x',speakerId:'account:bob'},{...privateQuery,id:'x',sourceId:'forged'},
      {...privateQuery,id:'x',features:[f('a'),f('a')]},{...privateQuery,id:'x',features:new Array(2)}])assert.throws(()=>s.observeFeatures('alice',input));
    assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
    await s.observeFeatures('alice',{visibility:'speaker-private',id:'ascii',features:[f('12.5')]});
    assert.equal((await s.predictFeatures('alice',{visibility:'speaker-private',features:[f('১২.৫')]})).predictions.length,0);
  }finally{await s.close();cleanup(dir);}
});
test('fresh process restores persisted private/general learned content and the same predictions without restoring biological clocks',()=>{
  const dir=temp(),project=fileURLToPath(new URL('../../../',import.meta.url));
  try{for(const mode of ['learning-write','learning-read'])execFileSync(process.execPath,['--import','tsx',fileURLToPath(import.meta.url),mode,dir],{
    cwd:project,env:{...process.env,NW_DATA_DIR:dir},windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});}
  finally{cleanup(dir);}
});
}
