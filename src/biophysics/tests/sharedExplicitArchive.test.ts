import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {SharedExplicitArchive} from '../SharedExplicitArchive';
import {SharedBrainPersistence} from '../SharedBrainPersistence';
import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';
import {OrganicBrain} from '../OrganicBrain';
import {EpisodicSemanticMemoryEngine} from '../EpisodicSemanticMemoryEngine';
import {atomicWriteFileSync} from '../../utils/atomicWriteFile';
const id=()=>crypto.randomUUID();
const archive=()=>new SharedExplicitArchive('main',new Set(['alice','bob']),'alice');
const runtime=()=>new SharedBrainConversationEngine('main',['alice','bob'],new OrganicBrain());
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'oi-shared-archive-'));

test('private claims preserve actual speaker/source and distinguish ASCII and Bengali numeric keys',()=>{
  const a=archive();a.append('alice',id(),{kind:'assert',key:'marker 0',value:'ASCII zero'});a.append('alice',id(),{kind:'assert',key:'marker ০',value:'বাংলা শূন্য'});
  a.append('alice',id(),{kind:'assert',key:'cafe\u0301',value:'normalized'});
  assert.equal(a.recall('alice','marker 0').value,'ASCII zero');assert.equal(a.recall('alice','marker ০').value,'বাংলা শূন্য');assert.equal(a.recall('alice','café').value,'normalized');
  assert.equal(a.recall('bob','marker 0').status,'unknown');assert.throws(()=>a.recall('mallory','marker 0'));
  const e=a.recall('alice','marker 0').evidence[0];assert.equal(e.source.speakerId,'account:alice');assert.equal(e.source.brainId,'main');assert.equal(e.source.authority,'authenticated-account-input');
});
test('only explicit primary-reviewed general claims are shared; obvious personal keys fail closed',()=>{
  const a=archive(),claim={kind:'assert' as const,key:'national fruit',value:'jackfruit',visibility:'shared-general' as const,confirmedGeneral:true};
  assert.throws(()=>a.append('bob',id(),claim));assert.throws(()=>a.append('alice',id(),{...claim,confirmedGeneral:false}));
  assert.throws(()=>a.append('alice',id(),{...claim,key:'my name'}));assert.throws(()=>a.append('alice',id(),{...claim,key:'আমার নাম'}));
  a.append('alice',id(),claim);assert.equal(a.recall('bob','national fruit').value,'jackfruit');assert.deepEqual(a.status('bob').automaticGeneralPublication,false);
});
test('corrections and withdrawals retain history, reject stale/foreign ownership and never resurrect old values',()=>{
  const a=archive(),first=a.append('alice',id(),{kind:'assert',key:'marker',value:'red'});
  assert.throws(()=>a.append('bob',id(),{kind:'assert',key:'marker',value:'stolen',previousEpisodeId:first.episodeId}));
  const next=a.append('alice',id(),{kind:'assert',key:'marker',value:'blue',previousEpisodeId:first.episodeId});
  assert.equal(a.recall('alice','marker').value,'blue');assert.equal(a.history('alice',first.episodeId).length,2);assert.deepEqual(a.history('bob',first.episodeId),[]);
  assert.throws(()=>a.append('alice',id(),{kind:'withdraw',previousEpisodeId:first.episodeId}),/Stale/);
  a.append('alice',id(),{kind:'withdraw',previousEpisodeId:next.episodeId});assert.equal(a.recall('alice','marker').status,'unknown');assert.equal(a.history('alice',next.episodeId).length,3);
});
test('idempotent operations preserve one observation; conflicting operation IDs cannot change scope or evidence',()=>{
  const a=archive(),op=id(),request={kind:'assert' as const,key:'marker',value:'red'};const first=a.append('alice',op,request);
  assert.equal(a.append('alice',op,request).duplicate,true);assert.equal(a.recall('alice','marker').evidenceCount,1);
  const before=a.checkpoint();assert.throws(()=>a.append('alice',op,{...request,value:'different'}),/Conflicting/);assert.deepEqual(a.checkpoint(),before);
  a.append('alice',id(),{kind:'withdraw',previousEpisodeId:first.episodeId});assert.equal(a.append('alice',op,request).duplicate,true);assert.equal(a.recall('alice','marker').status,'unknown');
});
test('independent contradictory roots abstain and evidence truncation is explicit, never truth by vote',()=>{
  const a=archive();for(let i=0;i<10;i++)a.append('alice',id(),{kind:'assert',key:'marker',value:i===0?'red':'blue'});
  const r=a.recall('alice','marker');assert.equal(r.status,'conflict');assert.equal(r.value,null);assert.equal(r.evidenceCount,10);assert.equal(r.evidence.length,8);assert.equal(r.evidenceTruncated,true);
});
test('invalid source, brain, revision, duplicate observation and malformed checkpoints cannot partially restore',()=>{
  const a=archive();a.append('alice',id(),{kind:'assert',key:'marker',value:'red'});const before=a.checkpoint();
  for(const change of [(x:any)=>{x.events[0].source.brainId='foreign';},(x:any)=>{x.events[0].revision=9;},(x:any)=>{x.events.push(x.events[0]);},
    (x:any)=>{x.events[0].value='bad\nrecord';},(x:any)=>{x.events[0].source.speakerId='account:bob';}]){
    const bad=a.checkpoint();change(bad);assert.throws(()=>a.restore(bad));assert.deepEqual(a.checkpoint(),before);
  }
  const view=a.recall('alice','marker');view.evidence[0].value='outside mutation';assert.equal(a.recall('alice','marker').value,'red');
});
test('shared chat command is private, source-attributed, idempotent and does not leak into general semantic learning',async()=>{
  const dir=temp(),file=path.join(dir,'session.json'),r=runtime(),s=await SharedBrainPersistence.open(r,{primaryAccountId:'alice',file,initializeIfMissing:true});
  try{
    const op=id(),command='remember: private note = the capital of secretland is hidden-city';
    await s.chat('alice',command,undefined,op);const bytes=fs.readFileSync(file),cp=await r.checkpoint();
    await s.chat('alice',command,undefined,op);assert.deepEqual(fs.readFileSync(file),bytes);assert.deepEqual(await r.checkpoint(),cp);
    assert.match((await s.chat('alice','recall: private note')).brainReply,/hidden-city/);assert.doesNotMatch((await s.chat('bob','recall: private note')).brainReply,/hidden-city/);
    assert.doesNotMatch((await s.chat('bob','what is the capital of secretland?')).brainReply,/hidden-city/);
    const actual=await s.archiveRecall('alice','private note');assert.equal(actual.evidence[0].source.observationId,op);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('pre-write failure rolls archive/language/membranes back together; retry can commit without phantom evidence',async()=>{
  const dir=temp(),file=path.join(dir,'session.json'),r=runtime();let fail=false;
  const s=await SharedBrainPersistence.open(r,{primaryAccountId:'alice',file,initializeIfMissing:true,writer:(f,b)=>{if(fail)throw new Error('disk failure');atomicWriteFileSync(f,b);}});
  try{
    const before=await r.checkpoint(),mem=r.brain.getNeocortex().exportMembraneCheckpoint(),bytes=fs.readFileSync(file),op=id();fail=true;
    await assert.rejects(s.chat('alice','remember: marker = red',undefined,op));assert.equal((await s.archiveRecall('alice','marker')).status,'unknown');
    assert.deepEqual(await r.checkpoint(),before);assert.deepEqual(r.brain.getNeocortex().exportMembraneCheckpoint(),mem);assert.deepEqual(fs.readFileSync(file),bytes);
    fail=false;await s.chat('alice','remember: marker = red',undefined,op);assert.equal((await s.archiveRecall('alice','marker')).evidenceCount,1);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('an explicit archive turn cancels only its speaker stale identity confirmation without interpreting the claim',async()=>{
  const dir=temp(),file=path.join(dir,'session.json'),s=await SharedBrainPersistence.open(runtime(),{primaryAccountId:'alice',file,initializeIfMissing:true});
  try{
    await s.chat('alice','amar nam alice');await s.chat('alice','amar nam changed');await s.chat('bob','amar nam bob');await s.chat('bob','amar nam robert');
    await s.chat('alice','remember: private marker = amber');await s.chat('alice','yes');
    assert.match((await s.chat('alice','amar nam ki?')).brainReply,/“alice”/);
    await s.chat('bob','yes');assert.match((await s.chat('bob','amar nam ki?')).brainReply,/“robert”/);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('lost acknowledgement seals after durable write; restart recovers archive and same-key retry adds no event',async()=>{
  const dir=temp(),file=path.join(dir,'session.json');let late=false;
  const s=await SharedBrainPersistence.open(runtime(),{primaryAccountId:'alice',file,initializeIfMissing:true,writer:(f,b)=>{atomicWriteFileSync(f,b);if(late)throw new Error('lost ack');}});
  try{
    const op=id();late=true;await assert.rejects(s.chat('alice','remember: marker = red',undefined,op),/uncertain/);await assert.rejects(s.archiveStatus('alice'),/unavailable/);await s.close();
    const next=await SharedBrainPersistence.open(runtime(),{primaryAccountId:'alice',file,initializeIfMissing:false});
    try{const bytes=fs.readFileSync(file);await next.chat('alice','remember: marker = red',undefined,op);assert.deepEqual(fs.readFileSync(file),bytes);assert.equal((await next.archiveRecall('alice','marker')).evidenceCount,1);}finally{await next.close();}
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('late archive corruption is rejected before language/membrane restoration',async()=>{
  const dir=temp(),file=path.join(dir,'session.json'),s=await SharedBrainPersistence.open(runtime(),{primaryAccountId:'alice',file,initializeIfMissing:true});
  try{
    await s.chat('alice','remember: marker = red');await s.close();const e=JSON.parse(fs.readFileSync(file,'utf8'));e.payload.archive.events[0].source.brainId='foreign';e.sha256=crypto.createHash('sha256').update(JSON.stringify(e.payload)).digest('hex');fs.writeFileSync(file,JSON.stringify(e));
    const r=runtime();await r.chat('bob','amar nam bob');const before=await r.checkpoint(),mem=r.brain.getNeocortex().exportMembraneCheckpoint();
    await assert.rejects(SharedBrainPersistence.open(r,{primaryAccountId:'alice',file,initializeIfMissing:false}));assert.deepEqual(await r.checkpoint(),before);assert.deepEqual(r.brain.getNeocortex().exportMembraneCheckpoint(),mem);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('legacy v2 upgrade is read-only until mutation; old missing archive is never silently imported',async()=>{
  const dir=temp(),file=path.join(dir,'session.json');let s=await SharedBrainPersistence.open(runtime(),{primaryAccountId:'alice',file,initializeIfMissing:true});
  try{
    await s.close();const e=JSON.parse(fs.readFileSync(file,'utf8'));delete e.payload.archive;delete e.payload.learning;e.payload.schema='oi.shared-session-bundle.v2';e.payload.scope='conversation-documents-and-cortical-membranes-not-full-brain';e.sha256=crypto.createHash('sha256').update(JSON.stringify(e.payload)).digest('hex');fs.writeFileSync(file,JSON.stringify(e));const old=fs.readFileSync(file);
    s=await SharedBrainPersistence.open(runtime(),{primaryAccountId:'alice',file,initializeIfMissing:false});assert.deepEqual(fs.readFileSync(file),old);assert.equal((await s.archiveStatus('alice')).legacyArchiveImported,false);
    await s.chat('alice','remember: marker = red');assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).payload.schema,'oi.shared-session-bundle.v4');
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('read-only legacy engine cannot repair missing JSONL, write cache or encode a new episode',()=>{
  const dir=temp(),file=path.join(dir,'legacy.json');
  try{
    const old=new EpisodicSemanticMemoryEngine(file);old.encode({signalType:'test',payload:{accountId:'alice',message:'remember: marker = red'},goal:'learn',lesson:'fixture',outcome:'recorded'});
    const cache=fs.readFileSync(file);fs.unlinkSync(old.getArchivePath());
    const view=new EpisodicSemanticMemoryEngine(file,{readOnly:true}),state=view.getState();assert.deepEqual(fs.readFileSync(file),cache);assert.equal(fs.existsSync(old.getArchivePath()),false);
    assert.throws(()=>view.encode({signalType:'test',payload:{},goal:'learn',lesson:'fixture',outcome:'recorded'}),/read-only/);assert.deepEqual(view.getState(),state);assert.deepEqual(fs.readFileSync(file),cache);
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
