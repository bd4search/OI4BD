import {TeacherLab} from './fixtures/trustedTeacherFixture';
import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {teacherPrompt,teacherQuestionSignature,teacherLearningStep,type TeacherLesson} from '../../server/TeacherLab';
import {LOCAL_TEACHER_MODELS,teacherSampling,type TeacherProvider,type TeacherReplyShape} from '../../server/LocalTeacherProvider';
class Provider implements TeacherProvider{
 lesson:TeacherLesson={key:'A new factual question?',value:'A direct factual answer.'};
 review:any={decision:'approve',reason:'Fixture judgment only.',topicRelevant:true,novel:true};calls:any[]=[];duplicate=false;invalidNovelty=false;
 async models(){return LOCAL_TEACHER_MODELS.map(name=>({name,digest:'fixture'}));}
 async chat(model:string,system:string,prompt:string,_signal:AbortSignal,shape:TeacherReplyShape='lesson'){this.calls.push({model,system,prompt,shape});if(shape==='novelty')return this.invalidNovelty?'{}':JSON.stringify({relation:this.duplicate?'same-information':'different-information',reason:'Fixture comparison of question meanings.'});return JSON.stringify(shape==='lesson'?this.lesson:this.review);}
}
async function fixture(work:(lab:TeacherLab,p:Provider,applied:any[])=>Promise<void>,evidence?:import('../../server/TeacherEvidence').TeacherEvidencePolicy){const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-topic-gate-'));const p=new Provider(),applied:any[]=[];
 const lab=new TeacherLab(path.join(root,'lab.sqlite'),p,async(...args)=>{applied.push(args);return {memoryArchived:true,exactRecall:true};},evidence);
 try{await work(lab,p,applied);}finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}}
async function run(lab:TeacherLab,topic='Any topic selected by this user',owner='founder'){await lab.start(owner,{topic,models:[...LOCAL_TEACHER_MODELS],rounds:1,autoArithmetic:true},{autoReviewed:true});for(let i=0;lab.activeRunId();i++){if(i>500)throw Error('Fixture timeout');await new Promise(r=>setTimeout(r,1));}}
test('review receives the exact selected topic and a true but off-topic fact cannot reach memory',async()=>fixture(async(lab,p,applied)=>{
 p.lesson={key:'What transfers bicycle power?',value:'A chain connects the pedals to a driven wheel.'};p.review.topicRelevant=false;
 await run(lab,'Biology: how plants obtain water');assert.equal(applied.length,0);assert.equal(lab.lessons()[0].status,'rejected');
 const call=p.calls.find(c=>c.shape==='curriculum-review');assert.equal(JSON.parse(call.prompt).selectedTopic,'Biology: how plants obtain water');assert.equal(JSON.parse(call.prompt).priorQuestions,undefined);
 assert.equal((lab.events().find(e=>e.kind==='reviewed')!.payload as any).accepted,false);
}));
test('correct arithmetic does not override an explicitly off-topic review',async()=>fixture(async(lab,p,applied)=>{
 p.lesson={key:'math:2+2',value:'4'};p.review.topicRelevant=false;
 await run(lab,'Addition exercises');assert.equal(applied.length,0);assert.equal(lab.lessons()[0].status,'rejected');
}));
test('history-free factual reviewer cannot veto novelty; missing topic judgment still fails closed',async()=>fixture(async(lab,p,applied)=>{
 p.review.novel=false;await run(lab);assert.equal(applied.length,1);const event=lab.events().find(e=>e.kind==='reviewed')!.payload as any;assert.equal(event.factReviewerReservedNovelty,false);assert.equal(event.noveltyScope,'canonical-reference-identity');p.lesson={key:'Another distinct question?',value:'Another direct answer.'};
 p.review={decision:'approve',reason:'Old review lacks relevance judgment'};await run(lab);assert.equal(applied.length,1);p.lesson={key:'Third specific question?',value:'Third direct answer.'};
 p.review={decision:'approve',reason:'Full fixture review.',topicRelevant:true,novel:true};await run(lab);assert.equal(applied.length,2);
}));
test('changed wording of an answer cannot evade owner-scoped covered-question detection beyond 100 lessons',async()=>fixture(async(lab,p,applied)=>{
 for(let n=0;n<102;n++){p.lesson={key:'Specific fixture question '+n+'?',value:'Direct fixture answer '+n};await run(lab);}
 const before=applied.length;p.lesson={key:'  SPECIFIC fixture question 0?'.trim(),value:'Changed answer words'};await run(lab);
 assert.equal(applied.length,before);assert.equal(lab.events(0).length,200);
 const report=lab.report();assert.ok(report.exportedEvents.some(e=>e.kind==='duplicate-proposal'));
 await run(lab,'An unrelated owner curriculum','another-owner');assert.equal(applied.length,before+1);
}));
test('prompt history is bounded and the selected topic remains at the end; operators and numeric scripts stay distinct',()=>{
 const prompt=teacherPrompt('A user topic not present in prior questions',1,1,Array.from({length:1000},(_,n)=>'A prior question '+n+' '+('x'.repeat(120))),'');
 assert.ok(prompt.length<1700);assert.ok(prompt.endsWith('Selected topic to teach now: A user topic not present in prior questions /no_think'));
 assert.notEqual(teacherQuestionSignature('math:3+4'),teacherQuestionSignature('math:3-4'));
 assert.notEqual(teacherQuestionSignature('math:3+4'),teacherQuestionSignature('math:৩+৪'));
});

test('canonical verified claim identity blocks a paraphrase without asking a model to compare subjects',async()=>fixture(async(lab,p,applied)=>{
 p.lesson={key:'What is an algorithm?',value:'A sequence of steps.'};await run(lab,'Computing algorithms');assert.equal(applied.length,1);
 p.lesson={key:'How would you define an algorithm?',value:'A sequence of problem-solving steps.'};await run(lab,'Computing algorithms');
 assert.equal(applied.length,1);assert.ok(lab.events().some(e=>e.kind==='duplicate-proposal'&&(e.payload as any).reason==='CLAIM_ALREADY_COVERED'));assert.ok(!p.calls.some(c=>c.shape==='novelty'));
},{verify:()=>({verified:true,kind:'curated-source',referenceId:'fixture-same-canonical-claim',reason:'Fixture identity, not a real source.'}),next:()=>undefined}));

test('covered question detection survives closing and reopening the teacher ledger',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-repeated-question-restart-')),p=new Provider();let applied=0;
 const file=path.join(root,'lab.sqlite');let lab=new TeacherLab(file,p,async()=>{applied++;return {memoryArchived:true,exactRecall:true};});
 try{await run(lab);await lab.close();lab=new TeacherLab(file,p,async()=>{applied++;return {memoryArchived:true,exactRecall:true};});
  p.lesson={...p.lesson,value:'A changed version of the answer.'};await run(lab);assert.equal(applied,1);assert.ok(lab.events().some(e=>e.kind==='duplicate-proposal'));
 }finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('an old pending proposal is not mistaken for knowledge already taught to the student',async()=>fixture(async(lab,p,applied)=>{
 await lab.start('founder',{topic:'A selected topic',models:[...LOCAL_TEACHER_MODELS],rounds:1,autoArithmetic:false});
 while(lab.activeRunId())await new Promise(r=>setTimeout(r,1));const pending=lab.lessons()[0];assert.equal(pending.status,'pending');assert.equal(applied.length,0);
 await run(lab,'A selected topic');assert.equal(applied.length,1);assert.equal(lab.lessons().find(l=>l.id===pending.id)?.status,'pending');
}));


test('a covered question is regenerated within a bounded run and the new fact is applied',async()=>fixture(async(lab,p,applied)=>{
 p.lesson={key:'What is a glacier?',value:'A persistent mass of land ice.'};await run(lab,'Earth science');
 const chat=p.chat.bind(p);let attempts=0;p.chat=async(m,s,q,a,shape)=>{
  if(shape==='lesson'){attempts++;p.lesson=attempts===1?{key:'What is a glacier?',value:'A mass of ice.'}:{key:'How do glaciers move?',value:'Glaciers flow under their own weight.'};}
  return chat(m,s,q,a,shape);
 };
 await run(lab,'Earth science');assert.equal(attempts,2);assert.equal(applied.length,2);
 assert.ok(lab.events().some(e=>e.kind==='duplicate-proposal'&&(e.payload as any).repairScheduled));
}));

test('rejected attempts and curriculum visits survive restart without becoming student knowledge',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-attempt-restart-')),file=path.join(root,'lab.sqlite'),p=new Provider();let applied=0;
 let lab=new TeacherLab(file,p,async()=>{applied++;return {memoryArchived:true,exactRecall:true};});
 try{
  p.review.decision='reject';await run(lab,'Biology');assert.equal(applied,0);await lab.close();
  lab=new TeacherLab(file,p,async()=>{applied++;return {memoryArchived:true,exactRecall:true};});p.calls=[];
  await run(lab,'Biology');assert.equal(applied,0);assert.equal(p.calls.filter(c=>c.shape==='lesson').length,2);
  assert.ok(p.calls[0].prompt.includes('A new factual question?'));assert.ok(p.calls[0].prompt.includes('Curriculum visit 2'));
  assert.ok(lab.events().some(e=>e.kind==='duplicate-proposal'&&(e.payload as any).reason==='QUESTION_RECENTLY_ATTEMPTED'));
  p.lesson={key:'Another owner question?',value:'Other owner answer.'};await run(lab,'Biology','other');
  const prompt=p.calls.filter(c=>c.shape==='lesson').at(-1).prompt;assert.ok(!prompt.includes('A new factual question?'));
 }finally{await lab.close();fs.rmSync(root,{recursive:true,force:true});}
});

test('distinct entities are not equivalent merely because both questions ask their function',async()=>fixture(async(lab,p,applied)=>{
 p.lesson={key:'What is the primary function of the heart?',value:'It pumps blood.'};await run(lab,'Human anatomy');
 p.review.novel=false;p.lesson={key:'What is the primary function of chloroplasts?',value:'They perform photosynthesis.'};await run(lab,'Biology');
 assert.equal(applied.length,2);const factual=p.calls.filter(c=>c.shape==='curriculum-review').at(-1);assert.equal(JSON.parse(factual.prompt).priorQuestions,undefined);
}));

test('lesson directions and sampling vary while review remains deterministic and resource bounded',()=>{
 const a=teacherLearningStep('Biology',0),b=teacherLearningStep('Biology',1);assert.notEqual(a,b);
 assert.notEqual(teacherSampling('lesson',a).seed,teacherSampling('lesson',b).seed);
 assert.deepEqual(teacherSampling('novelty',a),teacherSampling('novelty',b));assert.ok(teacherSampling('lesson',a).num_ctx>=4096);
});
