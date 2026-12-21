import type {EpisodicSemanticMemoryEngine} from '../biophysics/EpisodicSemanticMemoryEngine';
import type {ArchiveKnowledgeReplayEngine} from '../biophysics/ArchiveKnowledgeReplayEngine';
import {localTeacherEvidence} from './TeacherEvidence';
import type {TeacherLesson} from './TeacherLab';
export function reconcileTeacherMemory(memory:EpisodicSemanticMemoryEngine,archive:ArchiveKnowledgeReplayEngine,input:{owner:string;lessonId:string;episodeId:string;newLessonId:string;correction?:TeacherLesson}){
 const latest=memory.history(input.episodeId,1)[0];if(!latest)throw Error('ORIGINAL_TEACHER_EPISODE_MISSING');
 const payload=JSON.parse(latest.content??'{}');if(payload.accountId!==input.owner)throw Error('TEACHER_CORRECTION_OWNER_MISMATCH');
 const sameRepair=payload.teacher?.correctionOfLessonId===input.lessonId;
 if(!sameRepair&&(!['ai-teacher-model-reviewed','ai-teacher-source-backed'].includes(latest.provenance.sourceType)||payload.teacher?.lessonId!==input.lessonId))return {corrected:false,ownerRevisionProtected:true,receipt:{episodeId:latest.id}};
 const evidence=input.correction?localTeacherEvidence.verify(input.correction):null;if(input.correction&&!evidence?.verified)throw Error('UNVERIFIED_TEACHER_CORRECTION');
 const episode=sameRepair?latest:memory.correctEpisode(input.episodeId,{signalType:'teacher-evidence-reconciliation',sourceId:input.owner,
  sourceType:input.correction?'ai-teacher-source-backed':'ai-teacher-quarantined',confidence:0,
  goal:'Keep historical claims; withdraw unsupported AI facts and apply explicit source corrections',lesson:'Source/counterexample evidence is required; model agreement is not verification',outcome:input.correction?'Source-backed corrected revision':'Unsupported AI claim withdrawn, original history retained',
  payload:{accountId:input.owner,...(input.correction?{message:`মনে রাখো: ${input.correction.key} = ${input.correction.value}`}:{quarantined:true}),teacher:{lessonId:input.newLessonId,correctionOfLessonId:input.lessonId,approval:'source-backed',evidence}}});
 let caughtUp=false;for(let i=0;i<10000;i++)if(archive.replay().caughtUp){caughtUp=true;break;}if(!caughtUp)throw Error('CORRECTION_REPLAY_PENDING');
 const recalled=input.correction?archive.recall(input.owner,input.correction.key):null;
 return {corrected:!!input.correction,receipt:{episodeId:episode.id,revision:episode.revision,sourceType:episode.provenance.sourceType,memoryArchived:!!input.correction,exactRecall:!!input.correction&&recalled?.status==='known'&&recalled.value===input.correction.value,approvalAuthority:'source-backed',evidence,independentTruthVerification:false,languageWeightsTrained:false}};
}
