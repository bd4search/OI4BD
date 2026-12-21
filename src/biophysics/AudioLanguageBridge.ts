import {SpeechCtc,type SpeechCtcCheckpoint} from './SpeechCtc';
import {validateLearningSource,type LearningSourceIdentity} from './LearningSourceIdentity';
export interface AuditoryPair {id:string;sourceHash:string;seconds:number;frames:number[][];transcript?:string;createdAt:number;confirmedBy?:LearningSourceIdentity}
export interface AudioLanguageState {version:1;revision:'routed-spike-membrane-context-ctc-v1';pending?:AuditoryPair;latestSourceHash?:string;examples:AuditoryPair[];model?:SpeechCtcCheckpoint;updates:number}
const validId=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9-]{36}$/i.test(s);
const context=(x:number[][])=>x.map((_,t)=>[-1,0,1].flatMap(d=>x[t+d]??new Array(18).fill(0)));
function validatePair(p:AuditoryPair,confirmed:boolean){
 if(p?.confirmedBy){const s=validateLearningSource(p.confirmedBy);if(!confirmed||s.channel!=='confirmed-audio-transcript')throw new Error('Invalid audio pair attribution');}
 if(!p||!validId(p.id)||!/^([a-f0-9]{64})$/.test(p.sourceHash)||!Number.isFinite(p.createdAt)||p.createdAt<0||
  !Number.isFinite(p.seconds)||p.seconds<1||p.seconds>20||!Array.isArray(p.frames)||p.frames.length!==Math.ceil(Math.round(p.seconds*16000)/512)||
  Array.from(p.frames).some(r=>!Array.isArray(r)||r.length!==18||Array.from(r).some(v=>typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>10))||
  (confirmed&&(typeof p.transcript!=='string'||!p.transcript.trim()||Array.from(p.transcript).length>512)))throw new Error('Invalid audio-language pair');
}
/** Supervised connection, not validated ASR. Never auto-execute a model hypothesis. */
export class AudioLanguageBridge {
 private state:AudioLanguageState={version:1,revision:'routed-spike-membrane-context-ctc-v1',examples:[],updates:0};
 exportState(){return structuredClone(this.state);}
 importState(input:unknown){
  if(input===undefined){this.state={version:1,revision:'routed-spike-membrane-context-ctc-v1',examples:[],updates:0};return;}
  const s=input as AudioLanguageState;
  if(!s||s.version!==1||s.revision!=='routed-spike-membrane-context-ctc-v1'||!Array.isArray(s.examples)||s.examples.length>8||
   !Number.isSafeInteger(s.updates)||s.updates<0||new Set(s.examples.map(p=>p?.sourceHash)).size!==s.examples.length)throw new Error('Invalid audio-language state');
  for(const p of s.examples)validatePair(p,true);if(s.pending)validatePair(s.pending,false);
  if(s.latestSourceHash!==undefined&&(typeof s.latestSourceHash!=='string'||!/^[a-f0-9]{64}$/.test(s.latestSourceHash)||
   (s.pending?s.pending.sourceHash!==s.latestSourceHash:!s.examples.some(p=>p.sourceHash===s.latestSourceHash))))throw new Error('Unbound latest audio source');
  if(s.model){const m=new SpeechCtc(['?'],54);m.importState(s.model);if(s.model.dimensions!==54)throw new Error('Invalid auditory model features');
   for(const p of s.examples)if(Array.from(p.transcript!).some(c=>!s.model!.alphabet.includes(c)))throw new Error('Missing transcript alphabet');}
  if(s.examples.length&&!s.model)throw new Error('Missing auditory weights');
  this.state=structuredClone(s);
 }
 observe(frames:number[][],sourceHash:string,seconds:number,hasRoutedSignal:boolean){
  if(typeof hasRoutedSignal!=='boolean')throw new Error('Invalid routed audio flag');
  if(!hasRoutedSignal){delete this.state.pending;delete this.state.latestSourceHash;return;}
  const pair:AuditoryPair={id:globalThis.crypto.randomUUID(),sourceHash,seconds,frames,createdAt:Date.now()};validatePair(pair,false);
  const known=this.state.examples.find(p=>p.sourceHash===sourceHash);
  if(known&&known.seconds!==seconds)throw new Error('Conflicting audio duration for existing source');
  this.state.pending=structuredClone(pair);
  this.state.latestSourceHash=sourceHash;
 }
 /** Exact, account-owned PCM source recall, NOT speech recognition. The server
  * computes this hash from decoded PCM; a filename or CTC hypothesis never
  * qualifies. No command execution, semantic replay or training occurs here. */
 confirmedReadback(){
  const hash=this.state.latestSourceHash??this.state.pending?.sourceHash;
  const example=hash?this.state.examples.find(p=>p.sourceHash===hash):undefined;
  return example?{transcript:example.transcript!,authority:'user-confirmed-exact-source-recall' as const,
   independentlyTranscribed:false as const}:null;
 }
 review(){
  const p=this.state.pending;
  let candidateText:string|null=null;
  if(p&&this.state.model){const model=new SpeechCtc(['?'],54);model.importState(this.state.model);candidateText=model.decode(context(p.frames));}
  return {available:!!p,observationId:p?.id??null,seconds:p?.seconds??null,examples:this.state.examples.length,updates:this.state.updates,
   candidateText,candidateAuthority:'unverified-local-model-hypothesis-not-independent-transcription',
   scope:'user-confirmed-audio-text-pairing-not-automatic-understanding',transcriptionValidated:false};
 }
 confirm(input:unknown,source?:LearningSourceIdentity){
  if(source){source=validateLearningSource(source);if(source.channel!=='confirmed-audio-transcript')throw new Error('Invalid audio confirmation channel');}
  const i=input as {observationId:string;transcript:string;confirmed:boolean},p=this.state.pending;
  if(!i||i.confirmed!==true||!p||i.observationId!==p.id||Date.now()<p.createdAt||Date.now()-p.createdAt>86400000||typeof i.transcript!=='string'||!i.transcript.trim()||Array.from(i.transcript).length>512)throw new Error('Unconfirmed, stale or foreign audio pairing');
  const transcript=i.transcript.trim().replace(/\s+/gu,' '),duplicate=this.state.examples.find(x=>x.sourceHash===p.sourceHash);
  if(duplicate){if(duplicate.transcript!==transcript)throw new Error('Conflicting transcript for existing source');this.state.latestSourceHash=p.sourceHash;delete this.state.pending;return {accepted:false,reason:'duplicate',examples:this.state.examples.length,updates:0,lossBefore:null,lossAfter:null,transcript};}
  if(this.state.examples.length>=8)throw new Error('Audio-language corpus capacity');
  const labels=Array.from(transcript),minimum=labels.length+labels.filter((c,k)=>k>0&&c===labels[k-1]).length;
  if(minimum>p.frames.length)throw new Error('Transcript too long for CTC alignment');
  const s=this.exportState(),alphabet=[...(s.model?.alphabet??[])];for(const c of labels)if(!alphabet.includes(c))alphabet.push(c);
  const model=new SpeechCtc(alphabet,54),cp=model.exportState();
  if(s.model){for(let k=0;k<s.model.weights.length;k++)cp.weights[k]=[...s.model.weights[k]];
   for(let k=s.model.weights.length;k<cp.weights.length;k++)cp.weights[k][54]=-8;model.importState(cp);}
  const example={...structuredClone(p),transcript,...(source?{confirmedBy:{...source}}:{})},examples=[...s.examples,example],x=context(p.frames),before=model.evaluate(x,transcript);
  let updates=0;
  for(let n=0;n<24;n++){const item=examples[n%examples.length];if(model.trainStep(context(item.frames),item.transcript!,1).updated)updates++;}
  const after=model.evaluate(x,transcript);if(!(after<before)||!updates)throw new Error('Audio training did not improve objective');
  s.examples=examples;s.model=model.exportState();s.updates+=updates;s.latestSourceHash=p.sourceHash;delete s.pending;
  if(!Number.isSafeInteger(s.updates))throw new Error('Audio update capacity');
  const validated=new AudioLanguageBridge();validated.importState(s);this.state=validated.exportState();
  return {accepted:true,reason:'updated',examples:examples.length,updates,lossBefore:before,lossAfter:after,transcript};
 }
}
