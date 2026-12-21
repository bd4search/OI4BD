import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {OrganicBrain} from '../OrganicBrain';
import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';
import {SharedBrainPersistence} from '../SharedBrainPersistence';
import {atomicWriteFileSync} from '../../utils/atomicWriteFile';
import {runAlignedEar} from '../runAlignedEar';
const make=()=>new SharedBrainConversationEngine('main',['alice','bob'],new OrganicBrain());
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'oi-shared-durable-'));
const signal=(frequency:number)=>Float32Array.from({length:16000},(_,i)=>.2*Math.sin(2*Math.PI*frequency*i/16000));
const sha=(samples:Float32Array)=>crypto.createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex');
const options=(dir:string)=>({primaryAccountId:'alice',file:path.join(dir,'shared.json'),initializeIfMissing:true});
const mode=process.argv[2];
if(mode==='durable-write'||mode==='durable-read'){
  const dir=process.argv[3],runtime=make(),store=await SharedBrainPersistence.open(runtime,options(dir));
  const expected=path.join(dir,'expected.json');
  if(mode==='durable-write'){
    await store.chat('alice','amar nam alice');await store.chat('bob','amar nam bob');
    const a=signal(220);await store.hearAligned('alice',a,sha(a),undefined,runAlignedEar);await store.close();
    const before=JSON.parse(fs.readFileSync(options(dir).file,'utf8')).payload.conversation;
    const b=signal(330),next=await runtime.hearAligned('alice',b,sha(b),undefined,runAlignedEar);
    fs.writeFileSync(expected,JSON.stringify({before,membranes:runtime.brain.getNeocortex().exportMembraneCheckpoint(),ear:next.earBrainConnection}));
  }else{
    const e=JSON.parse(fs.readFileSync(expected,'utf8'));assert.deepEqual(await runtime.checkpoint(),e.before);
    const bytes=fs.readFileSync(options(dir).file);assert.equal((await store.audioReview('bob')).available,false);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
    const b=signal(330),next=await store.hearAligned('alice',b,sha(b),undefined,runAlignedEar);
    assert.deepEqual(runtime.brain.getNeocortex().exportMembraneCheckpoint(),e.membranes);assert.deepEqual(next.earBrainConnection,e.ear);
    assert.match((await store.chat('bob','amar nam ki?')).brainReply,/“bob”/);await store.close();
  }
}else{
test('single-file transaction rolls language and membranes back on a confirmed pre-write failure',async()=>{
  const dir=temp(),runtime=make();let fail=false;
  const store=await SharedBrainPersistence.open(runtime,{...options(dir),writer:(f,b)=>{if(fail)throw new Error('fixture write failure');atomicWriteFileSync(f,b);}});
  try{
    await store.chat('alice','amar nam alice');const before=await runtime.checkpoint(),bytes=fs.readFileSync(options(dir).file),mem=runtime.brain.getNeocortex().exportMembraneCheckpoint();
    fail=true;await assert.rejects(store.chat('bob','amar nam bob'));assert.deepEqual(await runtime.checkpoint(),before);
    assert.deepEqual(fs.readFileSync(options(dir).file),bytes);assert.deepEqual(runtime.brain.getNeocortex().exportMembraneCheckpoint(),mem);
    fail=false;assert.match((await store.chat('alice','amar nam ki?')).brainReply,/“alice”/);
  }finally{await store.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('error after disk commit does not rewind behind disk and seals further requests until restart',async()=>{
  const dir=temp(),runtime=make();let after=false;
  const store=await SharedBrainPersistence.open(runtime,{...options(dir),writer:(f,b)=>{atomicWriteFileSync(f,b);if(after)throw new Error('fixture late error');}});
  try{
    after=true;await assert.rejects(store.chat('alice','amar nam alice'),/uncertain/);
    assert.ok(JSON.stringify(await runtime.checkpoint()).includes('alice'));
    await assert.rejects(store.chat('bob','amar nam bob'),/unavailable/);await store.close();
    const restored=await SharedBrainPersistence.open(make(),{...options(dir),initializeIfMissing:false});
    try{assert.match((await restored.chat('alice','amar nam ki?')).brainReply,/“alice”/);}finally{await restored.close();}
  }finally{await store.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('exclusive writer lock prevents a second owner without removing the first lock',async()=>{
  const dir=temp(),a=await SharedBrainPersistence.open(make(),options(dir));
  try{await assert.rejects(SharedBrainPersistence.open(make(),options(dir)),/EEXIST/);assert.ok(fs.existsSync(options(dir).file+'.lock'));await a.chat('alice','amar nam alice');}
  finally{await a.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('read-only views neither change revisions nor write a new durable generation',async()=>{
  const dir=temp(),runtime=make();let writes=0;
  const s=await SharedBrainPersistence.open(runtime,{...options(dir),writer:(f,b)=>{writes++;atomicWriteFileSync(f,b);}});
  try{
    await s.chat('alice','the capital of zentara is miralon');const n=writes,before=await runtime.checkpoint(),bytes=fs.readFileSync(options(dir).file);
    await s.audioReview('bob');await s.inquiries('bob');await s.languageReview('bob');await s.status();
    assert.equal(writes,n);assert.deepEqual(await runtime.checkpoint(),before);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('late corrupt membrane rejects the entire persisted bundle before language or cells change',async()=>{
  const dir=temp(),a=await SharedBrainPersistence.open(make(),options(dir));await a.chat('alice','amar nam alice');await a.close();
  const file=options(dir).file,e=JSON.parse(fs.readFileSync(file,'utf8'));
  e.payload.membranes.neurons.at(-1).checkpoint.runtime.timeMs=-1;
  e.sha256=crypto.createHash('sha256').update(JSON.stringify(e.payload)).digest('hex');fs.writeFileSync(file,JSON.stringify(e));
  const r=make(),before=await r.checkpoint(),mem=r.brain.getNeocortex().exportMembraneCheckpoint(),bytes=fs.readFileSync(file);
  try{await assert.rejects(SharedBrainPersistence.open(r,{...options(dir),initializeIfMissing:false}));assert.deepEqual(await r.checkpoint(),before);assert.deepEqual(r.brain.getNeocortex().exportMembraneCheckpoint(),mem);assert.deepEqual(fs.readFileSync(file),bytes);}
  finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('external file modification is not silently overwritten by the next mutation',async()=>{
  const dir=temp(),s=await SharedBrainPersistence.open(make(),options(dir));
  try{fs.appendFileSync(options(dir).file,'\n');const bytes=fs.readFileSync(options(dir).file);await assert.rejects(s.chat('alice','amar nam alice'),/outside/);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);}
  finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('a writer returning success with wrong bytes cannot produce a successful durable acknowledgement',async()=>{
  const dir=temp();let wrong=false;
  const s=await SharedBrainPersistence.open(make(),{...options(dir),writer:(f,b)=>{if(wrong)fs.writeFileSync(f,'{}');else atomicWriteFileSync(f,b);}});
  try{wrong=true;await assert.rejects(s.chat('alice','amar nam alice'),/uncertain/);await assert.rejects(s.save(),/unavailable/);assert.equal(fs.readFileSync(options(dir).file,'utf8'),'{}');}
  finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('stale-looking crash lock is preserved instead of guessing that another writer can be replaced',async()=>{
  const dir=temp(),s=await SharedBrainPersistence.open(make(),options(dir));await s.close();
  const lock=options(dir).file+'.lock',bytes='{"pid":2147483647,"token":"fixture-stale-lock"}';fs.writeFileSync(lock,bytes);
  try{await assert.rejects(SharedBrainPersistence.open(make(),options(dir)),/EEXIST/);assert.equal(fs.readFileSync(lock,'utf8'),bytes);}
  finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('audio cancellation after worker completion rolls back the joint ear-language-membrane generation',async()=>{
  const dir=temp(),r=make(),s=await SharedBrainPersistence.open(r,options(dir));
  try{
    const before=await r.checkpoint(),mem=r.brain.getNeocortex().exportMembraneCheckpoint(),bytes=fs.readFileSync(options(dir).file),abort=new AbortController(),a=signal(220);
    await assert.rejects(s.hearAligned('alice',a,sha(a),undefined,async input=>{const result=await runAlignedEar(input);abort.abort();return result;},abort.signal));
    assert.deepEqual(await r.checkpoint(),before);assert.deepEqual(r.brain.getNeocortex().exportMembraneCheckpoint(),mem);assert.deepEqual(fs.readFileSync(options(dir).file),bytes);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('fresh process resumes the exact next aligned audio from the joint language and membrane file',()=>{
  const dir=temp(),project=fileURLToPath(new URL('../../../',import.meta.url));
  const run=(mode:string)=>execFileSync(process.execPath,['--import','./node_modules/tsx/dist/loader.mjs',fileURLToPath(import.meta.url),mode,dir],{cwd:project,env:{...process.env,NW_DATA_DIR:dir},windowsHide:true,timeout:60000,stdio:['ignore','pipe','pipe']});
  try{run('durable-write');run('durable-read');}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
}
