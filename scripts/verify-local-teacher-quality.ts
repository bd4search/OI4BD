import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {TeacherLab,TEACHER_POLICY_REVISION} from '../src/server/TeacherLab';
import {LocalTeacherProvider,LOCAL_TEACHER_MODELS,type TeacherReplyShape} from '../src/server/LocalTeacherProvider';
const project=fileURLToPath(new URL('../',import.meta.url));
const output=fs.mkdtempSync(path.join(project,'outputs','teacher-quality-live-'));
// Only this fixed public fixture records raw replies for diagnosis. Production
// teacher logs continue to retain validated content and safe error codes only.
class PublicFixtureProvider extends LocalTeacherProvider {
 override async chat(model:string,system:string,prompt:string,signal:AbortSignal,shape?:TeacherReplyShape){
  const raw=await super.chat(model,system,prompt,signal,shape);
  fs.appendFileSync(path.join(output,'public-fixture-replies.ndjson'),JSON.stringify({model,raw})+'\n');return raw;
 }
}
let writes=0;const lab=new TeacherLab(path.join(output,'lab.sqlite'),new PublicFixtureProvider(),async()=>{writes++;throw new Error('No production memory mutation in quality check');});
try{
 await lab.start('isolated-public-quality-fixture',{topic:'Basic science and everyday knowledge; concise English lessons',models:[...LOCAL_TEACHER_MODELS],rounds:3,autoArithmetic:false});
 const deadline=Date.now()+1200000;let previous='';
 while((await lab.status()).activeRun){const stage=lab.events().at(-1)?.kind??'';if(stage!==previous){console.log('Real quality check: '+stage);previous=stage;}
  if(Date.now()>deadline){await lab.stop();throw new Error('Quality verification time budget exceeded');}
  await new Promise(r=>setTimeout(r,1000));
 }
 const report=lab.report();fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2),{flag:'wx'});
 const lessons=lab.lessons();assert.ok(lessons.length>0,'No concrete lessons produced');
 assert.ok(lessons.some(l=>l.status==='pending'),'No actual lesson passed the real reviewer');
 assert.equal(writes,0);assert.ok(!lessons.some(l=>l.payload.key==='math:aOPb'||l.payload.value.startsWith('Understanding how')));
 const receipt={policyRevision:TEACHER_POLICY_REVISION,realLocalModels:true,productionMemoryMutated:false,
  pending:lessons.filter(l=>l.status==='pending').length,rejected:lessons.filter(l=>l.status==='rejected').length,
  scope:'bounded-real-model-quality-smoke-not-independent-fact-validation',generalAccuracyValidated:false};
 fs.writeFileSync(path.join(output,'verification.json'),JSON.stringify(receipt,null,2),{flag:'wx'});
 console.log(JSON.stringify(receipt));console.log('Output: '+output);
}finally{await lab.close();}
