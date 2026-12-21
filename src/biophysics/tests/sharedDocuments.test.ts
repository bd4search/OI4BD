import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {OrganicBrain} from '../OrganicBrain';
import {SharedDocumentMemory} from '../SharedDocumentMemory';
import {SharedBrainPersistence} from '../SharedBrainPersistence';
import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';
import {atomicWriteFileSync} from '../../utils/atomicWriteFile';
import type {DocumentDetail} from '../DocumentLearningEngine';
const jobA='00000000-0000-4000-8000-000000000001',jobB='00000000-0000-4000-8000-000000000002';
const digest=crypto.createHash('sha256').update('fixture-source').digest('hex');
const fixture=()=>({documents:[['Private notebook',{title:'Private notebook',fileType:'text/plain',learnedAt:'2026-10-25T00:00:00Z',factCount:1,
  facts:[{conceptId:'doc_private',topic:'amber',statement:'The amber marker is violet.',keywords:['amber','marker'],vector:[1,0,0,0,0,0,0,0],synapticWeight:1}]}]] as Array<[string,DocumentDetail]>,
  cellular:{version:2,concepts:[],hippocampus:{timeMs:0,nextDG:1,assemblies:[],synapses:[],distributedEngrams:[]}}});
const make=()=>new SharedBrainConversationEngine('main',['alice','bob'],new OrganicBrain());
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'oi-shared-docs-'));

test('document sources, seeds and lexical recall stay speaker-local; returned and input values are detached',()=>{
  const ledger=new SharedDocumentMemory(new Set(['alice','bob'])),f=fixture();
  ledger.commit('alice',jobA,digest,0,f.documents,f.cellular);
  f.documents[0][1].facts[0].statement='external mutation';
  assert.equal(ledger.recall('alice','amber').matches[0].statement,'The amber marker is violet.');
  assert.deepEqual(ledger.recall('bob','amber').matches,[]);assert.equal(ledger.seed('bob').revision,0);
  const out=ledger.documents('alice');out[0].facts[0].statement='mutated returned view';assert.match(ledger.documents('alice')[0].facts[0].statement,/amber/);
  const cp=ledger.checkpoint();assert.equal(cp.owners[0].accountId,'alice');assert.equal(cp.owners[0].jobs[0].sourceSha256,digest);
  assert.throws(()=>ledger.recall('mallory','amber'),/Unauthorized/);
});
test('idempotent replay does not advance revision; conflicting replay and stale baseline cannot overwrite learning',()=>{
  const ledger=new SharedDocumentMemory(new Set(['alice','bob'])),f=fixture();
  ledger.commit('alice',jobA,digest,0,f.documents,f.cellular);
  assert.deepEqual(ledger.commit('alice',jobA,digest,0,f.documents,f.cellular),{duplicate:true,revision:1});
  const before=ledger.checkpoint();
  assert.throws(()=>ledger.commit('alice',jobA,'f'.repeat(64),0,f.documents,f.cellular),/Conflicting/);
  assert.throws(()=>ledger.commit('alice',jobB,digest,0,f.documents,f.cellular),/Stale/);
  assert.deepEqual(ledger.checkpoint(),before);
});
test('late foreign-owner/corrupt document restore is rejected without partial state changes',()=>{
  const ledger=new SharedDocumentMemory(new Set(['alice','bob'])),f=fixture();ledger.commit('alice',jobA,digest,0,f.documents,f.cellular);
  const before=ledger.checkpoint(),bad=ledger.checkpoint();bad.owners.push({...bad.owners[0],accountId:'mallory'});
  assert.throws(()=>ledger.restore(bad));assert.deepEqual(ledger.checkpoint(),before);
  const malformed=ledger.checkpoint();malformed.owners[0].jobs[0].cellular.version=999;assert.throws(()=>ledger.restore(malformed));assert.deepEqual(ledger.checkpoint(),before);
});
test('same generation document write rollback leaves conversation/membranes/file untouched and allows retry',async()=>{
  const dir=temp(),file=path.join(dir,'session.json'),runtime=make();let fail=false;
  const s=await SharedBrainPersistence.open(runtime,{primaryAccountId:'alice',file,initializeIfMissing:true,writer:(f,b)=>{if(fail)throw new Error('disk failure');atomicWriteFileSync(f,b);}});
  try{
    await s.chat('alice','amar nam alice');const before=fs.readFileSync(file),cp=await runtime.checkpoint(),mem=runtime.brain.getNeocortex().exportMembraneCheckpoint(),f=fixture();
    fail=true;await assert.rejects(s.commitDocuments('alice',jobA,digest,0,f.documents,f.cellular));
    assert.deepEqual(await s.learnedDocuments('alice'),[]);assert.deepEqual(await runtime.checkpoint(),cp);assert.deepEqual(runtime.brain.getNeocortex().exportMembraneCheckpoint(),mem);assert.deepEqual(fs.readFileSync(file),before);
    fail=false;await s.commitDocuments('alice',jobA,digest,0,f.documents,f.cellular);assert.equal(await s.documentCommitted('alice',jobA),true);
    const bytes=fs.readFileSync(file);await s.commitDocuments('alice',jobA,digest,0,f.documents,f.cellular);assert.deepEqual(fs.readFileSync(file),bytes);
    assert.equal((await s.learnedDocuments('bob')).length,0);await s.close();
    const restored=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:false});
    try{assert.match((await restored.chat('alice','document: amber marker')).brainReply,/amber marker/);assert.doesNotMatch((await restored.chat('bob','document: amber marker')).brainReply,/amber marker/);}finally{await restored.close();}
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('legacy v1 file is read without rewrite; explicit next mutation upgrades without legacy document import',async()=>{
  const dir=temp(),file=path.join(dir,'session.json');let s=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:true});
  try{
    await s.close();const e=JSON.parse(fs.readFileSync(file,'utf8'));delete e.payload.documents;delete e.payload.archive;delete e.payload.learning;e.payload.schema='oi.shared-session-bundle.v1';e.payload.scope='conversation-and-cortical-membranes-not-full-brain';e.sha256=crypto.createHash('sha256').update(JSON.stringify(e.payload)).digest('hex');
    fs.writeFileSync(file,JSON.stringify(e));const old=fs.readFileSync(file);
    s=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:false});
    assert.deepEqual(await s.learnedDocuments('alice'),[]);assert.deepEqual(fs.readFileSync(file),old);
    await s.chat('alice','amar nam alice');assert.equal(JSON.parse(fs.readFileSync(file,'utf8')).payload.schema,'oi.shared-session-bundle.v4');
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('unrelated chat does not stale a document seed, but another document generation does',async()=>{
  const dir=temp(),file=path.join(dir,'session.json'),s=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:true});
  try{
    const seed=await s.documentSeed('alice'),f=fixture();await s.chat('bob','amar nam bob');
    await s.commitDocuments('alice',jobA,digest,seed.revision,f.documents,f.cellular);
    const before=fs.readFileSync(file);await assert.rejects(s.commitDocuments('alice',jobB,digest,seed.revision,f.documents,f.cellular),/Stale/);
    assert.deepEqual(fs.readFileSync(file),before);assert.match((await s.chat('bob','amar nam ki?')).brainReply,/“bob”/);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('late document corruption is checked before restoring a different language generation',async()=>{
  const dir=temp(),file=path.join(dir,'session.json'),s=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:true});
  try{
    const f=fixture();await s.chat('alice','amar nam alice');await s.commitDocuments('alice',jobA,digest,0,f.documents,f.cellular);await s.close();
    const e=JSON.parse(fs.readFileSync(file,'utf8'));e.payload.documents.owners[0].jobs[0].cellular.version=999;
    e.sha256=crypto.createHash('sha256').update(JSON.stringify(e.payload)).digest('hex');fs.writeFileSync(file,JSON.stringify(e));
    const runtime=make();await runtime.chat('bob','amar nam bob');const before=await runtime.checkpoint(),mem=runtime.brain.getNeocortex().exportMembraneCheckpoint();
    await assert.rejects(SharedBrainPersistence.open(runtime,{primaryAccountId:'alice',file,initializeIfMissing:false}));
    assert.deepEqual(await runtime.checkpoint(),before);assert.deepEqual(runtime.brain.getNeocortex().exportMembraneCheckpoint(),mem);
    assert.equal(fs.existsSync(file+'.lock'),false);
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('error after durable document write seals instead of rewinding behind committed data',async()=>{
  const dir=temp(),file=path.join(dir,'session.json');let late=false;
  const s=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:true,writer:(f,b)=>{atomicWriteFileSync(f,b);if(late)throw new Error('lost ack');}});
  try{
    late=true;const f=fixture();await assert.rejects(s.commitDocuments('alice',jobA,digest,0,f.documents,f.cellular),/uncertain/);
    await assert.rejects(s.chat('alice','hello'),/unavailable/);await s.close();
    const next=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:false});
    try{assert.equal(await next.documentCommitted('alice',jobA),true);assert.match((await next.chat('alice','document: amber marker')).brainReply,/amber marker/);}finally{await next.close();}
  }finally{await s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
