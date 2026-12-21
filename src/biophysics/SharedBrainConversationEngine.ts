import {OrganicBrain} from './OrganicBrain';
import {LinguisticCortex,type BrainDialogueResponse} from './LinguisticCortex';
import {OrganicCognitiveLanguageEngine,type Phase1MemoryState,type Phase2MemoryState} from './OrganicCognitiveLanguageEngine';
import {validateLearningSource,validateCognitiveSourceOwner,type LearningSourceIdentity} from './LearningSourceIdentity';
import type {AudioLabel} from './LocalAudioPerception';
import type {AlignedEarInput,AlignedEarOutput} from './alignedEarTask';
import {validateFeatureObservation,validateFeatureQuery,scopedFeatures,scopedObservationId} from './ScopedFeatureLearning';
import {finalAnswerMechanism} from './MechanismEvidence';

interface SpeakerContext {
  identityEngrams:Phase1MemoryState['identityEngrams'];
  identityDialogue:Phase1MemoryState['identityDialogue'];
  recentFrames:Phase1MemoryState['recentFrames'];
  discourse?:NonNullable<Phase1MemoryState['semanticBeliefs']>['discourse'];
  audioConversation?:Phase1MemoryState['audioConversation'];
  audioLanguage?:Phase1MemoryState['audioLanguage'];
  conversationRules?:Phase1MemoryState['conversationRules'];
  roleLearning?:NonNullable<Phase1MemoryState['semanticBeliefs']>['roleLearning'];
  lexicon?:Phase1MemoryState['lexicon'];
  legacyUserIdentity?:string|null;
}
export interface SharedConversationCheckpoint {
  schema:'oi.shared-conversation.v1';
  scope:'language-and-speaker-context-not-full-brain';
  brainId:string; allowedAccounts:string[]; revision:number;
  legacyBrainName?:string|null;
  shared:Phase1MemoryState; distributed:Phase2MemoryState;
  speakers:Array<{accountId:string;context:SpeakerContext}>;
}
const validKey=(s:unknown):s is string=>typeof s==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,159}$/.test(s);
const emptyContext=():SpeakerContext=>({identityEngrams:[],identityDialogue:{previous:[]},recentFrames:[]});

/** One actual brain/cognitive owner, serialized operations and per-speaker
 * conversational views. No account selection, HTTP grant or disk migration is
 * inferred by this service. Its caller must authenticate and authorize accounts.
 * General facts are shared. Literal reply rules, supervised audio models and
 * self-reports are speaker-scoped; raw
 * legacy document/distributed recall is NOT exposed as a cross-account fallback.
 */
export class SharedBrainConversationEngine {
  private readonly cortex:LinguisticCortex;
  private readonly cognitive:OrganicCognitiveLanguageEngine;
  private shared:Phase1MemoryState;
  private readonly speakers=new Map<string,SpeakerContext>();
  private revision=0;
  private tail:Promise<void>=Promise.resolve();
  private pending=0;
  private legacyBrainName?:string|null;
  private readonly accounts:ReadonlySet<string>;
  constructor(public readonly brainId:string,allowedAccounts:string[],public readonly brain:OrganicBrain) {
    if(!validKey(brainId)||!Array.isArray(allowedAccounts)||!allowedAccounts.length||allowedAccounts.length>64||
      allowedAccounts.some(id=>!validKey(id))||new Set(allowedAccounts).size!==allowedAccounts.length)throw new Error('Explicit brain identity and unique allowed accounts required');
    this.accounts=new Set(allowedAccounts);
    this.cortex=new LinguisticCortex(brain);
    this.cognitive=new OrganicCognitiveLanguageEngine(this.cortex,raw=>({userInput:raw,
      brainReply:'এই কথার অর্থ নির্ভরযোগ্যভাবে বুঝতে পারিনি। আরেকভাবে বলবেন?',emotionalTone:'শান্ত ও অনুসন্ধিৎসু',
      activatedBrainState:{...brain.getCurrentDialogueState(),recalledConcept:'conversation:shared-bounded-abstention'}}),true);
    this.shared=this.globalPart(this.cognitive.exportState());
  }
  /** Stage the explicitly selected primary's LANGUAGE data on its SAME brain.
   * Never reads a live registry, combines other owners, or deletes originals.
   * Old personal records stay in the primary account compartment; absent source
   * metadata stays unknown. Full primary biological recovery is a separate scope.
   */
  static async fromPrimary(input:{brainId:string;primaryAccountId:string;allowedAccounts:string[];brain:OrganicBrain;
    phase1:Phase1MemoryState;phase2:Phase2MemoryState;legacyUserIdentity?:string|null;legacyBrainName?:string|null}) {
    if(!input.allowedAccounts.includes(input.primaryAccountId))throw new Error('Primary account must be explicitly authorized');
    const runtime=new SharedBrainConversationEngine(input.brainId,input.allowedAccounts,input.brain);
    const state=structuredClone(input.phase1),speakerId='account:'+input.primaryAccountId;
    for(const b of state.semanticBeliefs?.beliefs??[]){
      if(!b.speakerId&&(b.claims.some(c=>c.sourceKind==='self-report')||['আপনি','speaker','user'].includes(b.subject))){
        if(b.claims.some(c=>c.sources?.some(s=>s.speakerId!==speakerId)))throw new Error('Legacy self-report attribution needs review');
        b.speakerId=speakerId;
      }
    }
    for(const q of state.semanticBeliefs?.inquiries??[]){
      const belief=state.semanticBeliefs?.beliefs.find(b=>b.id===q.beliefId);
      if(!q.speakerId&&(belief?.speakerId||['আপনি','speaker','user'].includes(q.subject)))q.speakerId=belief?.speakerId??speakerId;
    }
    const pending=state.identityDialogue?.pending;
    if(pending?.conceptId==='brain_identity'&&pending.previousValue===undefined){
      const base=state.identityEngrams.find(e=>e.conceptId==='brain_identity')?.value??input.legacyBrainName;
      if(!base)throw new Error('Legacy brain-name proposal needs an explicit base identity');
      pending.previousValue=base;
    }
    const cp=await runtime.checkpoint();cp.shared=runtime.globalPart(state);cp.distributed=structuredClone(input.phase2);
    cp.legacyBrainName=input.legacyBrainName??null;
    cp.speakers=[{accountId:input.primaryAccountId,context:{...runtime.contextPart(state),legacyUserIdentity:input.legacyUserIdentity??null}}];
    await runtime.restore(cp);return runtime;
  }
  private enqueue<T>(work:()=>T|Promise<T>):Promise<T>{
    if(this.pending>=32)return Promise.reject(new Error('Shared brain operation queue full'));
    this.pending++;const result=this.tail.then(work);
    this.tail=result.then(()=>undefined,()=>undefined);
    return result.finally(()=>{this.pending--;});
  }
  private source(accountId:string,channel:LearningSourceIdentity['channel']) {
    if(!this.accounts.has(accountId))throw new Error('Account not authorized for this shared brain');
    return validateLearningSource({schema:'oi.learning-source.v1',brainId:this.brainId,speakerId:'account:'+accountId,
      observationId:globalThis.crypto.randomUUID(),channel,authority:'authenticated-account-input'});
  }
  private globalPart(state:Phase1MemoryState):Phase1MemoryState{
    const s=structuredClone(state);
    s.identityEngrams=s.identityEngrams.filter(e=>e.conceptId==='brain_identity');s.identityDialogue={previous:[]};s.recentFrames=[];
    if(s.semanticBeliefs){delete s.semanticBeliefs.discourse;delete s.semanticBeliefs.roleLearning;}
    s.conversationRules={version:1,nextId:1,rules:[]};
    delete s.audioConversation;delete s.audioLanguage;delete s.lexicon;return s;
  }
  private contextPart(state:Phase1MemoryState):SpeakerContext{
    return structuredClone({identityEngrams:state.identityEngrams.filter(e=>e.conceptId==='user_identity'),
      identityDialogue:state.identityDialogue,recentFrames:state.recentFrames,
      ...(state.semanticBeliefs?.discourse?{discourse:state.semanticBeliefs.discourse}:{}),
      ...(state.semanticBeliefs?.roleLearning?{roleLearning:state.semanticBeliefs.roleLearning}:{}),
      ...(state.audioConversation?{audioConversation:state.audioConversation}:{}),
      ...(state.conversationRules?{conversationRules:state.conversationRules}:{}),
      ...(state.audioLanguage?{audioLanguage:state.audioLanguage}:{}),...(state.lexicon?{lexicon:state.lexicon}:{})});
  }
  private compose(shared:Phase1MemoryState,ctx:SpeakerContext):Phase1MemoryState{
    const s=structuredClone(shared);
    s.identityEngrams=[...s.identityEngrams,...structuredClone(ctx.identityEngrams)];
    s.identityDialogue=structuredClone(ctx.identityDialogue);s.recentFrames=structuredClone(ctx.recentFrames);
    if(s.semanticBeliefs){if(ctx.discourse)s.semanticBeliefs.discourse=structuredClone(ctx.discourse);else delete s.semanticBeliefs.discourse;}
    if(s.semanticBeliefs&&ctx.roleLearning)s.semanticBeliefs.roleLearning=structuredClone(ctx.roleLearning);
    if(ctx.audioConversation)s.audioConversation=structuredClone(ctx.audioConversation);
    if(ctx.audioLanguage)s.audioLanguage=structuredClone(ctx.audioLanguage);
    if(ctx.conversationRules)s.conversationRules=structuredClone(ctx.conversationRules);
    if(ctx.lexicon)s.lexicon=structuredClone(ctx.lexicon);
    return s;
  }
  private turn<T>(accountId:string,channel:LearningSourceIdentity['channel'],work:(source:LearningSourceIdentity)=>T|Promise<T>,commit:boolean|((value:T)=>boolean)=true):Promise<T>{
    if(!this.accounts.has(accountId))return Promise.reject(new Error('Account not authorized for this shared brain'));
    // Copy no caller-owned buffers here; audio entry point takes its own copy.
    return this.enqueue(async()=>{
      const source=this.source(accountId,channel);
      if(commit&&this.revision>=Number.MAX_SAFE_INTEGER-1)throw new Error('Shared conversation revision exhausted');
      const previous=this.cognitive.exportState(),distributed=this.cognitive.exportPhase2State();
      const oldUser=this.cortex.getLearnedUserIdentity(),oldBrain=this.cortex.getBrainName();
      const context=this.speakers.get(accountId)??emptyContext();
      try{
        this.cortex.setUserIdentity(context.legacyUserIdentity??null);this.cortex.setBrainName(this.legacyBrainName??null);
        this.cognitive.importState(this.compose(this.shared,context));
        const value=await work(source),next=this.cognitive.exportState();
        if(!(typeof commit==='function'?commit(value):commit)){this.cognitive.importState(previous);this.cognitive.importPhase2State(distributed);this.cortex.setUserIdentity(oldUser);this.cortex.setBrainName(oldBrain);return value;}
        validateCognitiveSourceOwner(next,this.brainId);
        this.shared=this.globalPart(next);
        this.speakers.set(accountId,{...this.contextPart(next),...(context.legacyUserIdentity?{legacyUserIdentity:context.legacyUserIdentity}:{})});
        this.revision++;return value;
      }catch(error){
        this.cognitive.importState(previous);this.cognitive.importPhase2State(distributed);
        this.cortex.setUserIdentity(oldUser);this.cortex.setBrainName(oldBrain);throw error;
      }
    });
  }
  chat(accountId:string,text:string,inquiryId?:string){return this.turn(accountId,'chat-text',source=>this.cognitive.processIncomingMessage(text,inquiryId,source));}
  observeFeatures(accountId:string,input:unknown){
    const o=validateFeatureObservation(structuredClone(input));
    return this.turn(accountId,'chat-text',source=>({...this.brain.observeExperience({id:scopedObservationId(accountId,o),sourceId:source.speakerId,
      features:scopedFeatures(accountId,o)}),visibility:o.visibility,semanticUnderstanding:false as const}),value=>value.learned);
  }
  predictFeatures(accountId:string,input:unknown){
    const q=validateFeatureQuery(structuredClone(input));return this.turn(accountId,'chat-text',()=>({visibility:q.visibility,
      predictions:this.brain.getHippocampus().getAssemblies().predict(scopedFeatures(accountId,q)),semanticUnderstanding:false as const}),false);
  }
  /** Archive commands have their own typed learning owner. Do not feed their
   * private free text into general semantic extraction as a second writer. */
  explicitMemoryReply(accountId:string,text:string,reply:string,commit=true){return this.turn(accountId,'chat-text',():BrainDialogueResponse=>{
    // It is still a new speaker turn: invalidate stale bare-yes/pronoun context
    // without parsing private archive payload into the shared semantic learner.
    const state=this.cognitive.exportState();if(state.identityDialogue)delete state.identityDialogue.pending;
    if(state.semanticBeliefs)delete state.semanticBeliefs.discourse;state.recentFrames=[];this.cognitive.importState(state);
    return {userInput:text,brainReply:reply,emotionalTone:'শান্ত ও অনুসন্ধিৎসু',
      mechanismEvidence:finalAnswerMechanism(undefined,'archive-memory-command'),
      activatedBrainState:{...this.brain.getCurrentDialogueState(),recalledConcept:'conversation:explicit-archive-memory'}};
  },commit);}
  hearAligned(accountId:string,samples:Float32Array,sha256:string,label:AudioLabel|undefined,processor:(input:AlignedEarInput)=>Promise<AlignedEarOutput>){
    const owned=samples.slice();return this.turn(accountId,'chat-text',()=>this.cognitive.processAudioAligned(owned,sha256,label,processor));
  }
  confirmTranscript(accountId:string,input:unknown){const owned=structuredClone(input);return this.turn(accountId,'confirmed-audio-transcript',source=>this.cognitive.confirmAudioTranscript(owned,source));}
  audioReview(accountId:string){return this.turn(accountId,'chat-text',()=>this.cognitive.getAudioLanguageReview(),false);}
  learnRoles(accountId:string,input:unknown){const owned=structuredClone(input);return this.turn(accountId,'chat-text',()=>this.cognitive.learnConfirmedLanguageRoles(owned));}
  languageReview(accountId:string){return this.turn(accountId,'chat-text',source=>({summary:this.cognitive.getLanguageLearningSummary(),proposals:this.cognitive.getLanguageRoleFeedbackProposals(source.speakerId)}),false);}
  inquiries(accountId:string,advance=true){return this.turn(accountId,'chat-text',source=>{
    if(advance)this.cognitive.advanceSemanticInquiry();return this.cognitive.getSemanticInquiries().filter(q=>q.speakerId===undefined||q.speakerId===source.speakerId);
  },advance);}
  checkpoint():Promise<SharedConversationCheckpoint>{return this.enqueue(()=>structuredClone({schema:'oi.shared-conversation.v1',
    scope:'language-and-speaker-context-not-full-brain',brainId:this.brainId,allowedAccounts:[...this.accounts].sort(),revision:this.revision,
    shared:this.shared,distributed:this.cognitive.exportPhase2State(),...(this.legacyBrainName!==undefined?{legacyBrainName:this.legacyBrainName}:{}),speakers:[...this.speakers].map(([accountId,context])=>({accountId,context}))}));}
  restore(input:unknown):Promise<void>{
    const owned=structuredClone(input);return this.enqueue(()=>{
      const cp=owned as SharedConversationCheckpoint;
      if(!cp||cp.schema!=='oi.shared-conversation.v1'||cp.scope!=='language-and-speaker-context-not-full-brain'||cp.brainId!==this.brainId||
        Object.keys(cp).some(k=>!['schema','scope','brainId','allowedAccounts','revision','shared','distributed','speakers','legacyBrainName'].includes(k))||
        !cp.distributed||!cp.distributed.distributed||
        !Array.isArray(cp.allowedAccounts)||JSON.stringify([...cp.allowedAccounts].sort())!==JSON.stringify([...this.accounts].sort())||
        !Number.isSafeInteger(cp.revision)||cp.revision<0||!Array.isArray(cp.speakers)||cp.speakers.length>this.accounts.size||
        new Set(cp.speakers.map(s=>s?.accountId)).size!==cp.speakers.length)throw new Error('Invalid shared conversation checkpoint');
      if(cp.legacyBrainName!==undefined&&cp.legacyBrainName!==null&&(typeof cp.legacyBrainName!=='string'||cp.legacyBrainName.length>1000))throw new Error('Invalid legacy brain identity');
      if(JSON.stringify(this.globalPart(cp.shared))!==JSON.stringify(cp.shared))throw new Error('Private context leaked into shared memory');
      validateCognitiveSourceOwner(cp.shared,this.brainId);
      const validator=new OrganicCognitiveLanguageEngine(new LinguisticCortex(this.brain));
      validator.importState(cp.shared);validator.importPhase2State(cp.distributed);
      for(const b of cp.shared.semanticBeliefs?.beliefs??[]){
        if(b.speakerId&&(!b.speakerId.startsWith('account:')||!this.accounts.has(b.speakerId.slice(8))))throw new Error('Unknown self-report speaker');
        if(!b.speakerId&&b.claims.some(c=>c.sourceKind==='self-report'))throw new Error('Unscoped legacy self-report requires explicit migration');
      }
      for(const q of cp.shared.semanticBeliefs?.inquiries??[])if(q.speakerId&&(!q.speakerId.startsWith('account:')||!this.accounts.has(q.speakerId.slice(8))))throw new Error('Unknown private inquiry speaker');
      for(const row of cp.speakers){
        if(!row||!this.accounts.has(row.accountId)||!row.context||!Array.isArray(row.context.identityEngrams)||row.context.identityEngrams.some(e=>e.conceptId!=='user_identity'))throw new Error('Invalid speaker context');
        if(Object.keys(row).some(k=>!['accountId','context'].includes(k))||Object.keys(row.context).some(k=>!['identityEngrams','identityDialogue','recentFrames','discourse','audioConversation','audioLanguage','conversationRules','roleLearning','lexicon','legacyUserIdentity'].includes(k)))throw new Error('Unknown speaker context field');
        const state=this.compose(cp.shared,row.context);validateCognitiveSourceOwner(state,this.brainId);validator.importState(state);
        if(row.context.lexicon?.claims.some(c=>c.sources?.some(s=>s.speakerId!=='account:'+row.accountId)))throw new Error('Lexical source belongs to a different speaker');
        for(const e of [...row.context.identityEngrams,...(row.context.identityDialogue?.previous??[])])if(e.conceptId==='user_identity'&&e.sources?.some(s=>s.speakerId!=='account:'+row.accountId))throw new Error('Foreign private identity context');
        const p=row.context.identityDialogue?.pending;if(p?.attribution&&p.attribution.speakerId!=='account:'+row.accountId)throw new Error('Foreign pending identity context');
        if(row.context.legacyUserIdentity!==undefined&&row.context.legacyUserIdentity!==null&&(typeof row.context.legacyUserIdentity!=='string'||row.context.legacyUserIdentity.length>1000))throw new Error('Invalid legacy identity view');
      }
      // Commit only after every speaker/owner validates; never steps the brain.
      this.shared=structuredClone(cp.shared);this.speakers.clear();for(const row of cp.speakers)this.speakers.set(row.accountId,structuredClone(row.context));
      this.cognitive.importPhase2State(cp.distributed);this.revision=cp.revision;this.legacyBrainName=cp.legacyBrainName;
    });
  }
}
