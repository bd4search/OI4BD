import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {DatabaseSync} from 'node:sqlite';
import {TeacherEventJournal} from '../../server/TeacherEventJournal';
import {TeacherLearningAssessment,LEARNING_PROBES} from '../../server/TeacherLearningAssessment';
import {LocalTeacherRecall} from '../../server/LocalTeacherRecall';
import {localTeacherEvidence} from '../../server/TeacherEvidence';
import {TeacherLab} from '../../server/TeacherLab';
import {LOCAL_TEACHER_MODELS} from '../../server/LocalTeacherProvider';
import {storeTeacherLesson} from '../../server/storeTeacherLesson';
import {EpisodicSemanticMemoryEngine} from '../EpisodicSemanticMemoryEngine';import {ArchiveKnowledgeReplayEngine} from '../ArchiveKnowledgeReplayEngine';
const root=()=>fs.mkdtempSync(path.join(os.tmpdir(),'oi-cycle-'));
test('teacher ledger upgrades format explicitly and rejects unknown future formats',async()=>{
 const dir=root(),file=path.join(dir,'lab.sqlite'),provider={models:async()=>[],chat:async()=>''};let lab=new TeacherLab(file,provider,async()=>({}));
 try{lab.schoolEvent('fixture-history',{kept:true});await lab.close();const db=new DatabaseSync(file);db.exec('PRAGMA user_version=1');db.close();lab=new TeacherLab(file,provider,async()=>({}));assert.equal(lab.report().totalEvents,1);await lab.close();
 const check=new DatabaseSync(file);assert.equal((check.prepare('PRAGMA user_version').get() as any).user_version,2);check.exec('PRAGMA user_version=99');check.close();assert.throws(()=>new TeacherLab(file,provider,async()=>({})),/UNSUPPORTED_TEACHER_DB/);
 }finally{await lab.close();fs.rmSync(dir,{recursive:true,force:true});}
});
function seed(db:DatabaseSync,n=1250){db.exec('CREATE TABLE events(seq INTEGER PRIMARY KEY AUTOINCREMENT,run_id TEXT,at INTEGER,kind TEXT,payload TEXT)');
 db.exec('BEGIN');for(let i=1;i<=n;i++)db.prepare('INSERT INTO events VALUES(?,?,?,?,?)').run(i,'run',i,'test',JSON.stringify({i,bn:'শিক্ষা'}));db.exec('COMMIT');}
test('journal preserves all bytes, cursors, latest windows and monotonic sequence through compression and restart',()=>{
 const dir=root(),file=path.join(dir,'log.sqlite');let db=new DatabaseSync(file);try{seed(db);let j=new TeacherEventJournal(db);const before=db.prepare('SELECT * FROM events ORDER BY seq').all();
 const stats=j.compact(1000,100);assert.equal(stats.archivedEvents,1150);assert.equal(stats.hotEvents,100);assert.equal(stats.totalEvents,1250);db.close();db=new DatabaseSync(file);j=new TeacherEventJournal(db);
 const all=[];let after=0;for(;;){const batch=j.rows(after);if(!batch.length)break;all.push(...batch);after=batch.at(-1)!.seq;}
 assert.equal(JSON.stringify(all),JSON.stringify(before));assert.equal(j.rows(999)[0].seq,1000);assert.equal(j.latest().length,200);assert.equal(j.latest()[0].seq,1051);
 db.prepare('INSERT INTO events(run_id,at,kind,payload) VALUES(?,?,?,?)').run('new',2,'new','{}');assert.equal(j.stats().lastSequence,1251);
 }finally{db.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('journal corruption fails closed; failed archive transaction retains original hot events',()=>{
 const db=new DatabaseSync(':memory:');try{seed(db,12);const j=new TeacherEventJournal(db);
 db.exec("CREATE TRIGGER fail_segment BEFORE INSERT ON teacher_event_segments BEGIN SELECT RAISE(ABORT,'fixture');END");
 assert.throws(()=>j.compact(10,2),/fixture/);assert.equal(j.stats().hotEvents,12);assert.equal(j.stats().archivedEvents,0);db.exec('DROP TRIGGER fail_segment');j.compact(10,2);
 db.exec("UPDATE teacher_event_segments SET sha='bad'");assert.throws(()=>j.rows(0),/INTEGRITY/);assert.equal(j.stats().totalEvents,12);
 }finally{db.close();}
});
test('native SQLite cursors never survive across journal decompression, including forced GC',t=>{
 assert.equal(typeof (globalThis as any).gc,'function','Run with node --expose-gc --import ./node_modules/tsx/dist/loader.mjs --test');
 const db=new DatabaseSync(':memory:');try{seed(db,2250);const journal=new TeacherEventJournal(db),prepare=db.prepare.bind(db);
 (db as any).prepare=(sql:string)=>{const statement=prepare(sql);(statement as any).iterate=()=>{throw Error('NATIVE_CURSOR_MUST_NOT_ESCAPE');};const get=statement.get.bind(statement);(statement as any).get=(...args:any[])=>{const row=get(...args);(globalThis as any).gc?.();return row;};return statement;};
 journal.compact(1000,0);let cursor=0,total=0;for(;;){const rows=journal.rows(cursor);if(!rows.length)break;total+=rows.length;cursor=rows.at(-1)!.seq;}assert.equal(total,2250);assert.equal(journal.latest()[0].seq,2051);
 t.diagnostic('forcedGC='+String(typeof (globalThis as any).gc==='function'));
 }finally{db.close();}
});
test('catalog expands only hash-checked primary-source cards and refuses an added model statement',()=>{
 assert.ok(localTeacherEvidence.cards.length>=28);for(const card of localTeacherEvidence.cards){assert.equal(localTeacherEvidence.verify(card).verified,true);assert.equal(localTeacherEvidence.verify({...card,value:card.value+' Unverified extension.'}).verified,false);}
});
test('prior knowledge read failure or pending replay cannot mutate student memory',()=>{
 let encoded=0;const memory={encode(){encoded++;throw Error('Must not encode');}} as any;
 for(const archive of [{replay(){throw Error('fixture');}},{replay(){},recall(){return {status:'pending'};}}]){
  const receipt=storeTeacherLesson(memory,archive as any,'owner',{key:'math:2+2',value:'4'},{lessonId:'fixture',fingerprint:'fixture',models:[],approval:'verified-arithmetic'});
  assert.equal(receipt.memoryArchived,false);assert.equal(receipt.exactRecall,false);assert.equal((receipt as any).reason,'PRIOR_KNOWLEDGE_NOT_CONFIRMED');
 }assert.equal(encoded,0);
});
test('assessment uses real read-only recall, persists failures honestly and never teaches its probe',async()=>{
 const dir=root(),memory=new EpisodicSemanticMemoryEngine(path.join(dir,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(dir,'index.json'));
 const card=localTeacherEvidence.cards.find(c=>c.id==='bit-definition')!;
 storeTeacherLesson(memory,archive,'founder',{key:card.key,value:card.value},{lessonId:'fixture',fingerprint:'fixture',models:[],approval:'source-backed'});
 const before=JSON.stringify(memory.getState()),entries:any[]=[];let judged=0;
 const recall=new LocalTeacherRecall({embed:async texts=>texts.map(()=>[1,0]),directlyAnswers:async()=>{judged++;return false;}});
 const ledger={assessmentEntries:()=>entries,recordAssessment:(_o:string,_id:string,r:any)=>entries.push(r)};
 const assessment=new TeacherLearningAssessment(ledger,archive,'founder',recall);
 try{await assessment.tick(4);assert.equal(entries.length,0);await assessment.tick(5);assert.equal(entries.length,1);assert.equal(entries[0].passed,false);assert.equal(entries[0].retrievalStatus,'not-direct');
  await assessment.tick(5);assert.equal(entries.length,1);await assessment.tick(10);assert.equal(entries.length,2);assert.equal(judged,2);assert.equal(JSON.stringify(memory.getState()),before);
  assert.ok(LEARNING_PROBES.every(p=>!localTeacherEvidence.cards.some(c=>[c.key,...c.aliases].includes(p.query))));
 }finally{assessment.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('assessment restart uses durable results and another owner cannot receive its passes',async()=>{
 const dir=root(),memory=new EpisodicSemanticMemoryEngine(path.join(dir,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(dir,'index.json'));
 const lab=new TeacherLab(path.join(dir,'lab.sqlite'),{models:async()=>[],chat:async()=>{throw Error('No teacher generation');}},async()=>{throw Error('No apply');});
 const card=localTeacherEvidence.cards.find(c=>c.id==='bit-definition')!;storeTeacherLesson(memory,archive,'founder',{key:card.key,value:card.value},{lessonId:'fixture',fingerprint:'fixture',models:[],approval:'source-backed'});
 const make=(owner:string)=>new TeacherLearningAssessment(lab,archive,owner,new LocalTeacherRecall({embed:async texts=>texts.map(()=>[1,0]),directlyAnswers:async()=>true}));
 let a=make('founder');try{await a.tick(5);a.close();a=make('founder');await a.tick(5);const results=lab.assessmentEntries('founder');assert.equal(results.length,2);assert.equal(new Set(results.map(r=>r.id)).size,2);
 const guest=make('guest');try{await guest.tick(5);assert.equal(lab.assessmentEntries('guest').length,0);}finally{guest.close();}
 }finally{a.close();await lab.close();fs.rmSync(dir,{recursive:true,force:true});}
});
test('training export groups sources across train/test and excludes private/manual assertions and held-out probes',async()=>{
 const dir=root(),provider={models:async()=>LOCAL_TEACHER_MODELS.map(name=>({name,digest:'fixture'})),chat:async(_m:string,_s:string,p:string,_a:AbortSignal,shape?:string)=>{
  const assigned=p.split('do not add or paraphrase facts: ')[1];return shape==='lesson'?JSON.stringify(assigned?JSON.parse(assigned):{key:'math:3+4',value:'7'}):JSON.stringify({decision:'approve',reason:'Fixture review',topicRelevant:true,novel:true});}};
 const memory=new EpisodicSemanticMemoryEngine(path.join(dir,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(dir,'index.json'));
 const lab=new TeacherLab(path.join(dir,'lab.sqlite'),provider,async(owner,lesson,provenance)=>storeTeacherLesson(memory,archive,owner,lesson,provenance));
 try{for(let i=0;i<3;i++){await lab.start('owner',{topic:'Eye anatomy',models:[...LOCAL_TEACHER_MODELS],rounds:1,autoArithmetic:true},{autoReviewed:true});while(lab.activeRunId())await new Promise(r=>setTimeout(r,1));}
 const dataset=lab.trainingDataset('owner');assert.equal(dataset.records.length,3);assert.equal(new Set(dataset.records.map(r=>r.group)).size,1);assert.equal(new Set(dataset.records.map(r=>r.partition)).size,1);assert.deepEqual(lab.trainingDataset('guest').records,[]);
 assert.ok(dataset.records.every(r=>!LEARNING_PROBES.some(p=>p.query===r.key)));assert.equal(dataset.weightsTrained,false);
 const progress=lab.learningProgress('owner',['Eye anatomy','Unknown specialty']);assert.equal(progress.coverage[1].status,'source-gap');assert.equal(progress.assessmentSummary.tested,0);
 }finally{await lab.close();fs.rmSync(dir,{recursive:true,force:true});}
});
