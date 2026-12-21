import {localTeacherEvidence,type TeacherEvidencePolicy} from './TeacherEvidence';
import type {EpisodicSemanticMemoryEngine} from '../biophysics/EpisodicSemanticMemoryEngine';
import type {ArchiveKnowledgeReplayEngine} from '../biophysics/ArchiveKnowledgeReplayEngine';
import {validateTeacherLesson,checkedArithmetic,type TeacherLesson,type TeacherApproval} from './TeacherLab';
/** Called only under the existing brain mutation scheduler after founder or
 * deterministic-arithmetic approval. No chat command or model code executes. */
export function storeTeacherLesson(memory:EpisodicSemanticMemoryEngine,archive:ArchiveKnowledgeReplayEngine,
 owner:string,input:TeacherLesson,provenance:{lessonId:string;fingerprint:string;models:string[];approval:TeacherApproval},evidencePolicy:TeacherEvidencePolicy=localTeacherEvidence){
 const lesson=validateTeacherLesson(input);
 if(!['founder-reviewed','verified-arithmetic','model-reviewed','source-backed'].includes(provenance.approval))throw new Error('INVALID_TEACHER_AUTHORITY');
 if(provenance.approval==='verified-arithmetic'&&!checkedArithmetic(lesson))throw new Error('UNVERIFIED_TEACHER_ARITHMETIC');
 const evidence=evidencePolicy.verify(lesson);
 if(['model-reviewed','source-backed'].includes(provenance.approval)&&!evidence.verified)throw new Error('INDEPENDENT_EVIDENCE_REQUIRED');
 let beforeRecallStatus='pending';
 try{archive.replay();const previous=archive.recall(owner,lesson.key);beforeRecallStatus=previous.status;
  if(previous.status==='pending')throw new Error('PRIOR_INDEX_PENDING');
  if(['model-reviewed','source-backed'].includes(provenance.approval)&&(previous.status==='conflict'||previous.status==='known'&&previous.value!==lesson.value))return {withheld:true,reason:'EXISTING_KNOWLEDGE_CONFLICT',memoryArchived:false,beforeRecallStatus,recallStatus:previous.status,exactRecall:false,previousKnowledgeKept:true,approvalAuthority:provenance.approval,independentTruthVerification:false,languageWeightsTrained:false};
  if(previous.status==='known'&&previous.value===lesson.value)return {alreadyKnown:true,memoryArchived:false,
   beforeRecallStatus,recallStatus:'known',exactRecall:true,previousKnowledgeKept:true,
   approvalAuthority:provenance.approval,evidence,sourceBacked:evidence.kind==='curated-source',deterministicArithmeticVerified:evidence.kind==='deterministic-arithmetic',
   testScope:'same-key-retention-not-unseen-reasoning',independentTruthVerification:false,languageWeightsTrained:false};
 }catch{return {withheld:true,deferred:true,reason:'PRIOR_KNOWLEDGE_NOT_CONFIRMED',memoryArchived:false,beforeRecallStatus,recallStatus:'pending',exactRecall:false,previousKnowledgeKept:true,approvalAuthority:provenance.approval,independentTruthVerification:false,languageWeightsTrained:false};}
 const episode=memory.encode({signalType:'reviewed-ai-teacher-lesson',sourceId:owner,sourceType:provenance.approval==='source-backed'?'ai-teacher-source-backed':provenance.approval==='model-reviewed'?'ai-teacher-model-reviewed':'ai-teacher-reviewed',
  sourceFingerprint:provenance.fingerprint,confidence:0,
  goal:provenance.approval==='verified-arithmetic'?'Founder-enabled verified arithmetic teaching':provenance.approval==='model-reviewed'?'User-enabled autonomous model-reviewed teaching (unverified)':provenance.approval==='source-backed'?'User-enabled teaching from a curator-reviewed local reference':'Founder-reviewed local teaching',
  lesson:provenance.approval==='verified-arithmetic'?'AI-generated arithmetic checked by local calculation':provenance.approval==='source-backed'?'Canonical local-reference statement; not general independent truth verification':'AI-generated proposal; not independently verified truth',
  outcome:'Stored explicit key/value, not language weights',
  payload:{accountId:owner,message:`মনে রাখো: ${lesson.key} = ${lesson.value}`,teacher:{...provenance,evidence}}});
 let recallStatus='pending',exactRecall=false;
 try{archive.replay();const observed=archive.recall(owner,lesson.key);recallStatus=observed.status;exactRecall=observed.status==='known'&&observed.value===lesson.value;}catch{/* Archive commit succeeded; derived replay may lag. */}
 return {episodeId:episode.id,sourceType:episode.provenance.sourceType,memoryArchived:true,beforeRecallStatus,recallStatus,exactRecall,
  testScope:'same-key-retention-not-unseen-reasoning',approvalAuthority:provenance.approval,
  evidence,sourceBacked:evidence.kind==='curated-source',deterministicArithmeticVerified:evidence.kind==='deterministic-arithmetic',independentTruthVerification:false,languageWeightsTrained:false};
}
