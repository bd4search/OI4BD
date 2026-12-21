import {TeacherLab,storeTeacherLesson,ArchiveKnowledgeReplayEngine} from './fixtures/trustedTeacherFixture';
import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {DatabaseSync} from 'node:sqlite';import {type TeacherLesson} from '../../server/TeacherLab';
import {TeacherSchool,validateSchoolConfig,shouldRunTeacherSchool,type SchoolConfig} from '../../server/TeacherSchool';import {LOCAL_TEACHER_MODELS,type TeacherProvider} from '../../server/LocalTeacherProvider';
import {EpisodicSemanticMemoryEngine} from '../EpisodicSemanticMemoryEngine';
class Provider implements TeacherProvider {
 count=0;block=false;decision='approve';calls:string[]=[];
 async models(){return LOCAL_TEACHER_MODELS.map(name=>({name,digest:'fixture'}));}
 async chat(model:string,_s:string,prompt:string,signal:AbortSignal,purpose?:string){this.calls.push(prompt);
  if(this.block)return new Promise<string>((_r,reject)=>{if(signal.aborted)reject(new Error('aborted'));else signal.addEventListener('abort',()=>reject(new Error('aborted')),{once:true});});
  if(purpose==='novelty')return JSON.stringify({relation:'different-information',reason:'Different fixture question.'});
  return JSON.stringify(purpose==='lesson'?{key:'What is public fixture marker '+(++this.count)+'?',value:'Public fixture answer '+this.count}:{decision:this.decision,topicRelevant:true,novel:true,reason:'fixture review, not verified truth'});
 }
}
const config=(overrides:Partial<SchoolConfig>={}):SchoolConfig=>({enabled:true,intervalMinutes:1,roundsPerCycle:1,autoApplyReviewed:true,topics:['public topic alpha','public topic beta'],...overrides});
test('real loopback laptop controller runs teachers while ordinary isolated fixtures remain dormant',()=>{
 assert.equal(shouldRunTeacherSchool({NW_INTEGRATION_LOOPBACK_ONLY:'1',NW_LOCAL_CONTROLLER:'1'}),true);
 assert.equal(shouldRunTeacherSchool({NW_INTEGRATION_LOOPBACK_ONLY:'1'}),false);
 assert.equal(shouldRunTeacherSchool({NW_INTEGRATION_LOOPBACK_ONLY:'1',NW_TEST_TEACHER_SCHOOL:'1'}),true);
});
async function idle(lab:TeacherLab){for(let i=0;i<200;i++){if(!lab.activeRunId())return;await new Promise(r=>setTimeout(r,2));}throw new Error('Fixture did not settle');}
async function fixture(work:(f:{root:string;lab:TeacherLab;school:TeacherSchool;provider:Provider;calls:any[];advance:(ms:number)=>void})=>Promise<void>){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-school-'));let clock=100000;
 const provider=new Provider(),calls:any[]=[];const lab=new TeacherLab(path.join(root,'lab.sqlite'),provider,async(...args)=>{calls.push(args);return {memoryArchived:true,exactRecall:true};});
 const school=new TeacherSchool(path.join(root,'school.sqlite'),lab,'founder',()=>clock,()=>true);
 try{await work({root,lab,school,provider,calls,advance:ms=>{clock+=ms;}});}finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
}
test('continuous teaching prioritizes queued topics, rotates curriculum, and records machine rather than human approval',async()=>fixture(async({school,lab,calls,advance})=>{
 await school.configure('founder',config());school.enqueue('founder',{topic:'the topic selected by the user'});
 await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,1);assert.equal(calls[0][2].approval,'source-backed');
 assert.equal(school.status().jobs[0].status,'completed');assert.equal((await lab.status()).runs[0].topic,'the topic selected by the user');
 advance(60001);await school.tick();await idle(lab);await school.tick();assert.equal((await lab.status()).runs[0].topic,'public topic alpha');
 advance(60001);await school.tick();await idle(lab);await school.tick();assert.equal((await lab.status()).runs[0].topic,'public topic beta');
 assert.equal(calls.length,3);const finished=lab.events().filter(e=>e.kind==='school-cycle-finished');assert.equal((finished[0].payload as any).assessment.readbackConfirmed,1);
}));
test('paused schools and ownership/schema checks cannot launch or spoof lessons',async()=>fixture(async({school,lab,calls,advance})=>{
 assert.throws(()=>school.enqueue('guest',{topic:'anything'}),/NOT_OWNED/);
 for(const bad of [{...config(),owner:'guest'},{...config(),intervalMinutes:-1},{...config(),roundsPerCycle:4},{...config(),topics:['a\nb']}])await assert.rejects(()=>school.configure('founder',bad));
 assert.throws(()=>validateSchoolConfig({...config(),enabled:'yes'}));
 await school.configure('founder',config({enabled:false}));school.enqueue('founder',{topic:'queued while paused'});advance(3600000);await school.tick();assert.equal(calls.length,0);assert.equal(lab.activeRunId(),null);
 await school.configure('founder',config());await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,1);
}));
test('interactive preemption defers a manual topic, respects quiet time, and never applies an interrupted generation',async()=>fixture(async({school,lab,provider,calls,advance})=>{
 provider.block=true;await school.configure('founder',config());school.enqueue('founder',{topic:'defer for chat'});await school.tick();
 assert.ok(lab.activeRunId());school.interactive();await idle(lab);await new Promise(r=>setTimeout(r,5));
 assert.equal(calls.length,0);assert.equal(school.status().jobs[0].status,'queued');provider.block=false;
 advance(29000);await school.tick();assert.equal(calls.length,0);assert.equal(lab.activeRunId(),null);
 advance(2000);await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,1);assert.equal(school.status().jobs[0].attempts,2);
}));
test('review rejection and explicit manual-review mode do not automatically archive ordinary facts',async()=>fixture(async({school,lab,provider,calls,advance})=>{
 provider.decision='reject';await school.configure('founder',config());await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,0);assert.equal(lab.lessons()[0].status,'rejected');
 provider.decision='approve';await school.configure('founder',config({autoApplyReviewed:false}));advance(60001);await school.tick();await idle(lab);await school.tick();
 assert.equal(calls.length,0);const pending=lab.lessons()[0];assert.equal(pending.status,'pending');await lab.approve('founder',pending.id);assert.equal(calls[0][2].approval,'founder-reviewed');
}));
test('schedule and queued user topics survive restart; an uncertain interrupted commit pauses instead of replaying',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-school-recovery-')),labFile=path.join(root,'lab.sqlite'),schoolFile=path.join(root,'school.sqlite');let clock=100000,calls=0;
 const p=new Provider();let lab=new TeacherLab(labFile,p,async()=>{calls++;return {memoryArchived:true,exactRecall:true};});let school=new TeacherSchool(schoolFile,lab,'founder',()=>clock,()=>true);
 try{
  await school.configure('founder',config());school.enqueue('founder',{topic:'persisted queued topic'});await school.close();await lab.close();
  lab=new TeacherLab(labFile,p,async()=>{calls++;return {memoryArchived:true,exactRecall:true};});school=new TeacherSchool(schoolFile,lab,'founder',()=>clock,()=>true);
  await school.tick();assert.equal(calls,0);clock+=30001;await school.tick();await idle(lab);await school.tick();assert.equal(calls,1);
  const id=(await lab.status()).runs[0].id;await school.close();await lab.close();
  const ld=new DatabaseSync(labFile);ld.exec("UPDATE runs SET status='running'; UPDATE lessons SET status='applying';");ld.close();
  const sd=new DatabaseSync(schoolFile);const row=sd.prepare('SELECT state FROM settings').get() as any;const state=JSON.parse(row.state);state.activeRun=id;
  sd.prepare('UPDATE settings SET state=?').run(JSON.stringify(state));sd.exec("UPDATE jobs SET status='running'");sd.close();
  lab=new TeacherLab(labFile,p,async()=>{calls++;return {};});school=new TeacherSchool(schoolFile,lab,'founder',()=>clock,()=>true);
  assert.equal(school.status().enabled,false);assert.equal(school.status().lastError,'APPLICATION_UNCERTAIN');clock+=3600000;await school.tick();assert.equal(calls,1);assert.equal(lab.lessons()[0].status,'uncertain');
 }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});
test('exclusive school writer and capacity guards preserve state instead of unbounded retries or disk filling',async()=>fixture(async({root,school,lab,calls})=>{
 assert.throws(()=>new TeacherSchool(path.join(root,'school.sqlite'),lab,'founder'),/WRITER/);
 await school.configure('founder',config());const count=lab.eventCount;lab.eventCount=()=>99900;
 try{await school.tick();assert.equal(school.status().lastError,'LOG_CAPACITY');assert.equal(calls.length,0);}finally{lab.eventCount=count;}
}));
test('automatic lessons enter the real archive with unverified AI provenance and owner-scoped recall',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-school-archive-'));let clock=100000;
 const memory=new EpisodicSemanticMemoryEngine(path.join(root,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(root,'cursor.json'));
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),new Provider(),async(owner,lesson,p)=>storeTeacherLesson(memory,archive,owner,lesson,p));
 const school=new TeacherSchool(path.join(root,'school.sqlite'),lab,'founder',()=>clock,()=>true);
 try{await school.configure('founder',config());await school.tick();await idle(lab);await school.tick();
  const lesson=lab.lessons()[0];assert.equal(lesson.status,'applied');assert.equal(lesson.receipt.approvalAuthority,'source-backed');assert.equal(lesson.receipt.languageWeightsTrained,false);
  assert.equal(archive.recall('founder',lesson.payload.key).value,lesson.payload.value);assert.equal(archive.recall('guest',lesson.payload.key).status,'unknown');
  assert.equal(memory.getState().episodes[0].provenance.sourceType,'ai-teacher-source-backed');assert.equal(archive.teacherFacts('founder').facts.length,1);
 }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});
test('JSON reports include the latest event window; older history remains available by cursor',async()=>fixture(async({lab})=>{
 for(let i=0;i<250;i++)lab.schoolEvent('fixture-progress',{i});const report=lab.report();
 assert.equal(report.totalEvents,250);assert.equal(report.exportedEvents.length,200);assert.equal(report.exportedEvents[0].seq,51);assert.equal(report.exportedEvents.at(-1)!.seq,250);
 assert.equal(lab.events(0)[0].seq,1);assert.equal(lab.events(200).at(-1)!.seq,250);assert.equal(report.moreEventsAvailable,true);
}));
test('student capacity and low disk defer teaching before generation; unconfirmed retention cannot count as mastery',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-school-capacity-'));const p=new Provider();let calls=0,clock=100000;
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),p,async()=>{calls++;return {memoryArchived:true,exactRecall:false};});
 let ready=false,disk=false;
 const school=new TeacherSchool(path.join(root,'school.sqlite'),lab,'founder',()=>clock,()=>disk,()=>({ready,reason:'STUDENT_INDEX_CAPACITY'}));
 try{await school.configure('founder',config());await school.tick();assert.equal(school.status().lastError,'STUDENT_INDEX_CAPACITY');assert.equal(p.calls.length,0);
  ready=true;clock+=30001;await school.tick();assert.equal(school.status().lastError,'LOW_DISK_SPACE');assert.equal(p.calls.length,0);
  disk=true;clock+=3600001;await school.tick();await idle(lab);await school.tick();assert.equal(calls,1);assert.equal(school.status().lastError,'RECALL_NOT_CONFIRMED');assert.equal(school.status().enabled,false);
 }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});
test('cross-run duplicate lessons do not reinforce memory and application failure stops autonomous work',async()=>{
 await fixture(async({lab,calls,provider})=>{
  await lab.start('founder',{topic:'public topic',models:[...LOCAL_TEACHER_MODELS],rounds:1,autoArithmetic:false},{autoReviewed:true});await idle(lab);
  const first=lab.lessons()[0];const chat=provider.chat.bind(provider);provider.chat=async(m,s,p,a,shape)=>{if(shape==='lesson')provider.count=0;return chat(m,s,p,a,shape);};
  await lab.start('founder',{topic:'same topic',models:[...LOCAL_TEACHER_MODELS],rounds:1,autoArithmetic:false},{autoReviewed:true});await idle(lab);
  assert.equal(calls.length,1);assert.equal(lab.lessons().length,1);assert.equal(lab.lessons()[0].id,first.id);assert.ok(lab.events().some(e=>e.kind==='duplicate-proposal'));
 });
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-school-failure-'));let attempts=0;
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),new Provider(),async()=>{attempts++;throw new Error('commit acknowledgement missing');});
 const school=new TeacherSchool(path.join(root,'school.sqlite'),lab,'founder',()=>100000,()=>true);
 try{await school.configure('founder',config());await school.tick();await idle(lab);await school.tick();assert.equal(attempts,1);assert.equal(school.status().enabled,false);assert.equal(school.status().lastError,'APPLICATION_UNCERTAIN');}
 finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});
test('revoking automatic review interrupts in-flight teaching before any model-approved fact is applied',async()=>fixture(async({school,lab,provider,calls})=>{
 provider.block=true;await school.configure('founder',config());await school.tick();assert.ok(lab.activeRunId());
 await school.configure('founder',config({autoApplyReviewed:false}));assert.equal(lab.activeRunId(),null);assert.equal(calls.length,0);assert.equal(school.status().autoApplyReviewed,false);
}));
test('pause during readiness or runtime startup cannot launch an unauthorized background lesson',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-school-start-race-'));let release!:()=>void;let calls=0;
 const provider=new Provider(),lab=new TeacherLab(path.join(root,'lab.sqlite'),provider,async()=>{calls++;return {memoryArchived:true,exactRecall:true};});
 const school=new TeacherSchool(path.join(root,'school.sqlite'),lab,'founder',()=>100000,()=>true,()=>new Promise(resolve=>{release=()=>resolve({ready:true,reason:''});}));
 try{await school.configure('founder',config());const starting=school.tick();await school.configure('founder',config({enabled:false}));release();await starting;
  assert.equal(lab.activeRunId(),null);assert.equal(provider.calls.length,0);assert.equal(calls,0);
 }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});
test('missing scheduler state never silently overrides a previously persisted pause',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-school-missing-state-'));const lab=new TeacherLab(path.join(root,'lab.sqlite'),new Provider(),async()=>({}));
 let school=new TeacherSchool(path.join(root,'first.sqlite'),lab,'founder');
 try{school.enableInitialDefaults();await school.configure('founder',config({enabled:false}));await school.close();
  school=new TeacherSchool(path.join(root,'replacement-empty.sqlite'),lab,'founder');school.enableInitialDefaults();
  assert.equal(school.status().enabled,false);assert.equal(school.status().lastError,'SCHOOL_STATE_MISSING_REVIEW_REQUIRED');
 }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('zero-interval school continues without manual starts and alternates both teacher roles',async()=>fixture(async({school,lab,calls,advance})=>{
 await school.configure('founder',config({intervalMinutes:0}));
 await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,1);
 // A tight tick loop cannot spin a new generation before the one-second yield.
 await school.tick();assert.equal(calls.length,1);
 advance(1001);school.enqueue('founder',{topic:'priority while school already runs'});
 await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,2);
 const started=lab.events().filter(e=>e.kind==='school-cycle-started').map(e=>e.payload as any);
 assert.equal(started[0].teacher,LOCAL_TEACHER_MODELS[0]);assert.equal(started[1].teacher,LOCAL_TEACHER_MODELS[1]);
 assert.equal(started[1].reviewer,LOCAL_TEACHER_MODELS[0]);assert.equal(started[1].mode,'user-topic');
 advance(1001);await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,3);
 assert.equal(school.status().continuous,true);assert.equal(school.status().enabled,true);
}));

test('explicit continuous deployment request activates once and preserves a later pause across restart',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-continuous-request-'));
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),new Provider(),async()=>({memoryArchived:true,exactRecall:true}));
 const file=path.join(root,'school.sqlite');let school=new TeacherSchool(file,lab,'founder');
 try{
  assert.equal(school.enableContinuousRequest('continuous-teaching-20261031'),true);
  const s=school.status();assert.equal(s.enabled,true);assert.equal(s.intervalMinutes,0);assert.ok(s.topics.length>=15);
  await school.configure('founder',config({enabled:false,intervalMinutes:0}));await school.close();
  school=new TeacherSchool(file,lab,'founder');assert.equal(school.enableContinuousRequest('continuous-teaching-20261031'),false);
  assert.equal(school.status().enabled,false);assert.equal(lab.events().filter(e=>e.kind==='school-continuous-request-applied').length,1);
 }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('submitting only a topic starts automatic reviewed teaching from a paused school',async()=>fixture(async({school,lab,calls})=>{
 await school.configure('founder',config({enabled:false,autoApplyReviewed:false}));
 await assert.rejects(()=>school.submitTopic('guest',{topic:'guest topic'}),/NOT_OWNED/);
 await assert.rejects(()=>school.submitTopic('founder',{topic:''}));assert.equal(school.status().enabled,false);
 const result=await school.submitTopic('founder',{topic:'only the user-selected topic'});
 assert.equal(result.automaticTeaching,true);assert.equal(school.status().intervalMinutes,0);assert.equal(school.status().autoApplyReviewed,true);
 await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,1);assert.equal(calls[0][2].approval,'source-backed');
 assert.equal(school.status().jobs[0].status,'completed');assert.equal(school.status().enabled,true);
}));

test('conflicting automatic answers remain in teacher ledger without changing existing student knowledge',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-withheld-conflict-'));
 const memory=new EpisodicSemanticMemoryEngine(path.join(root,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(root,'cursor.json'));
 const provenance={lessonId:'first',fingerprint:'fixture-first',models:[...LOCAL_TEACHER_MODELS],approval:'founder-reviewed' as const};
 try{
  storeTeacherLesson(memory,archive,'founder',{key:'A fixed fixture question?',value:'Original answer.'},provenance);
  const before=memory.getState().episodes.length;
  const held=storeTeacherLesson(memory,archive,'founder',{key:'A fixed fixture question?',value:'A differently worded answer.'},{...provenance,approval:'model-reviewed'});
  assert.equal(held.withheld,true);assert.equal(held.memoryArchived,false);assert.equal(memory.getState().episodes.length,before);
  assert.equal(archive.recall('founder','A fixed fixture question?').value,'Original answer.');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('withheld conflicts do not stop the whole school or count as successful learning',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-withheld-school-'));let clock=100000,count=0;
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),new Provider(),async()=>++count===1?{withheld:true,memoryArchived:false,exactRecall:false,reason:'EXISTING_KNOWLEDGE_CONFLICT'}:{memoryArchived:true,exactRecall:true});
 const school=new TeacherSchool(path.join(root,'school.sqlite'),lab,'founder',()=>clock,()=>true);
 try{
  await school.configure('founder',config({intervalMinutes:0}));await school.tick();await idle(lab);await school.tick();
  const id=(await lab.status()).runs[0].id;assert.equal(lab.runState(id)?.withheld,1);assert.equal(lab.runState(id)?.applied,0);assert.equal(school.status().enabled,true);
  clock+=1001;await school.tick();await idle(lab);await school.tick();assert.equal(count,2);assert.equal(school.status().enabled,true);
 }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('explicit update can resume a proven legacy conflict pause, while a real missing readback remains paused',async()=>{
 for(const recallStatus of ['conflict','pending']){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-legacy-conflict-pause-'));let clock=100000;
  const lab=new TeacherLab(path.join(root,'lab.sqlite'),new Provider(),async()=>({memoryArchived:true,exactRecall:false,recallStatus}));
  const file=path.join(root,'school.sqlite');let school=new TeacherSchool(file,lab,'founder',()=>clock,()=>true);
  try{
   await school.configure('founder',config());await school.tick();await idle(lab);await school.tick();await school.close();
   const db=new DatabaseSync(file);const row=db.prepare('SELECT state FROM settings WHERE id=1').get() as any;
   const state=JSON.parse(row.state);state.enabled=false;state.lastError='RECALL_NOT_CONFIRMED';db.prepare('UPDATE settings SET state=? WHERE id=1').run(JSON.stringify(state));db.close();
   school=new TeacherSchool(file,lab,'founder',()=>clock,()=>true);
   assert.equal(school.enableContinuousRequest('continuous-teaching-20261101'),recallStatus==='conflict');
   assert.equal(school.status().enabled,recallStatus==='conflict');assert.equal(lab.lessons()[0].receipt.exactRecall,false);
  }finally{await school.close();await lab.close();fs.rmSync(root,{recursive:true,force:true});}
 }
});

test('a queued topic with no valid proposal gets one bounded attempt with the other teacher',async()=>fixture(async({school,lab,provider,calls,advance})=>{
 const chat=provider.chat.bind(provider);provider.chat=async(model,system,prompt,signal,purpose)=>purpose==='lesson'&&model===LOCAL_TEACHER_MODELS[0]?'{}':chat(model,system,prompt,signal,purpose);
 await school.submitTopic('founder',{topic:'a topic needing a valid answer'});await school.tick();await idle(lab);await school.tick();
 assert.equal(calls.length,0);assert.equal(school.status().jobs[0].status,'queued');assert.equal(school.status().jobs[0].attempts,1);
 advance(1001);await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,1);assert.equal(school.status().jobs[0].status,'completed');assert.equal(school.status().jobs[0].attempts,2);
}));

test('two invalid teacher attempts leave the topic visibly unlearned instead of completed or endlessly retried',async()=>fixture(async({school,lab,provider,calls,advance})=>{
 provider.chat=async()=> '{}';await school.submitTopic('founder',{topic:'an unlearned topic'});
 for(let n=0;n<2;n++){await school.tick();await idle(lab);await school.tick();advance(1001);}
 assert.equal(calls.length,0);assert.equal(school.status().jobs[0].status,'no-valid-lesson');assert.equal(school.status().jobs[0].attempts,2);assert.equal(school.status().enabled,true);
}));

test('curriculum scope rejection retries the same topic once with the other teacher, then advances',async()=>fixture(async({school,lab,provider,calls,advance})=>{
 const chat=provider.chat.bind(provider);provider.chat=async(model,system,prompt,signal,purpose)=>purpose==='curriculum-review'&&model===LOCAL_TEACHER_MODELS[1]?JSON.stringify({decision:'approve',reason:'Fixture fact is outside topic.',topicRelevant:false,novel:true}):chat(model,system,prompt,signal,purpose);
 await school.configure('founder',config({intervalMinutes:0}));await school.tick();await idle(lab);await school.tick();
 assert.equal(calls.length,0);assert.equal(school.status().retryTopic,'public topic alpha');
 advance(1001);await school.tick();await idle(lab);await school.tick();assert.equal(calls.length,1);assert.equal(school.status().retryTopic,undefined);
 const starts=lab.events().filter(e=>e.kind==='school-cycle-started').map(e=>e.payload as any);
 assert.equal(starts[1].mode,'curriculum-repair');assert.equal(starts[1].topic,'public topic alpha');assert.notEqual(starts[0].teacher,starts[1].teacher);
 advance(1001);await school.tick();await idle(lab);await school.tick();assert.equal((await lab.status()).runs[0].topic,'public topic beta');
}));

test('a queued user topic does not change which teacher must repair an earlier curriculum failure',async()=>fixture(async({school,lab,provider,advance})=>{
 const chat=provider.chat.bind(provider);provider.chat=async(model,system,prompt,signal,purpose)=>purpose==='curriculum-review'&&model===LOCAL_TEACHER_MODELS[1]?JSON.stringify({decision:'reject',reason:'Fixture scope failure.',topicRelevant:false,novel:true}):chat(model,system,prompt,signal,purpose);
 await school.configure('founder',config({intervalMinutes:0}));await school.tick();await idle(lab);await school.tick();
 school.enqueue('founder',{topic:'priority user question'});advance(1001);await school.tick();await idle(lab);await school.tick();
 advance(1001);await school.tick();await idle(lab);await school.tick();
 const starts=lab.events().filter(e=>e.kind==='school-cycle-started').map(e=>e.payload as any);
 assert.equal(starts[1].mode,'user-topic');assert.equal(starts[2].mode,'curriculum-repair');assert.equal(starts[2].teacher,LOCAL_TEACHER_MODELS[1]);
}));


test('long overlapping foreground requests block teaching until the last response and its quiet window',async()=>fixture(async({school,lab,calls,advance})=>{
 await school.configure('founder',config({intervalMinutes:0}));
 const first=school.beginInteraction(),second=school.beginInteraction();
 advance(120000);await school.tick();assert.equal(calls.length,0);assert.equal(school.status().activeInteractions,2);
 first();first();advance(120000);await school.tick();assert.equal(calls.length,0);assert.equal(school.status().activeInteractions,1);
 second();advance(29999);await school.tick();assert.equal(calls.length,0);
 advance(2);await school.tick();await idle(lab);assert.equal(calls.length,1);assert.equal(school.status().activeInteractions,0);
}));


test('foreground arrival during asynchronous readiness prevents a later background start',async()=>fixture(async({school,calls,advance})=>{
 await school.configure('founder',config({intervalMinutes:0}));
 let ready!:(value:{ready:boolean;reason:string})=>void;
 (school as any).studentReady=()=>new Promise(resolve=>{ready=resolve;});
 const pending=school.tick();await new Promise(resolve=>setImmediate(resolve));
 const release=school.beginInteraction();advance(120000);ready({ready:true,reason:''});await pending;
 assert.equal(calls.length,0);assert.equal(school.status().activeRun,null);release();
}));


test('failed interaction registration cannot leak a permanent foreground lease',async()=>fixture(async({school})=>{
 const original=school.interactive.bind(school);school.interactive=()=>{throw Error('fixture registration failure');};
 assert.throws(()=>school.beginInteraction(),/fixture registration failure/);school.interactive=original;
 assert.equal(school.status().activeInteractions,0);
}));
