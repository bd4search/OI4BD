import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {TeacherLab,type TeacherLesson} from '../src/server/TeacherLab';import {LocalTeacherProvider,LOCAL_TEACHER_MODELS,type TeacherReplyShape} from '../src/server/LocalTeacherProvider';
const out=fs.mkdtempSync(fileURLToPath(new URL('../outputs/teacher-topic-gate-real-',import.meta.url)));
class Provider extends LocalTeacherProvider{
 candidate:TeacherLesson|null=null;
 async chat(model:string,system:string,prompt:string,signal:AbortSignal,shape:TeacherReplyShape='lesson'){
  if(shape==='lesson'&&this.candidate)return JSON.stringify(this.candidate);
  return super.chat(model,system,prompt,signal,shape);
 }
}
const provider=new Provider(),applied:any[]=[],results:any[]=[];
const lab=new TeacherLab(path.join(out,'lab.sqlite'),provider,async(...args)=>{applied.push(args);return {memoryArchived:true,exactRecall:true};});
async function run(owner:string,topic:string,models:string[],candidate:TeacherLesson|null){provider.candidate=candidate;const before=applied.length;
 const start=await lab.start(owner,{topic,models,rounds:1,autoArithmetic:true},{autoReviewed:true});const deadline=Date.now()+240000;
 while(lab.activeRunId()){if(Date.now()>deadline)throw Error('Real topic gate timed out');await new Promise(r=>setTimeout(r,300));}
 const lesson=lab.lessons().find(l=>l.run_id===start.id);const result={topic,models,candidate:lesson?.payload??candidate,status:lesson?.status??'no-proposal',review:lesson?.review??null,applied:applied.length-before};
 results.push(result);console.log(JSON.stringify(result));return result;
}
try{
 for(const reviewer of LOCAL_TEACHER_MODELS){const generator=LOCAL_TEACHER_MODELS.find(m=>m!==reviewer)!;
  const r=await run('offtopic-'+reviewer,'Biology: how plant roots absorb water',[generator,reviewer],{key:'What is the purpose of a mechanical lever?',value:'A lever can increase the force applied to a load.'});
  assert.equal(r.applied,0);assert.equal(r.review?.topicRelevant,false);
 }
 const facet=await run('umbrella-facet','Everyday technology: mechanical tools, bicycles and household devices',['granite3.3:2b','qwen3:4b'],{key:'What does a hand saw do?',value:'A hand saw uses a toothed blade moved by hand to cut material such as wood.'});assert.equal(facet.applied,1);assert.equal(facet.review?.topicRelevant,true);
 const numeric=await run('offtopic-math','Astronomy: planets and stars',[...LOCAL_TEACHER_MODELS],{key:'math:2+2',value:'4'});assert.equal(numeric.applied,0);assert.equal(numeric.review?.topicRelevant,false);
 const positive=await run('novelty-owner','Computing: algorithms',['granite3.3:2b','qwen3:4b'],{key:'What is an algorithm?',value:'An algorithm is a finite sequence of steps for solving a problem.'});assert.equal(positive.applied,1);
 const repeat=await run('novelty-owner','Computing: algorithms',['granite3.3:2b','qwen3:4b'],{key:'How would you define an algorithm?',value:'It is a sequence of steps for solving a problem.'});assert.equal(repeat.applied,0);assert.equal(repeat.review?.novel,false);
 // Actual generation as well as controlled adverse proposals. No production data.
 const actual=await run('actual-generation','Music: define rhythm, not physics tools',['granite3.3:2b','qwen3:4b'],null);
 assert.equal(actual.applied,1);assert.equal(actual.review?.topicRelevant,true);assert.equal(actual.review?.novel,true);

 // Reproduce supplied log failures: unrelated entities must not become duplicate topics.
 for(const reviewer of LOCAL_TEACHER_MODELS){
  const models=[LOCAL_TEACHER_MODELS.find(m=>m!==reviewer)!,reviewer];const owner='entity-'+reviewer;
  assert.equal((await run(owner,'Human anatomy and physiology',models,{key:'What is the function of the heart?',value:'The heart pumps blood through the circulatory system.'})).applied,1);
  assert.equal((await run(owner,'Biology: cells, plants, animals, ecology and evolution.',models,{key:'What is the primary function of chloroplasts?',value:'Chloroplasts carry out photosynthesis, using light energy to help produce sugars.'})).applied,1);
  assert.equal((await run(owner,'Scientific reasoning: measurement, evidence, uncertainty and experimental controls.',models,{key:'What does measurement do in an experiment?',value:'Measurement assigns numerical values and units to observed quantities so results can be compared.'})).applied,1);
 }
 const progress=[];
 for(let n=0;n<6;n++){
  const models=n%2?[...LOCAL_TEACHER_MODELS].reverse():[...LOCAL_TEACHER_MODELS];
  progress.push(await run('progress-owner','Biology: cells, plants, animals, ecology and evolution.',models,null));
 }
 assert.ok(progress.filter(r=>r.applied===1).length>=4,'At least four new lessons in six real alternating-teacher cycles');

 fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify({passed:true,realLocalReviews:true,controlledOffTopicCandidatesBlocked:3,semanticRepeatBlocked:true,singleTopicFacetAccepted:true,actualGenerationApplied:true,productionAccountTouched:false,independentTruthVerification:false,distinctEntityAndUmbrellaCasesPassed:true,progressCycles:progress.length,newLessons:progress.filter(r=>r.applied===1).length,results},null,2));
 console.log('Real teacher topic gate PASS: '+out);
}finally{await lab.close();}
