import {TeacherLab,storeTeacherLesson,ArchiveKnowledgeReplayEngine} from './fixtures/trustedTeacherFixture';
import assert from 'node:assert/strict';import {test} from 'node:test';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';import express from 'express';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {validateTeacherLesson,validateTeachableLesson,checkedArithmetic,type TeacherLesson} from '../../server/TeacherLab';
import {LocalTeacherProvider,LOCAL_TEACHER_MODELS,type TeacherProvider} from '../../server/LocalTeacherProvider';
import {teacherLabRouter} from '../../server/TeacherLabRouter';
import {TeacherLabPanel} from '../../components/TeacherLabPanel';
import {EpisodicSemanticMemoryEngine} from '../EpisodicSemanticMemoryEngine';
const config=(autoArithmetic=false,rounds=1)=>({topic:'public arithmetic lesson',models:[...LOCAL_TEACHER_MODELS],rounds,autoArithmetic});
const math:TeacherLesson={key:'math:7+5',value:'12',exercise:{a:7,b:5,op:'+'}};
class FakeProvider implements TeacherProvider {
 calls:Array<{model:string;prompt:string}>=[];
 constructor(public lesson:TeacherLesson={key:'public marker',value:'amber'},public decision='approve'){}
 async models(){return LOCAL_TEACHER_MODELS.map(name=>({name,digest:'test-fixture-digest'}));}
 async chat(model:string,_system:string,prompt:string,_signal:AbortSignal,shape?:string){if(shape==='novelty')return JSON.stringify({relation:'different-information',reason:'Different fixture question.'});this.calls.push({model,prompt});return JSON.stringify(model===LOCAL_TEACHER_MODELS[0]?this.lesson:{decision:this.decision,topicRelevant:true,novel:true,reason:'fixture review, not verification'});}
}
async function idle(lab:TeacherLab){for(let i=0;i<300;i++){if(!(await lab.status()).activeRun)return;await new Promise(r=>setTimeout(r,2));}throw new Error('fixture did not settle');}
async function fixture(work:(lab:TeacherLab,root:string,provider:FakeProvider,calls:unknown[])=>Promise<void>,provider=new FakeProvider()){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-')),calls:unknown[]=[];
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),provider,async(...args)=>{calls.push(args);return {memoryArchived:true};});
 try{await work(lab,root,provider,calls);}finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
}

test('strict teacher schema and independent arithmetic calculation reject wrong values, hidden commands and malformed exercises',()=>{
 assert.equal(checkedArithmetic(math),true);assert.equal(checkedArithmetic({...math,value:'13'}),false);
 assert.equal(checkedArithmetic({key:'math:7+5',value:'12'}),true);
 for(const key of ['math:07+5','math:7+5;run','math:7/5','math:৭+৫','math:10001+1'])assert.equal(checkedArithmetic({key,value:'12'}),false);
 assert.equal(checkedArithmetic({...math,key:'anything'}),false);
 for(const v of [{...math,command:'run-shell'},{...math,key:'x = y'},{...math,value:'a\nb'},
  {...math,exercise:{a:NaN,b:5,op:'+'}},{...math,exercise:{a:1,b:2,op:'/'}}])assert.throws(()=>validateTeacherLesson(v));
});

test('two sequential models generate a proposal, but agreement never automatically applies an ordinary fact',async()=>fixture(async(lab,_root,provider,calls)=>{
 await lab.start('founder',config());await idle(lab);assert.equal(calls.length,0);
 assert.deepEqual(provider.calls.map(c=>c.model),[...LOCAL_TEACHER_MODELS]);
 const lesson=lab.lessons()[0];assert.equal(lesson.status,'pending');
 assert.equal((await lab.status()).independentTruthVerification,false);
 assert.ok(lab.events().some(e=>(e.payload as any).independentFactVerification===false));
 const first=await lab.approve('founder',lesson.id),again=await lab.approve('founder',lesson.id);
 assert.deepEqual(first,again);assert.equal(calls.length,1);assert.equal(lab.lessons()[0].status,'applied');
}));

test('reported placeholders and non-answer teaching descriptions fail quality screening without treating concise facts as invalid',()=>{
 for(const candidate of [{key:'math:aOPb',value:'1.5'},
  {key:'science:everyday_physics',value:'Understanding how simple physics principles explain common household phenomena like why a ball rolls down a hill.'},
  {key:'short memory key',value:'one-line answer'},{key:'math:7+5',value:'13'}])assert.throws(()=>validateTeachableLesson(candidate));
 for(const candidate of [{key:'science:states_of_matter',value:'Water can be solid, liquid, or gas depending on temperature.'},
  {key:'science:water_cycle',value:'Water evaporates from oceans to form clouds, which then release rain.'}])assert.deepEqual(validateTeachableLesson(candidate),candidate);
});

test('an invalid proposal receives one logged repair; the repaired fact is reviewed and still requires founder approval',async()=>{
 const p=new FakeProvider();let proposals=0;const systems:string[]=[];
 p.chat=async(model,system,prompt)=>{systems.push(system);p.calls.push({model,prompt});return JSON.stringify(model===LOCAL_TEACHER_MODELS[0]?
  (++proposals===1?{key:'math:aOPb',value:'1.5'}:{key:'What pulls a falling ball downward?',value:'Gravity pulls a falling ball toward Earth.'}):{decision:'approve',topicRelevant:true,novel:true,reason:'A concise factual answer.'});};
 await fixture(async(lab,_r,_p,calls)=>{await lab.start('founder',{...config(),topic:'Basic science'});await idle(lab);
  assert.equal(proposals,2);assert.equal(calls.length,0);assert.equal(lab.lessons().length,1);assert.equal(lab.lessons()[0].status,'pending');
  const rejected=lab.events().find(e=>e.kind==='proposal-rejected')!;
  assert.equal((rejected.payload as any).code,'INVALID_ARITHMETIC_LESSON');assert.equal((rejected.payload as any).repairScheduled,true);
  assert.ok(systems[0].includes('actual fact'));assert.ok(!systems[0].includes('math:aOPb'));
  assert.ok(systems.at(-1)!.includes('NOT a complete course'));assert.ok(p.calls[1].prompt.includes('failed validation'));
 },p);
});

test('repeated invalid output stops after the bounded repair and never reaches reviewer or memory',async()=>fixture(async(lab,_r,p,calls)=>{
 await lab.start('founder',config());await idle(lab);assert.equal(p.calls.length,2);assert.equal(calls.length,0);assert.equal(lab.lessons().length,0);
 const failures=lab.events().filter(e=>e.kind==='proposal-rejected');assert.equal(failures.length,2);
 assert.equal((failures[1].payload as any).repairScheduled,false);assert.equal((await lab.status()).runs[0].status,'completed');
},new FakeProvider({key:'math:aOPb',value:'1.5'})));

test('automatic teaching is restricted to explicitly enabled, correct, canonical arithmetic',async()=>{
 for(const [lesson,enabled,expected] of [[math,true,1],[{...math,value:'13'},true,0],[math,false,0],
  [{key:'fact',value:'not verified'},true,0]] as Array<[TeacherLesson,boolean,number]>){
  await fixture(async(lab,_r,_p,calls)=>{await lab.start('founder',config(enabled));await idle(lab);assert.equal(calls.length,expected);},new FakeProvider(lesson));
 }
});

test('rejected reviewer result stays rejected and foreign owner cannot approve a pending lesson',async()=>{
 await fixture(async(lab,_r,_p,calls)=>{await lab.start('founder',config());await idle(lab);
  await assert.rejects(()=>lab.approve('guest',lab.lessons()[0].id),/NOT_OWNED/);assert.equal(calls.length,0);
 });
 await fixture(async(lab,_r,_p,calls)=>{await lab.start('founder',config());await idle(lab);
  assert.equal(lab.lessons()[0].status,'rejected');await assert.rejects(()=>lab.approve('founder',lab.lessons()[0].id));assert.equal(calls.length,0);
 },new FakeProvider(math,'reject'));
});

test('realistically mistaken AI review cannot override an explicitly enabled deterministic arithmetic check',async()=>fixture(async(lab,_r,_p,calls)=>{
 await lab.start('founder',config(true));await idle(lab);assert.equal(calls.length,1);assert.equal(lab.lessons()[0].status,'applied');
 assert.equal(lab.lessons()[0].review.decision,'reject');
 assert.ok(lab.events().some(e=>(e.payload as any).reviewerDisagreesWithArithmetic===true));
},new FakeProvider({key:'math:7+5',value:'12'},'reject')));

test('failed application becomes uncertain and must not be replayed after restart',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-uncertain-')),file=path.join(root,'lab.sqlite');let calls=0;
 let lab=new TeacherLab(file,new FakeProvider(),async()=>{calls++;throw new Error('private commit error');});
 try{
  await lab.start('founder',config());await idle(lab);const id=lab.lessons()[0].id;
  await assert.rejects(()=>lab.approve('founder',id),/NOT_CONFIRMED/);assert.equal(lab.lessons()[0].status,'uncertain');
  assert.ok(!JSON.stringify(lab.report()).includes('private commit error'));await lab.close();
  lab=new TeacherLab(file,new FakeProvider(),async()=>{calls++;});
  await assert.rejects(()=>lab.approve('founder',id),/NOT_APPROVABLE/);assert.equal(calls,1);
 }finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('exclusive writer and restart preserve logs; simulated interrupted/applying records fail closed',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-recovery-')),file=path.join(root,'lab.sqlite');let lab=new TeacherLab(file,new FakeProvider(),async()=>({}));
 try{
  assert.throws(()=>new TeacherLab(file,new FakeProvider(),async()=>({})),/WRITER/);
  await lab.start('founder',config());await idle(lab);const before=lab.events();await lab.close();
  const db=new DatabaseSync(file);db.exec("UPDATE runs SET status='running'; UPDATE lessons SET status='applying';");db.close();
  lab=new TeacherLab(file,new FakeProvider(),async()=>{throw new Error('must not run');});
  assert.deepEqual(lab.events(),before);assert.equal((await lab.status()).runs[0].status,'interrupted');assert.equal(lab.lessons()[0].status,'uncertain');
 }finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('reviewed lesson actually reaches existing archived brain memory, with AI provenance and speaker boundary after reopen',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-memory-')),memoryFile=path.join(root,'memory.json'),cursor=path.join(root,'replay.json');
 const memory=new EpisodicSemanticMemoryEngine(memoryFile),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),cursor);
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),new FakeProvider(),async(owner,lesson,p)=>storeTeacherLesson(memory,archive,owner,lesson,p));
 try{
  await lab.start('founder',config());await idle(lab);assert.equal(archive.recall('founder','public marker').status,'unknown');
  const receipt:any=await lab.approve('founder',lab.lessons()[0].id);assert.equal(receipt.memoryArchived,true);assert.equal(receipt.languageWeightsTrained,false);
  assert.equal(archive.recall('founder','public marker').value,'amber');assert.equal(archive.recall('guest','public marker').status,'unknown');
  const count=memory.getState().episodes.length;
  const duplicate=storeTeacherLesson(memory,archive,'founder',lab.lessons()[0].payload,
   {lessonId:'duplicate-fixture',fingerprint:'b'.repeat(64),models:[...LOCAL_TEACHER_MODELS],approval:'founder-reviewed'});
  assert.equal(duplicate.alreadyKnown,true);assert.equal(duplicate.memoryArchived,false);assert.equal(memory.getState().episodes.length,count);
  const source=memory.getState().episodes[0];assert.equal(source.provenance.sourceType,'ai-teacher-reviewed');assert.equal(source.confidence,0);
  assert.match(source.provenance.sourceFingerprint!,/^[a-f0-9]{64}$/);
  const restored=new EpisodicSemanticMemoryEngine(memoryFile),replay=new ArchiveKnowledgeReplayEngine(restored.getArchivePath(),cursor);replay.replay();
  assert.equal(replay.recall('founder','public marker').value,'amber');
 }finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('invalid model selection and spoofed run fields fail before generating or applying anything',async()=>fixture(async(lab,_r,p,calls)=>{
 for(const bad of [{...config(),models:['qwen3:4b','remote-cloud']},{...config(),owner:'guest'},
  {...config(),rounds:21},{...config(),autoArithmetic:'yes'},{...config(),topic:'\nprivate'}])await assert.rejects(()=>lab.start('founder',bad));
 assert.equal(p.calls.length,0);assert.equal(calls.length,0);assert.equal(lab.events().length,0);
}));

test('real local provider fixes loopback URL, disables redirects/tools, bounds generation and does not leak unrelated history',async()=>{
 const old=globalThis.fetch,calls:any[]=[];
 globalThis.fetch=async(url:any,init:any)=>{calls.push({url,init});return new Response(JSON.stringify(String(url).endsWith('/tags')?
  {models:LOCAL_TEACHER_MODELS.map(name=>({name,digest:'fixture'}))}:{done:true,message:{role:'assistant',content:'{"key":"x","value":"y"}'}}));};
 try{
  const p=new LocalTeacherProvider();await p.models();await p.chat('qwen3:4b','teacher','public topic',new AbortController().signal);
  assert.ok(calls.every(c=>c.url.startsWith('http://127.0.0.1:11435/api/')&&c.init.redirect==='error'));
  const body=JSON.parse(calls[1].init.body);assert.equal(body.keep_alive,0);assert.equal(body.options.num_gpu,0);assert.equal(body.stream,false);
  assert.equal(body.messages.length,2);assert.ok(!Object.hasOwn(body,'tools'));
  assert.equal(body.format.type,'object');assert.deepEqual(body.format.required,['key','value']);assert.equal(body.format.additionalProperties,false);
  await p.chat('granite3.3:2b','review','public fact',new AbortController().signal,'review');
  const reviewer=JSON.parse(calls[2].init.body);assert.deepEqual(reviewer.format.required,['decision','reason']);
  await assert.rejects(()=>p.chat('cloud:model','s','p',new AbortController().signal));
 }finally{globalThis.fetch=old;}
});

test('teacher HTTP routes protect logs/actions, require confirmation and export valid NDJSON',async()=>fixture(async(lab)=>{
 const app=express();app.use(express.json());app.use((req,_res,next)=>{const role=req.get('x-test-role');if(role)(req as any).account={id:role==='founder'?'founder':'guest',role};next();});
 app.use('/teachers',teacherLabRouter(lab));const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 const base='http://127.0.0.1:'+(server.address() as any).port+'/teachers';
 try{
  assert.equal((await fetch(base+'/status')).status,401);assert.equal((await fetch(base+'/report.json',{headers:{'x-test-role':'user'}})).status,403);
  for(const route of ['/progress','/training-corpus.json']){assert.equal((await fetch(base+route)).status,401);assert.equal((await fetch(base+route,{headers:{'x-test-role':'user'}})).status,403);}
  const headers={'x-test-role':'founder','Content-Type':'application/json'};
  const progress=await fetch(base+'/progress',{headers});assert.equal(progress.status,200);assert.equal((await progress.json()).languageWeightsTrained,false);
  const corpus=await fetch(base+'/training-corpus.json',{headers});assert.equal(corpus.status,200);assert.equal((await corpus.json()).privateChatsIncluded,false);
  assert.equal((await fetch(base+'/start',{method:'POST',headers,body:JSON.stringify(config())})).status,202);await idle(lab);
  const id=lab.lessons()[0].id;
  assert.equal((await fetch(base+'/lessons/'+id+'/approve',{method:'POST',headers,body:'{}'})).status,400);
  assert.equal((await fetch(base+'/lessons/'+id+'/approve',{method:'POST',headers:{...headers,'sec-fetch-site':'cross-site'},body:'{"confirmed":true}'})).status,403);
  const exported=await fetch(base+'/events.ndjson',{headers});assert.equal(exported.status,200);assert.equal(exported.headers.get('cache-control'),'no-store');
  assert.equal((await exported.text()).trim().split('\n').map(s=>JSON.parse(s)).length,lab.events().length);
 }finally{await new Promise<void>(r=>server.close(()=>r()));}
}));

test('Teacher Lab UI is explicit about limited learning, review, stop and full log export',()=>{
 const html=renderToStaticMarkup(<TeacherLabPanel/>);assert.match(html,/Local AI Teacher Lab/);assert.match(html,/events.ndjson/);
 assert.match(html,/Report JSON/);assert.match(html,/ভাষার weights/);assert.match(html,/browser বন্ধ/);
});

test('stop cancels in-flight generation, keeps durable events and never applies a half-generated lesson',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-stop-'));let calls=0,started=false;
 const p:TeacherProvider={models:async()=>LOCAL_TEACHER_MODELS.map(name=>({name,digest:'fixture'})),
  chat:async(_m,_s,_p,signal)=>{started=true;return new Promise((_resolve,reject)=>signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true}));}};
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),p,async()=>{calls++;});
 try{await lab.start('founder',config());for(let i=0;i<100&&!started;i++)await new Promise(r=>setTimeout(r,1));assert.equal(started,true);
  await lab.stop();assert.equal((await lab.status()).activeRun,null);assert.equal((await lab.status()).runs[0].status,'stopped');assert.equal(calls,0);
  assert.equal(lab.lessons().length,0);assert.equal(lab.events().at(-1)!.kind,'stopped');
 }finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('concurrent approvals execute one application and shutdown waits for its commit result',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-teacher-close-'));let calls=0,finish!:(x:unknown)=>void;
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),new FakeProvider(),async()=>{calls++;return new Promise(resolve=>{finish=resolve;});});
 try{await lab.start('founder',config());await idle(lab);const id=lab.lessons()[0].id;
  const application=lab.approve('founder',id);await assert.rejects(()=>lab.approve('founder',id),/NOT_APPROVABLE/);
  let closed=false;const closing=lab.close().then(()=>{closed=true;});await new Promise(r=>setTimeout(r,5));assert.equal(closed,false);
  finish({memoryArchived:true});await application;await closing;assert.equal(calls,1);assert.equal(closed,true);
 }finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('duplicate generated lessons are logged without silent reinforcement or deletion',async()=>fixture(async(lab,_r,_p,calls)=>{
 await lab.start('founder',config(true,3));await idle(lab);assert.equal(lab.lessons().length,1);
 const duplicates=lab.events().filter(e=>e.kind==='duplicate-proposal');assert.equal(duplicates.length,4);assert.equal(duplicates.filter(e=>(e.payload as any).repairScheduled).length,2);assert.equal(calls.length,1);
},new FakeProvider(math)));

test('paged durable log and full NDJSON export retain compressed history without dropping events',async()=>{
 const p=new FakeProvider();let next=0;p.chat=async(model,_s,_p,_signal,shape)=>shape==='novelty'?JSON.stringify({relation:'different-information',reason:'Different fixture question.'}):JSON.stringify(model===LOCAL_TEACHER_MODELS[0]?{key:'public key '+(++next),value:'public value'}:{decision:'approve',topicRelevant:true,novel:true,reason:'fixture review'});
 await fixture(async(lab,root)=>{
  // Each 20-lesson run emits 62 events; four runs really cross the 200-row page.
  for(let run=0;run<4;run++){await lab.start('founder',config(false,20));await idle(lab);}
  const db=new DatabaseSync(path.join(root,'lab.sqlite'));try{db.exec('BEGIN');for(let i=0;i<5000;i++)db.prepare('INSERT INTO events(run_id,at,kind,payload) VALUES(?,?,?,?)').run('school',i,'fixture-archive',JSON.stringify({i}));db.exec('COMMIT');}finally{db.close();}
  const totalBefore=lab.report().totalEvents;const compacted=lab.maintainJournal();assert.ok(compacted.archivedEvents>0);assert.equal(compacted.totalEvents,totalBefore);
  const report=lab.report();assert.equal(report.moreEventsAvailable,true);assert.equal(report.exportedEvents.length,200);
  let all:any[]=[],cursor=0;for(;;){const rows=lab.events(cursor);if(!rows.length)break;all.push(...rows);cursor=Number(rows.at(-1)!.seq);}
  assert.equal(all.length,report.totalEvents);assert.equal(new Set(all.map(e=>e.seq)).size,all.length);
  const app=express();app.use((req,_res,next)=>{(req as any).account={id:'founder',role:'founder'};next();});app.use(teacherLabRouter(lab));
  const server=app.listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
  try{const response=await fetch('http://127.0.0.1:'+(server.address() as any).port+'/events.ndjson');
   const exported=(await response.text()).trim().split('\n').map(s=>JSON.parse(s));assert.deepEqual(exported,all);
  }finally{await new Promise<void>(r=>server.close(()=>r()));}
 },p);
});
