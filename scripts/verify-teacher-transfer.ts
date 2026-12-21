import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {TeacherLearningAssessment,LEARNING_PROBES} from '../src/server/TeacherLearningAssessment';
import {LocalTeacherRecall} from '../src/server/LocalTeacherRecall';
import {localTeacherEvidence} from '../src/server/TeacherEvidence';
import {storeTeacherLesson} from '../src/server/storeTeacherLesson';
import {EpisodicSemanticMemoryEngine} from '../src/biophysics/EpisodicSemanticMemoryEngine';
import {ArchiveKnowledgeReplayEngine} from '../src/biophysics/ArchiveKnowledgeReplayEngine';
// Real local retrieval models; isolated student archive, never the live account.
const root=fs.mkdtempSync(path.resolve('outputs/teacher-transfer-'));
const memory=new EpisodicSemanticMemoryEngine(path.join(root,'memory.json')),archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(root,'index.json'));
if(process.argv.slice(2).some(a=>a!=='--choice-check'))throw Error('Usage: verify-teacher-transfer.ts [--choice-check]');
const probes=process.argv.includes('--choice-check')?LEARNING_PROBES.filter(p=>['bit-treatment','heart-banglish','heart-negation','ear-nerve-banglish','voice-quotation','condensation-bn'].includes(p.id)):LEARNING_PROBES;
const entries:any[]=[],service=new TeacherLearningAssessment({assessmentEntries:()=>entries,recordAssessment:(_owner,_id,result)=>{entries.push(result);fs.writeFileSync(path.join(root,'assessment.json'),JSON.stringify({entries,scope:'real-local-model-retrieval-not-language-training',productionAccountChanged:false},null,2));console.log(JSON.stringify({tested:entries.length,passed:result.passed,language:result.language,status:result.retrievalStatus,durationMs:result.durationMs,similarity:result.similarity,margin:result.margin,disambiguated:result.disambiguated}));}},archive,'isolated-evaluation',new LocalTeacherRecall(),probes);
console.log(JSON.stringify({root,mode:'isolated-local-model-regression',expected:probes.length,subset:probes.length!==LEARNING_PROBES.length}));
try{
 for(const id of new Set(LEARNING_PROBES.map(p=>p.referenceId))){const c=localTeacherEvidence.cards.find(c=>c.id===id)!;const r=storeTeacherLesson(memory,archive,'isolated-evaluation',{key:c.key,value:c.value},{lessonId:'evaluation-source:'+id,fingerprint:'evaluation:'+id,models:[],approval:'source-backed'});if(!r.exactRecall)throw Error('ISOLATED_SEED_NOT_CONFIRMED');}
 const before=JSON.stringify(memory.getState());for(let cycle=5;cycle<=probes.length*5;cycle+=5){const previous=entries.length;await service.tick(cycle);if(entries.length===previous)throw Error('LOCAL_ASSESSMENT_NOT_CONFIRMED_NO_AUTOMATIC_RETRY');}
 if(JSON.stringify(memory.getState())!==before)throw Error('EVALUATION_MUTATED_MEMORY');
 const result={tested:entries.length,passed:entries.filter(r=>r.passed).length,failed:entries.filter(r=>!r.passed).length,expected:probes.length,memoryUnchanged:true,productionAccountChanged:false,languageWeightsTrained:false,independentValidation:false,scope:'development-probe-retrieval-not-independent-generalization'};
 fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({root,...result}));
 if(result.tested!==result.expected||result.failed)process.exitCode=1;
}catch(error){fs.writeFileSync(path.join(root,'verification.json'),JSON.stringify({confirmed:false,tested:entries.length,productionAccountChanged:false,code:'LOCAL_ASSESSMENT_NOT_CONFIRMED'},null,2));throw error;}finally{service.close();}
