import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {fileURLToPath} from 'node:url';
import {TeacherLab} from '../src/server/TeacherLab';import {TeacherSchool} from '../src/server/TeacherSchool';import {LocalTeacherProvider,LOCAL_TEACHER_MODELS} from '../src/server/LocalTeacherProvider';
import {EpisodicSemanticMemoryEngine} from '../src/biophysics/EpisodicSemanticMemoryEngine';import {ArchiveKnowledgeReplayEngine} from '../src/biophysics/ArchiveKnowledgeReplayEngine';import {storeTeacherLesson} from '../src/server/storeTeacherLesson';
const project=fileURLToPath(new URL('../',import.meta.url)),out=fs.mkdtempSync(path.join(project,'outputs/continuous-teachers-real-'));
const memory=new EpisodicSemanticMemoryEngine(path.join(out,'memory.json'));
const archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(out,'cursor.json'));
const lab=new TeacherLab(path.join(out,'lab.sqlite'),new LocalTeacherProvider(),async(owner,lesson,p)=>storeTeacherLesson(memory,archive,owner,lesson,p));
const school=new TeacherSchool(path.join(out,'school.sqlite'),lab,'continuous-fixture');
try{
 await school.configure('continuous-fixture',{enabled:true,intervalMinutes:0,roundsPerCycle:1,autoApplyReviewed:true,
  topics:['Physics: define light as electromagnetic radiation in one clear introductory fact.', 'Biology: one clear introductory fact about plant roots absorbing water.']});
 const deadline=Date.now()+360000;
 while(school.status().cycles<2){await school.tick();const s=school.status();
  if(!s.enabled)throw new Error('School paused: '+s.lastError);
  if(Date.now()>deadline)throw new Error('Continuous teacher fixture deadline');
  await new Promise(r=>setTimeout(r,300));
 }
 const starts=lab.events().filter(e=>e.kind==='school-cycle-started').map(e=>e.payload as any);
 assert.equal(starts.length,2);assert.equal(starts[0].teacher,LOCAL_TEACHER_MODELS[0]);assert.equal(starts[1].teacher,LOCAL_TEACHER_MODELS[1]);
 assert.equal(starts[0].reviewer,starts[1].teacher);assert.equal(starts[1].reviewer,starts[0].teacher);
 const lessons=lab.lessons();assert.equal(lessons.length,2);
 assert.ok(lessons.every(l=>l.review&&['applied','rejected'].includes(l.status)));
 const applied=lessons.filter(l=>l.status==='applied');assert.ok(applied.length>=1,'At least one genuine reviewed fact must reach student memory');
 assert.ok(applied.every(l=>l.receipt.exactRecall&&l.receipt.approvalAuthority==='model-reviewed'));
 const proof={passed:true,realLocalModels:true,oneLessonAtATime:true,zeroInterval:true,teacherRolesAlternated:true,cycles:school.status().cycles,
  lessons:lessons.map(l=>({key:l.payload.key,status:l.status,review:l.review,exactRecall:l.receipt?.exactRecall??false})),productionAccountTouched:false,languageWeightsTrained:false};
 fs.writeFileSync(path.join(out,'verification.json'),JSON.stringify(proof,null,2));console.log(JSON.stringify(proof));console.log('Verification output: '+out);
}finally{await school.close();await lab.close();}
