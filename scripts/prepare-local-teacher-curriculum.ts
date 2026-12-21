import fs from 'node:fs';import path from 'node:path';
import {DATA_DIRECTORY} from '../src/utils/dataDirectory';
import {TeacherLab} from '../src/server/TeacherLab';import {LocalTeacherProvider,LOCAL_TEACHER_MODELS} from '../src/server/LocalTeacherProvider';
// Offline/local-operator preparation only. Never impersonates an HTTP login or
// changes brain knowledge: all ordinary lessons wait for founder review.
if(process.argv.slice(2).join()!=='--public-intro-only')throw new Error('Usage: prepare-local-teacher-curriculum.ts --public-intro-only');
const registry=JSON.parse(fs.readFileSync(path.join(DATA_DIRECTORY,'security_identity_registry.json'),'utf8'));
const founders=registry.accounts.filter((a:any)=>a.role==='founder'&&!a.disabled);
if(founders.length!==1)throw new Error('Exactly one existing founder is required; no identity is guessed or created');
const lab=new TeacherLab(path.join(DATA_DIRECTORY,'teacher_lab.sqlite'),new LocalTeacherProvider(),async()=>{
 throw new Error('Intro preparation cannot write brain memory; founder review in the website is required');
});
try{
 await lab.start(founders[0].id,{topic:'Public introductory science: one simple factual lesson per round about water, light, or plants. No personal data, health advice, politics, or invented citations.',
  models:[...LOCAL_TEACHER_MODELS],rounds:3,autoArithmetic:false});
 let stage='',started=Date.now();
 while((await lab.status()).activeRun){const e=lab.events().at(-1),next=e?e.kind:'';
  if(next!==stage){console.log('Public intro curriculum: '+next);stage=next;}
  if(Date.now()-started>1200000){await lab.stop();throw new Error('Public curriculum preparation time budget exceeded');}
  await new Promise(r=>setTimeout(r,1000));
 }
 const lessons=lab.lessons();console.log(JSON.stringify({preparedLessons:lessons.length,awaitingReview:lessons.filter(l=>l.status==='pending').length,
  rejected:lessons.filter(l=>l.status==='rejected').length,brainMemoryMutated:false,models:[...LOCAL_TEACHER_MODELS]}));
}finally{await lab.close();}
