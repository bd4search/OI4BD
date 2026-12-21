import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import {atomicWriteFileSync} from '../utils/atomicWriteFile';
import {SharedBrainConversationEngine,type SharedConversationCheckpoint} from './SharedBrainConversationEngine';
import type {NeuralCircuit} from './NeuralCircuit';
import type {AudioLabel} from './LocalAudioPerception';
import type {AlignedEarInput,AlignedEarOutput} from './alignedEarTask';
import {SharedDocumentMemory,type SharedDocumentCheckpoint} from './SharedDocumentMemory';
import type {DocumentDetail,DocumentLearningEngine} from './DocumentLearningEngine';
import {SharedExplicitArchive,type SharedArchiveCheckpoint,type ArchiveRequest} from './SharedExplicitArchive';
import {parseMemoryCommand} from './ArchiveKnowledgeReplayEngine';
import {validateFeatureObservation,validateScopedAssemblyContent} from './ScopedFeatureLearning';
import type {HippocampusCircuit} from './HippocampusCircuit';
import {finalAnswerMechanism} from './MechanismEvidence';

const sharedScope='conversation-documents-archive-membranes-and-learning-content-not-full-brain' as const;
interface SharedBundle {
  schema:'oi.shared-session-bundle.v4'; scope:typeof sharedScope;
  primaryAccountId:string; conversation:SharedConversationCheckpoint;
  membranes:ReturnType<NeuralCircuit['exportMembraneCheckpoint']>;
  documents:SharedDocumentCheckpoint;
  archive:SharedArchiveCheckpoint;
  learning:ReturnType<HippocampusCircuit['exportLearningContent']>;
}
interface Envelope {schema:'oi.shared-session-file.v1';sha256:string;payload:SharedBundle;}
const hash=(s:string)=>crypto.createHash('sha256').update(s).digest('hex');
const encode=(payload:SharedBundle)=>JSON.stringify({schema:'oi.shared-session-file.v1',sha256:hash(JSON.stringify(payload)),payload},null,2);

/** Single-writer, single-file joint commit for the DECLARED owners only.
 * Not a whole-body transaction, cross-file DB commit or hostile-file signature.
 * The caller must not mutate the supplied runtime outside this service.
 * A stale crash lock is NOT guessed away; explicit recovery is required.
 */
export class SharedBrainPersistence {
  private tail:Promise<void>=Promise.resolve(); private pending=0;
  private closing=false;private closed=false;private sealed=false;private closeResult?:Promise<void>;
  private lastBytes='';private readonly lockFile:string;private readonly lockToken=crypto.randomUUID();private lockFd?:number;
  private allowedAccounts=new Set<string>();
  private documents!:SharedDocumentMemory;
  private archive!:SharedExplicitArchive;
  private constructor(private readonly runtime:SharedBrainConversationEngine,public readonly primaryAccountId:string,
    public readonly file:string,private readonly writer:(file:string,bytes:string)=>void){this.lockFile=file+'.lock';}
  static async open(runtime:SharedBrainConversationEngine,options:{primaryAccountId:string;file:string;initializeIfMissing:boolean;
    writer?:(file:string,bytes:string)=>void}){
    if(!path.isAbsolute(options.file))throw new Error('An absolute shared persistence path is required');
    if(runtime.brain.getHippocampus().getAnatomicalState())throw new Error('Shared learning-content persistence does not recover anatomical runtime; explicit full owner recovery required');
    const s=new SharedBrainPersistence(runtime,options.primaryAccountId,path.resolve(options.file),options.writer??atomicWriteFileSync);
    s.allowedAccounts=new Set((await runtime.checkpoint()).allowedAccounts);
    s.documents=new SharedDocumentMemory(s.allowedAccounts);
    s.archive=new SharedExplicitArchive(runtime.brainId,s.allowedAccounts,options.primaryAccountId);
    fs.mkdirSync(path.dirname(s.file),{recursive:true});
    try{
      if(fs.existsSync(s.file+'.recovery'))throw new Error('Shared recovery gate is active');
      s.lockFd=fs.openSync(s.lockFile,'wx',0o600);fs.writeFileSync(s.lockFd,JSON.stringify({schema:'oi.shared-writer-lock.v2',host:os.hostname(),pid:process.pid,token:s.lockToken}));fs.fsyncSync(s.lockFd);
      if(fs.existsSync(s.file+'.recovery'))throw new Error('Shared recovery gate appeared during writer claim');
      try{s.lastBytes=fs.readFileSync(s.file,'utf8');await s.restoreBundle(s.decode(s.lastBytes));}
      catch(error){
        if((error as NodeJS.ErrnoException).code!=='ENOENT'||!options.initializeIfMissing)throw error;
        const bytes=encode(await s.capture());s.writer(s.file,bytes);
        if(fs.readFileSync(s.file,'utf8')!==bytes)throw new Error('Initial shared session write verification failed');s.lastBytes=bytes;
      }
      return s;
    }catch(error){s.releaseLock();throw error;}
  }
  /** Validation for an explicit OFFLINE recovery tool. The supplied runtime
   * must be disposable: its declared owners are restored for semantic checks. */
  static async validateRecoveryFile(runtime:SharedBrainConversationEngine,options:{primaryAccountId:string;file:string}){
    if(!path.isAbsolute(options.file))throw new Error('Absolute recovery snapshot path required');
    if(runtime.brain.getHippocampus().getAnatomicalState())throw new Error('Shared learning-content persistence does not recover anatomical runtime');
    const s=new SharedBrainPersistence(runtime,options.primaryAccountId,path.resolve(options.file),atomicWriteFileSync);
    s.allowedAccounts=new Set((await runtime.checkpoint()).allowedAccounts);s.documents=new SharedDocumentMemory(s.allowedAccounts);
    s.archive=new SharedExplicitArchive(runtime.brainId,s.allowedAccounts,s.primaryAccountId);
    const bytes=fs.readFileSync(s.file,'utf8');await s.restoreBundle(s.decode(bytes));return {sha256:hash(bytes)};
  }
  private releaseLock(){
    if(this.lockFd===undefined)return;
    fs.closeSync(this.lockFd);this.lockFd=undefined;
    const lock=JSON.parse(fs.readFileSync(this.lockFile,'utf8'));
    if(lock.token!==this.lockToken)throw new Error('Shared persistence lock ownership changed');
    fs.unlinkSync(this.lockFile);
  }
  private async capture():Promise<SharedBundle>{
    const conversation=await this.runtime.checkpoint();
    if(!conversation.allowedAccounts.includes(this.primaryAccountId))throw new Error('Primary account missing from shared access boundary');
    const learning=this.runtime.brain.getHippocampus().exportLearningContent();validateScopedAssemblyContent(learning.assemblies,this.allowedAccounts,this.primaryAccountId);
    return {schema:'oi.shared-session-bundle.v4',scope:sharedScope,
      primaryAccountId:this.primaryAccountId,conversation,membranes:this.runtime.brain.getNeocortex().exportMembraneCheckpoint(),documents:this.documents.checkpoint(),archive:this.archive.checkpoint(),
      learning};
  }
  private decode(bytes:string):SharedBundle{
    let e:Envelope;try{e=JSON.parse(bytes) as Envelope;}catch{throw new Error('Invalid shared session JSON');}
    if(!e||e.schema!=='oi.shared-session-file.v1'||Object.keys(e).sort().join(',')!=='payload,schema,sha256'||
      typeof e.sha256!=='string'||e.sha256!==hash(JSON.stringify(e.payload)))throw new Error('Invalid shared session integrity envelope');
    let p=e.payload as any;
    if(p?.schema==='oi.shared-session-bundle.v1'&&p.scope==='conversation-and-cortical-membranes-not-full-brain'&&
      p.primaryAccountId===this.primaryAccountId&&Object.keys(p).sort().join(',')==='conversation,membranes,primaryAccountId,schema,scope'){
      // Read-only legacy upgrade: never invent/import legacy account documents.
      p={...p,schema:'oi.shared-session-bundle.v3',scope:'conversation-documents-archive-and-cortical-membranes-not-full-brain',documents:new SharedDocumentMemory(this.allowedAccounts).checkpoint(),archive:this.archive.checkpoint()};
    }
    if(p?.schema==='oi.shared-session-bundle.v2'&&p.scope==='conversation-documents-and-cortical-membranes-not-full-brain'&&
      p.primaryAccountId===this.primaryAccountId&&Object.keys(p).sort().join(',')==='conversation,documents,membranes,primaryAccountId,schema,scope'){
      p={...p,schema:'oi.shared-session-bundle.v3',scope:'conversation-documents-archive-and-cortical-membranes-not-full-brain',archive:this.archive.checkpoint()};
    }
    if(p?.schema==='oi.shared-session-bundle.v3'&&p.scope==='conversation-documents-archive-and-cortical-membranes-not-full-brain'&&
      p.primaryAccountId===this.primaryAccountId&&Object.keys(p).sort().join(',')==='archive,conversation,documents,membranes,primaryAccountId,schema,scope'){
      const learning=this.runtime.brain.getHippocampus().exportLearningContent();
      if(learning.guided.experiences.length||learning.assemblies.observations.length)throw new Error('Legacy file has no learning content; explicit owner migration required');
      p={...p,schema:'oi.shared-session-bundle.v4',scope:sharedScope,learning};
    }
    if(!p||p.schema!=='oi.shared-session-bundle.v4'||p.scope!==sharedScope||
      p.primaryAccountId!==this.primaryAccountId||Object.keys(p).sort().join(',')!=='archive,conversation,documents,learning,membranes,primaryAccountId,schema,scope')throw new Error('Invalid shared session owner/scope');
    return p;
  }
  private async restoreBundle(p:SharedBundle){
    // Validate all cell/glia owners BEFORE committing any language context.
    const circuit=this.runtime.brain.getNeocortex(),membranes=circuit.validateMembraneCheckpoint(p.membranes);
    const documents=this.documents.validate(p.documents);
    const archive=this.archive.validate(p.archive);
    const learning=this.runtime.brain.getHippocampus().validateLearningContent(p.learning);
    validateScopedAssemblyContent(learning.assemblies,this.allowedAccounts,this.primaryAccountId);
    await this.runtime.restore(p.conversation);circuit.importMembraneCheckpoint(membranes);
    this.documents.restore(documents);
    this.archive.restore(archive);
    this.runtime.brain.getHippocampus().importLearningContent(learning);
  }
  private enqueue<T>(work:()=>T|Promise<T>):Promise<T>{
    if(this.closing||this.closed||this.sealed)return Promise.reject(new Error('Shared persistence unavailable; recovery required'));
    if(this.pending>=32)return Promise.reject(new Error('Shared persistence queue full'));
    this.pending++;const result=this.tail.then(()=>{if(this.sealed)throw new Error('Shared persistence sealed after uncertain commit');return work();});
    this.tail=result.then(()=>undefined,()=>undefined);return result.finally(()=>{this.pending--;});
  }
  private mutate<T>(work:()=>T|Promise<T>):Promise<T>{return this.enqueue(async()=>{
    if(fs.readFileSync(this.file,'utf8')!==this.lastBytes){this.sealed=true;throw new Error('Shared session file changed outside its owner');}
    const before=await this.capture(),hippocampus=this.runtime.brain.getHippocampus();
    const runtimeLearning={guided:hippocampus.getExperienceMemory().exportCheckpoint(),assemblies:hippocampus.getAssemblies().exportCheckpoint()};
    let nextBytes:string|undefined,attempted=false;
    try{
      const value=await work();nextBytes=encode(await this.capture());
      if(nextBytes!==this.lastBytes){attempted=true;this.writer(this.file,nextBytes);
        if(fs.readFileSync(this.file,'utf8')!==nextBytes)throw new Error('Shared write verification failed');this.lastBytes=nextBytes;}
      return value;
    }catch(error){
      if(attempted){
        let observed:string|undefined;try{observed=fs.readFileSync(this.file,'utf8');}catch{}
        if(observed!==this.lastBytes){
          this.sealed=true;
          if(observed===nextBytes)this.lastBytes=observed;
          // Never rewind memory behind a possibly committed disk generation.
          throw new Error('Shared commit outcome uncertain; sealed until verified restart');
        }
      }
      try{
        await this.restoreBundle(before);
        // Restore the pre-operation drives/content without rewinding clocks of
        // an independently advanced biological owner. This is not body rollback.
        hippocampus.getExperienceMemory().importCheckpoint({...runtimeLearning.guided,timeMs:hippocampus.getExperienceMemory().getState().timeMs});
        hippocampus.getAssemblies().importCheckpoint({...runtimeLearning.assemblies,
          learner:{...runtimeLearning.assemblies.learner,timeMs:hippocampus.getAssemblies().getState().timeMs}});
      }catch{this.sealed=true;throw new Error('Shared rollback failed; recovery required');}
      throw error;
    }
  });}
  chat(account:string,text:string,inquiryId?:string,operationId?:string){return this.mutate(async()=>{
    const command=inquiryId===undefined?parseMemoryCommand(text):null;
    if(command){
      if(command.kind==='learn'){
        const saved=this.archive.append(account,operationId??crypto.randomUUID(),{kind:'assert',key:command.key,value:command.value});
        // An idempotent retry must not advance a second language generation.
        const message=`তথ্যটি ব্যক্তিগত স্মৃতিতে উৎসসহ সংরক্ষিত: ${command.key}। উৎস: ${saved.episodeId}। এটি আপনার দেওয়া তথ্য; স্বাধীনভাবে যাচাইকৃত নয়।`;
        if(saved.duplicate)return this.runtime.explicitMemoryReply(account,text,message,false);
        return this.runtime.explicitMemoryReply(account,text,message);
      }
      const recalled=this.archive.recall(account,command.key),reply=recalled.status==='known'?`${recalled.value}\nউৎস: ${recalled.evidence.map(e=>e.episodeId).join(', ')}। ব্যবহারকারীর দেওয়া তথ্য; স্বাধীনভাবে যাচাইকৃত নয়।`
        :recalled.status==='conflict'?'এই বিষয়ে পরস্পরবিরোধী স্মৃতি আছে। উৎস দেখে সংশোধন প্রয়োজন।':'এই নামে সংরক্ষিত তথ্য পাইনি।';
      return this.runtime.explicitMemoryReply(account,text,reply);
    }
    const doc=/^(?:document|ডকুমেন্ট)\s*:\s*(.+)$/su.exec(text.trim());
    const found=doc?this.documents.recall(account,doc[1]):undefined;
    const reply=await this.runtime.chat(account,text,inquiryId);
    if(!found)return reply;
    return {...reply,mechanismEvidence:finalAnswerMechanism(reply.mechanismEvidence,'document-reconstruction'),brainReply:found.matches.length?found.matches.map(m=>`“${m.statement}”\nউৎস: ${m.title} (${m.conceptId}); document থেকে উদ্ধৃতি, স্বাধীনভাবে যাচাইকৃত নয়।`).join('\n\n'):'আপনার document-এ এই শব্দগুলোর মিল পাইনি।',
      activatedBrainState:{...reply.activatedBrainState,recalledConcept:'conversation:document-lexical-retrieval'}};
  });}
  documentSeed(account:string){return this.enqueue(()=>this.documents.seed(account));}
  archiveAppend(account:string,operationId:string,request:ArchiveRequest){const owned=structuredClone(request);return this.mutate(()=>this.archive.append(account,operationId,owned));}
  archiveRecall(account:string,key:string){return this.enqueue(()=>this.archive.recall(account,key));}
  archiveHistory(account:string,episodeId:string){return this.enqueue(()=>this.archive.history(account,episodeId));}
  archiveStatus(account:string){return this.enqueue(()=>this.archive.status(account));}
  commitDocuments(account:string,jobId:string,sourceSha256:string,revision:number,documents:Array<[string,DocumentDetail]>,cellular:ReturnType<DocumentLearningEngine['exportCellularLearningState']>){
    const owned=structuredClone({documents,cellular});return this.mutate(()=>this.documents.commit(account,jobId,sourceSha256,revision,owned.documents,owned.cellular));
  }
  learnedDocuments(account:string){return this.enqueue(()=>this.documents.documents(account));}
  documentCommitted(account:string,jobId:string){return this.enqueue(()=>this.documents.committed(account,jobId));}
  hearAligned(account:string,samples:Float32Array,sha256:string,label:AudioLabel|undefined,processor:(input:AlignedEarInput)=>Promise<AlignedEarOutput>,signal?:AbortSignal){
    const owned=samples.slice();return this.mutate(async()=>{if(signal?.aborted)throw new Error('Audio cancelled');
      const value=await this.runtime.hearAligned(account,owned,sha256,label,processor);if(signal?.aborted)throw new Error('Audio cancelled before commit');return value;});
  }
  confirmTranscript(account:string,input:unknown){const copy=structuredClone(input);return this.mutate(()=>this.runtime.confirmTranscript(account,copy));}
  learnRoles(account:string,input:unknown){const copy=structuredClone(input);return this.mutate(()=>this.runtime.learnRoles(account,copy));}
  advanceInquiry(){return this.mutate(async()=>{
    const cp=await this.runtime.checkpoint();
    return cp.shared.semanticBeliefs?.inquiries.some(q=>q.status==='pending')?this.runtime.inquiries(this.primaryAccountId,true):[];
  });}
  isAllowed(account:string){return this.allowedAccounts.has(account);}
  audioReview(account:string){return this.enqueue(()=>this.runtime.audioReview(account));}
  inquiries(account:string){return this.enqueue(()=>this.runtime.inquiries(account,false));}
  languageReview(account:string){return this.enqueue(()=>this.runtime.languageReview(account));}
  observeFeatures(account:string,input:unknown){
    const o=validateFeatureObservation(structuredClone(input));
    if(o.visibility==='shared-general'&&account!==this.primaryAccountId)return Promise.reject(new Error('Founder publication review required'));
    return this.mutate(()=>this.runtime.observeFeatures(account,o));
  }
  predictFeatures(account:string,input:unknown){const copy=structuredClone(input);return this.enqueue(()=>this.runtime.predictFeatures(account,copy));}
  status(){return this.enqueue(async()=>({mode:'shared-preview',scope:sharedScope,
    learningRecovery:'content-only-clocks-and-transient-drives-not-restored',anatomicalRuntimeRecovery:false,
    brainId:this.runtime.brainId,explicitArchiveIdempotency:'v1',revision:(await this.runtime.checkpoint()).revision,fullBrainRecovery:false,legacyFallback:false}));}
  save(){return this.mutate(()=>true);}
  inspect<T>(read:(brain:SharedBrainConversationEngine['brain'])=>T){return this.enqueue(()=>read(this.runtime.brain));}
  close():Promise<void>{
    if(this.closeResult)return this.closeResult;
    this.closing=true;this.closeResult=this.tail.then(()=>{this.releaseLock();this.closed=true;});return this.closeResult;
  }
}
