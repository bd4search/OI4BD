import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {LocalTeacherProvider,LOCAL_TEACHER_MODELS} from '../src/server/LocalTeacherProvider';
import {TeacherLab,checkedArithmetic} from '../src/server/TeacherLab';
import {storeTeacherLesson} from '../src/server/storeTeacherLesson';
import {EpisodicSemanticMemoryEngine} from '../src/biophysics/EpisodicSemanticMemoryEngine';
import {ArchiveKnowledgeReplayEngine} from '../src/biophysics/ArchiveKnowledgeReplayEngine';
const project=fileURLToPath(new URL('../',import.meta.url)),provider=new LocalTeacherProvider(),models=await provider.models();
if(!LOCAL_TEACHER_MODELS.every(name=>models.some(m=>m.name===name)))throw new Error('Both local teacher models must be installed first');
fs.mkdirSync(path.join(project,'outputs'),{recursive:true});
const output=fs.mkdtempSync(path.join(project,'outputs','local-teacher-live-'));
const memoryFile=path.join(output,'fixture-memory.json'),cursorFile=path.join(output,'fixture-replay.json');
const memory=new EpisodicSemanticMemoryEngine(memoryFile),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),cursorFile);
const lab=new TeacherLab(path.join(output,'teacher_lab.sqlite'),provider,async(owner,lesson,p)=>storeTeacherLesson(memory,archive,owner,lesson,p));
try{
 await lab.start('teacher-test-fixture',{topic:'Create one elementary arithmetic lesson: add 7 and 5. Use key math:7+5, value 12, exercise a=7,b=5,op=+.',
  models:[...LOCAL_TEACHER_MODELS],rounds:1,autoArithmetic:true});
 const started=Date.now();let lastStage='';
 for(;;){const status=await lab.status(),events=lab.events(),stage=events.at(-1)?.kind??'starting';
  if(stage!==lastStage){console.log('Actual local models: '+stage);lastStage=stage;}
  if(!status.activeRun)break;
  if(Date.now()-started>450000){await lab.stop();throw new Error('Local teacher verification exceeded its bounded session budget');}
  await new Promise(r=>setTimeout(r,1000));
 }
 const lessons=lab.lessons();
 fs.writeFileSync(path.join(output,'teacher-report.json'),JSON.stringify(lab.report(),null,2),{flag:'wx'});
 assert.equal(lessons.length,1,'Actual teacher did not produce a valid single lesson');
 assert.ok(checkedArithmetic(lessons[0].payload));assert.equal(lessons[0].status,'applied','Actual reviewer did not accept the independently checked arithmetic');
 const observed=archive.recall('teacher-test-fixture',lessons[0].payload.key);
 assert.equal(observed.status,'known');assert.equal(observed.value,lessons[0].payload.value);
 const reopenedMemory=new EpisodicSemanticMemoryEngine(memoryFile),reopened=new ArchiveKnowledgeReplayEngine(reopenedMemory.getArchivePath(),cursorFile);reopened.replay();
 assert.deepEqual(reopened.recall('teacher-test-fixture',lessons[0].payload.key),observed);
 const receipt={schema:'oi.actual-local-teacher-verification.v1',models,passed:true,realLocalInference:true,
  memoryStoredAndReopened:true,scope:'single-public-arithmetic-lesson-and-explicit-memory-not-general-teacher-accuracy',
  cloudRequests:false,productionAccountMutated:false,languageWeightsTrained:false,elapsedMs:Date.now()-started};
 fs.writeFileSync(path.join(output,'verification.json'),JSON.stringify(receipt,null,2),{flag:'wx'});
 console.log('Actual local teacher verification PASS. Output: '+output);
}finally{await lab.close();}
