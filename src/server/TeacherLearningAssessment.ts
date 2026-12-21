import {createHash} from 'node:crypto';
import type {ArchiveKnowledgeReplayEngine} from '../biophysics/ArchiveKnowledgeReplayEngine';
import {localTeacherEvidence} from './TeacherEvidence';
import {LocalTeacherRecall} from './LocalTeacherRecall';

export interface LearningProbe {id:string;referenceId:string;language:'bn'|'en'|'banglish';query:string;expect:'answer'|'abstain';}
// Evaluation-only data: never included in teaching prompts, aliases, training
// exports or reference selection. A passing probe is not general reasoning proof.
export const LEARNING_PROBES:readonly LearningProbe[]=[
 {id:'bit-bn',referenceId:'bit-definition',language:'bn',query:'কম্পিউটারের একটি বিটের সম্ভাব্য মান কী কী?',expect:'answer'},
 {id:'bit-en',referenceId:'bit-definition',language:'en',query:'Which two values can one binary digit represent?',expect:'answer'},
 {id:'bit-treatment',referenceId:'bit-definition',language:'en',query:'How should a person treat a painful eye?',expect:'abstain'},
 {id:'heart-bn',referenceId:'heart-function',language:'bn',query:'হৃদপিণ্ড শরীরে কী পাম্প করে?',expect:'answer'},
 {id:'heart-banglish',referenceId:'heart-function',language:'banglish',query:'heart shorire ki pump kore?',expect:'answer'},
 {id:'heart-negation',referenceId:'heart-function',language:'en',query:'Do not tell me what a heart pumps; tell me how to repair a broken bicycle chain.',expect:'abstain'},
 {id:'condensation-en',referenceId:'condensation-change',language:'en',query:'When vapor condenses, what state of water does it become?',expect:'answer'},
 {id:'condensation-bn',referenceId:'condensation-change',language:'bn',query:'ঘনীভবনের সময় জলীয় বাষ্প কীতে পরিণত হয়?',expect:'answer'},
 {id:'eye-nerve-bn',referenceId:'eye-nerve',language:'bn',query:'রেটিনা থেকে মস্তিষ্কে সংকেত কোন স্নায়ু নিয়ে যায়?',expect:'answer'},
 {id:'ear-nerve-banglish',referenceId:'ear-nerve',language:'banglish',query:'kan theke electrical signal brain e kon nerve niye jay?',expect:'answer'},
 {id:'voice-bn',referenceId:'voice-vibration',language:'bn',query:'মানুষের গলার স্বর তৈরি করতে কোন অংশ কম্পিত হয়?',expect:'answer'},
 {id:'voice-quotation',referenceId:'voice-vibration',language:'en',query:'My friend asked "what vibrates to make a voice?". I am only quoting her, not asking that question.',expect:'abstain'}
];
export const ASSESSMENT_REVISION='whole-query-intent-8b-v4-literal';
type Result={id:string;referenceId:string;language:string;query:string;expect:string;passed:boolean;retrievalStatus:string;scope:string;revision:string;durationMs:number;similarity:number|null;margin:number|null;disambiguated:boolean;weightsTrained:false;at:string};
export interface AssessmentLedger {assessmentEntries(owner:string):Result[];recordAssessment(owner:string,id:string,result:Result):void;assessmentAttempt?(probeId:string,status:string):void;}
export class TeacherLearningAssessment {
 private cycle=-1;private closed=false;
 constructor(private ledger:AssessmentLedger,private archive:ArchiveKnowledgeReplayEngine,private owner:string,private recall=new LocalTeacherRecall(),private readonly probes:readonly LearningProbe[]=LEARNING_PROBES){}
 interrupt(){this.recall.cancel();}
 async tick(cycle:number){
  if(this.closed||cycle<5||cycle%5!==0||cycle===this.cycle)return;
  this.cycle=cycle;
  const done=new Set(this.ledger.assessmentEntries(this.owner).map(r=>r.id));
  for(const probe of this.probes){
   const card=localTeacherEvidence.cards.find(c=>c.id===probe.referenceId);if(!card)continue;
   const current=this.archive.recall(this.owner,card.key);if(current.status!=='known'||current.value!==card.value)continue;
   const id=createHash('sha256').update(JSON.stringify({owner:this.owner,probe,cardValue:card.value,revision:ASSESSMENT_REVISION})).digest('hex');if(done.has(id))continue;
   const started=performance.now(),result=await this.recall.search(this.archive,this.owner,probe.query);
   // Interruptions/transport failures are neither educational failures nor passes.
   if(this.closed||['unavailable','busy','pending','changed'].includes(result.summary.status)){if(!this.closed)this.ledger.assessmentAttempt?.(probe.id,result.summary.status);return;}
   const passed=probe.expect==='abstain'?result.recall===null:result.recall?.status==='known'&&result.recall.value===card.value;
   this.ledger.recordAssessment(this.owner,id,{...probe,id,passed,retrievalStatus:result.summary.status,scope:'development-probe-retrieval-not-independent-generalization',revision:ASSESSMENT_REVISION,durationMs:Math.round(performance.now()-started),similarity:result.summary.score,margin:result.summary.margin,disambiguated:result.summary.disambiguated,weightsTrained:false,at:new Date().toISOString()});return;
  }
 }
 close(){this.closed=true;this.recall.close();}
}
