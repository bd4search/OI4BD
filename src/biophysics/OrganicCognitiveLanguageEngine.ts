import { LinguisticCortex,type BrainDialogueResponse } from './LinguisticCortex';
import { CognitiveSemanticFrameEngine,safeIdentityValue,type SemanticFrame } from './CognitiveSemanticFrameEngine';
import { DistributedAssociativeMemoryEngine,type DistributedMemoryState,type DistributedMemoryMatch } from './DistributedAssociativeMemoryEngine';
import { ConversationRules, type ConversationRuleState } from './ConversationRules';
import { SemanticBeliefEngine, type SemanticBeliefState } from './SemanticBeliefEngine';
import {LocalAudioPerception,type AudioPerceptionState,type AudioLabel} from './LocalAudioPerception';
import {OrganicEar,type OrganicEarState} from './OrganicEar';
import {AudioLanguageBridge,type AudioLanguageState} from './AudioLanguageBridge';
import type {AlignedEarInput,AlignedEarOutput} from './alignedEarTask';
import {validateAlignedEarOutput} from './AlignedEarBoundary';
import {validateAudioConversation,describeAudioConversation,describeConfirmedReadback,isAudioFollowup,isAudioSpeakerQuestion,type AudioConversationState} from './AudioConversation';
import {splitDiscourseTurn,nonAssertedTurn} from './DiscourseTurn';
import {validateLearningSource,validateLearningSources,withLearningSource,type LearningSourceIdentity} from './LearningSourceIdentity';
import {LearnedLexicon,validateUtteranceAnalysis,type LearnedLexiconState,type UtteranceAnalysis} from './LearnedLexicon';
import {confirmationAct,describeDialogueCapabilities} from './ConversationActs';
import {captureMechanismWitness,observeMechanism} from './MechanismEvidence';
interface IdentityEngram{value:string;conceptId:'user_identity'|'brain_identity';encodingCount:number;firstSeenMs:number;lastRecalledMs:number;context:string[];confidence:number;sources?:LearningSourceIdentity[];}
interface IdentityDialogue {pending?:{value:string;conceptId:'user_identity'|'brain_identity';source:string;createdAt:number;attribution?:LearningSourceIdentity;previousValue?:string};previous:IdentityEngram[];}
export interface Phase1MemoryState{identityEngrams:IdentityEngram[];recentFrames:SemanticFrame[];conversationRules?:ConversationRuleState;semanticBeliefs?:SemanticBeliefState;identityDialogue?:IdentityDialogue;audioPerception?:AudioPerceptionState;organicEar?:OrganicEarState;audioConversation?:AudioConversationState;audioLanguage?:AudioLanguageState;lexicon?:LearnedLexiconState;}
export interface Phase2MemoryState{distributed:DistributedMemoryState;}
export class OrganicCognitiveLanguageEngine{
 private readonly parser=new CognitiveSemanticFrameEngine();
 private readonly lexicon=new LearnedLexicon();
 private readonly identityEngrams=new Map<string,IdentityEngram>();
 private recentFrames:SemanticFrame[]=[];
 private readonly distributedMemory=new DistributedAssociativeMemoryEngine();
 private readonly conversationRules=new ConversationRules();
 private readonly semanticBeliefs:SemanticBeliefEngine;
 private identityDialogue:IdentityDialogue={previous:[]};
 private readonly audioPerception=new LocalAudioPerception();
 private readonly organicEar=new OrganicEar();
 private readonly audioLanguage=new AudioLanguageBridge();
 private audioConversation?:AudioConversationState;
 constructor(private readonly cortex:LinguisticCortex,private readonly legacyProcess:(rawText:string)=>BrainDialogueResponse=cortex.processIncomingMessage.bind(cortex),speakerIsolation=false){this.semanticBeliefs=new SemanticBeliefEngine(undefined,speakerIsolation);}
 public languageContext(){return {selfCapabilitiesFollowup:this.recentFrames.at(-1)?.cues.includes('self-capabilities-query')===true};}
 public needsLanguageAnalysis(raw:string,inquiryId?:string,source?:LearningSourceIdentity){const learned=this.resolveLearnedQuery(raw,source);return inquiryId===undefined&&confirmationAct(raw)===null&&raw.length<=1200&&!nonAssertedTurn(raw)&&this.parser.parse(raw).intent==='unknown'&&!learned.text&&!learned.blocked&&!this.semanticBeliefs.recognizesSingleAct(raw);}
 public learnedMemoryCues(raw:string){
  if(nonAssertedTurn(raw)||splitDiscourseTurn(raw).clauses.length!==1)return [];
  const variants=this.lexicon.variants(raw);
  return variants.blocked?[]:variants.texts;
 }
 private resolveLearnedQuery(raw:string,source?:LearningSourceIdentity):{text:string|null;blocked:boolean}{
  if(nonAssertedTurn(raw)||splitDiscourseTurn(raw).clauses.length!==1)return {text:null,blocked:false};
  if(this.semanticBeliefs.peekKnownQuestion(raw,source))return {text:null,blocked:false};
  const variants=this.lexicon.variants(raw);if(variants.blocked)return {text:null,blocked:true};
  const answers=new Map<string,string>();
  for(const text of variants.texts){const frame=this.parser.parse(text);
   if(['recall_brain_identity','recall_user_identity','recall_recent_identity','social'].includes(frame.intent))answers.set(frame.intent,text);
   else {const known=this.semanticBeliefs.peekKnownQuestion(text,source);if(known)answers.set('fact:'+known,text);}
  }
  return {text:answers.size===1?[...answers.values()][0]:null,blocked:answers.size>1};
 }
 public processIncomingMessage(rawText:string,inquiryId?:string,source?:LearningSourceIdentity,languageAnalysis?:UtteranceAnalysis):BrainDialogueResponse{
  const brain=this.cortex.getBrain();
  const before=captureMechanismWitness(brain,this.symbolicWitness());
  const response=this.processIncomingMessageCore(rawText,inquiryId,source,languageAnalysis);
  const after=captureMechanismWitness(brain,this.symbolicWitness());
  const driver=response.activatedBrainState.recalledConcept.startsWith('conversation:')||
   response.activatedBrainState.recalledConcept.startsWith('phase1:')?'symbolic-language-state':'legacy-language-path';
  return {...response,mechanismEvidence:observeMechanism(before,after,driver,languageAnalysis!==undefined)};
 }
 private symbolicWitness(){
  const {beliefs,roleLearning}=this.semanticBeliefs.exportState();
  // Discourse focus, timestamps and read-only lookup metadata are not new
  // knowledge. This detects declared symbolic store changes, not neural LTP.
  return JSON.stringify({beliefs,roleLearning,identities:[...this.identityEngrams.values()].map(e=>({conceptId:e.conceptId,value:e.value,encodingCount:e.encodingCount,sources:e.sources})),
   rules:this.conversationRules.exportState(),lexicon:this.lexicon.exportState()});
 }
 private processIncomingMessageCore(rawText:string,inquiryId?:string,source?:LearningSourceIdentity,languageAnalysis?:UtteranceAnalysis):BrainDialogueResponse{
  if(source)source=validateLearningSource(source);
  if(languageAnalysis){languageAnalysis=validateUtteranceAnalysis(rawText,languageAnalysis);
   if(inquiryId===undefined&&languageAnalysis.act==='equivalence'){
    this.lexicon.learn(rawText,languageAnalysis,source);
    this.semanticBeliefs.clearDiscourse();
    delete this.identityDialogue.pending;
    this.recentFrames=[...this.recentFrames.slice(-7),{...this.parser.parse(rawText),cues:['lexical-learning']}];
    const response=this.identityResponse(this.parser.parse(rawText),`শব্দের সম্পর্কটি উৎসসহ রেখেছি: ${languageAnalysis.pairs.map(p=>p.left+(p.equivalent?' ↔ ':' ≠ ')+p.right).join(', ')}। এটি আপনার শেখানো অর্থ; সব context-এ একই অর্থ ধরে নিচ্ছি না।`);
    response.activatedBrainState.recalledConcept='conversation:lexical-learning';return response;
   }
  }
  // Do not let a substring greeting swallow a second identity/audio question.
  // Only a fully recognized, non-reported batch can enter this path. Semantic
  // relation batches retain their own original-span parser and provenance.
  const parsed=splitDiscourseTurn(rawText);
  if(inquiryId===undefined&&!parsed.refusal&&!nonAssertedTurn(rawText)&&parsed.clauses.length>1&&
   parsed.clauses.every(c=>this.parser.parse(c.text).intent!=='unknown'||isAudioFollowup(c.text))){
   const before=this.exportState(),distributed=this.exportPhase2State();
   const user=this.cortex.getLearnedUserIdentity(),brain=this.cortex.getBrainName();
   try{
    const replies=parsed.clauses.map(c=>this.processSingleIncomingMessage(c.text,undefined,source));
    const last=replies[replies.length-1];
    return {...last,userInput:rawText,brainReply:replies.map(r=>r.brainReply).join('\n\n'),
     activatedBrainState:{...last.activatedBrainState,recalledConcept:'conversation:semantic-batch'}};
   }catch(error){this.importState(before);this.importPhase2State(distributed);this.cortex.setUserIdentity(user);this.cortex.setBrainName(brain);throw error;}
  }
  return this.processSingleIncomingMessage(rawText,inquiryId,source,languageAnalysis);
 }
 private processSingleIncomingMessage(rawText:string,inquiryId?:string,source?:LearningSourceIdentity,languageAnalysis?:UtteranceAnalysis):BrainDialogueResponse{
  if(source)source=validateLearningSource(source);
  let frame=this.parser.parse(rawText);let queryText=rawText;
  if(frame.intent==='unknown'&&!frame.cues.length&&!nonAssertedTurn(rawText)){
   const learned=this.resolveLearnedQuery(rawText,source);
   if(learned.blocked)frame={...frame,cues:['ambiguous-learned-word-connection']};
   else if(learned.text){queryText=learned.text;frame={...this.parser.parse(learned.text),rawText,cues:['learned-word-connection']};}
   else if(languageAnalysis?.act==='question'&&languageAnalysis.intent==='self_capabilities'&&splitDiscourseTurn(rawText).clauses.length===1){
    frame={...frame,subject:'self',cues:['self-capabilities-query']};
   }
   else if(!learned.blocked&&splitDiscourseTurn(rawText).clauses.length===1&&languageAnalysis?.act==='question'&&languageAnalysis.intent!=='none'&&languageAnalysis.intent!=='self_capabilities'){
    const canonical={recall_brain_identity:'what is your name',recall_user_identity:'who am i',social:'how are you'}[languageAnalysis.intent];
    frame={...this.parser.parse(canonical),rawText,cues:['local-teacher-readonly-interpretation']};
   }
  }
  this.recentFrames=[...this.recentFrames.slice(-7),frame];
  this.distributedMemory.advance(1);
  const clarification=(reply:string)=>{this.semanticBeliefs.clearDiscourse();const r=this.identityResponse(frame,reply);r.activatedBrainState.recalledConcept='conversation:'+(frame.cues.includes('learned-word-connection')?'learned-language-query':frame.cues.includes('local-teacher-readonly-interpretation')?'assisted-language-query':'conversation-clarification');return r;};
  const decision=confirmationAct(rawText);
  // All unrelated paths, including audio/inquiry early returns, end adjacency.
  if(inquiryId!==undefined||decision===null)delete this.identityDialogue.pending;
  if(frame.cues.includes('ambiguous-learned-word-connection'))return clarification('শব্দের শেখা সম্পর্ক থেকে একটি নিশ্চিত অর্থ বেছে নিতে পারছি না। সম্পর্কগুলো পরস্পরবিরোধী, একাধিক অর্থপূর্ণ বা পরীক্ষার সীমার বাইরে হতে পারে; অনুমান করে উত্তর দিচ্ছি না।');
  if(inquiryId===undefined&&isAudioFollowup(rawText)){
   const recalled=isAudioSpeakerQuestion(rawText)?null:this.audioLanguage.confirmedReadback();
   const response=clarification(recalled?describeConfirmedReadback(recalled.transcript):describeAudioConversation(this.audioConversation));
   response.activatedBrainState.recalledConcept='conversation:audio-observation-not-transcription';return response;
  }
  if(inquiryId!==undefined){
   const answer=this.semanticBeliefs.respond(rawText,inquiryId,source);
   if(!answer)return clarification('উত্তরটি ১২০০ অক্ষরের মধ্যে লিখুন। কোনো উৎস বা পরিচয় বদলাইনি।');
   const r=clarification(answer.reply);r.activatedBrainState.recalledConcept='conversation:'+answer.outcome;return r;
  }
  const pending=this.identityDialogue.pending;
  if(pending&&Date.now()-pending.createdAt>600000)delete this.identityDialogue.pending;
  if(this.identityDialogue.pending&&decision!==null){
   const p=this.identityDialogue.pending;
   if(p.attribution&&(!source||p.attribution.brainId!==source.brainId||p.attribution.speakerId!==source.speakerId))return clarification('এই পরিচয় পরিবর্তনের নিশ্চিতকরণ একই বক্তার কাছ থেকে প্রয়োজন। পরিচয় বদলাইনি।');
   if(decision==='uncertain')return clarification('নিশ্চিত সম্মতি বা বাতিল বুঝতে পারিনি। প্রস্তাবটি এখনো রাখা আছে; পরিবর্তন হয়নি। নিশ্চিত করতে হ্যাঁ/yes, বাতিল করতে না/no বলুন।');
  }
  if(this.identityDialogue.pending&&decision==='accept'){
   const p=this.identityDialogue.pending;const old=this.identityEngrams.get(p.conceptId);
   if(p.attribution&&(!source||p.attribution.brainId!==source.brainId||p.attribution.speakerId!==source.speakerId))return clarification('এই পরিচয় পরিবর্তনের নিশ্চিতকরণ একই বক্তার কাছ থেকে প্রয়োজন। পরিচয় বদলাইনি।');
   if(p.previousValue!==undefined&&p.previousValue!==(old?.value||(p.conceptId==='user_identity'?this.cortex.getLearnedUserIdentity():this.cortex.getBrainName()))){delete this.identityDialogue.pending;return clarification('প্রস্তাবের পরে পরিচয় বদলেছে। পুরোনো প্রস্তাব দিয়ে বর্তমান পরিচয় বদলাইনি; আবার নামটি স্পষ্ট করে বলুন।');}
   if(this.identityDialogue.previous.length>=8)return clarification('পরিচয় সংশোধনের ইতিহাসের সীমা পূর্ণ। পুরোনো তথ্য মুছিনি; পরিবর্তন করিনি।');
   if(old)this.identityDialogue.previous.push(structuredClone(old));
   delete this.identityDialogue.pending;
   this.storeIdentity(p.conceptId,p.value,p.source,p.attribution,source);
   return clarification('আপনার নিশ্চিতকরণ অনুযায়ী নাম “'+p.value+'” রাখা হয়েছে। পুরোনো পরিচয়ের ইতিহাস অক্ষত; এটি ব্যবহারকারীর দেওয়া পরিচয়, স্বাধীনভাবে যাচাইকৃত নয়।');
  }
  if(this.identityDialogue.pending&&decision==='reject'){delete this.identityDialogue.pending;return clarification('পরিচয়ের প্রস্তাবিত পরিবর্তন বাতিল করেছি। আগের স্মৃতি অক্ষত।');}
  // Any unrelated turn ends the confirmation adjacency; a later bare yes cannot change identity.
  if(this.identityDialogue.pending)delete this.identityDialogue.pending;
  if(decision!==null)return clarification('কোনো সক্রিয় পরিবর্তনের প্রস্তাব নেই। এই সম্মতি/অসম্মতি দিয়ে কোনো নাম বা স্মৃতি বদলাইনি। কী করতে চান বলবেন?');
  if(frame.cues.includes('self-capabilities-query')){
   const response=clarification(describeDialogueCapabilities());response.activatedBrainState.recalledConcept='conversation:self-capabilities';return response;
  }
  if(frame.cues.includes('ambiguous-identity-assignment'))return clarification('বাক্যটিতে নামের সঙ্গে প্রশ্ন বা বাড়তি কথা আছে। পরিচয় বদলাইনি। শুধু নামটি লিখুন: আমার নাম [নাম]।');
  if(frame.cues.includes('non-asserted-input'))return clarification('উদ্ধৃত কথাকে সরাসরি আপনার পরিচয় বা নিজের সত্য তথ্য হিসেবে শেখাইনি। উদ্ধৃতির বাইরে আপনি কী জানাতে চান বলবেন?');
  if((frame.intent==='teach_user_identity'||frame.intent==='assign_brain_identity')&&frame.entity){
   const conceptId=frame.intent==='teach_user_identity'?'user_identity':'brain_identity';
   const old=this.identityEngrams.get(conceptId)?.value||(conceptId==='user_identity'?this.cortex.getLearnedUserIdentity():this.cortex.getBrainName());
   if(old&&old!==frame.entity){
    if(!this.identityEngrams.has(conceptId))this.identityEngrams.set(conceptId,{value:old,conceptId,encodingCount:1,firstSeenMs:Date.now(),lastRecalledMs:Date.now(),context:[],confidence:0});
    this.identityDialogue.pending={value:frame.entity,conceptId,source:rawText,createdAt:Date.now(),previousValue:old,...(source?{attribution:{...source}}:{})};
    return clarification('আগের পরিচয় না মুছে নতুন নাম “'+frame.entity+'” করার প্রস্তাব পেয়েছি। পরিবর্তন নিশ্চিত করতে “হ্যাঁ”, বাতিল করতে “না” লিখুন।');
   }
   this.storeIdentity(conceptId,frame.entity,rawText,source);
   return clarification('নাম “'+frame.entity+'” আপনার দেওয়া পরিচয় হিসেবে রাখা হয়েছে; স্বাধীনভাবে যাচাই করিনি।');
  }
  if(frame.intent==='recall_user_identity'||frame.intent==='recall_recent_identity'){
   const known=this.identityEngrams.get('user_identity')?.value||this.cortex.getLearnedUserIdentity();
   if(known&&!safeIdentityValue(known))return clarification('আগের নামের রেকর্ডে বাড়তি বা দ্ব্যর্থক বাক্য আছে; সেটিকে নিশ্চিত নাম হিসেবে বলছি না। মূল রেকর্ড মুছিনি। সঠিক নামটি আলাদা করে বলবেন?');
   return clarification(known?'আপনার দেওয়া পরিচয় অনুযায়ী নাম “'+known+'”। এটি স্বাধীনভাবে যাচাইকৃত পরিচয় নয়।':'আপনার নাম আমার পরিচয়-স্মৃতিতে নেই। শুধু নামটি জানাবেন?');
  }
  if(frame.intent==='recall_brain_identity'){
   const known=this.identityEngrams.get('brain_identity')?.value||this.cortex.getBrainName();
   return clarification(known&&safeIdentityValue(known)?'আমার জন্য সংরক্ষিত নাম “'+known+'”। এটি আপনার দেওয়া পরিচয়।':'আমার জন্য নির্ভরযোগ্য নাম নির্ধারিত নেই। চাইলে “তোমার নাম [নাম]” বলে নাম দিতে পারেন।');
  }
  if(/^(?:(?:apnar|tumar|আপনার|তোমার) (?:brain|ব্রেন|মস্তিষ্ক) (?:kivabe kaj kore|কীভাবে কাজ করে)|how does your brain work)[?।\s]*$/iu.test(rawText.trim()))return clarification('আমার সফটওয়্যারে সীমিত ভাষা শনাক্তকরণ, উৎসসহ ব্যক্তিগত স্মৃতি, নির্দিষ্ট ব্যাকরণে নতুন সম্পর্ক ধারণের locally trained model এবং আলাদা কোষ/শক্তির simulation আছে। এগুলো পূর্ণ মানব মস্তিষ্ক বা সব কথা বোঝার ক্ষমতা নয়।');
  const conversation = this.conversationRules.respond(rawText,source);
  if(conversation) {
   this.semanticBeliefs.clearDiscourse();
   const response = this.identityResponse(frame, conversation.reply);
   response.activatedBrainState.recalledConcept = 'conversation:' + conversation.path;
   return response;
  }
  const semantic = this.semanticBeliefs.respond(queryText,undefined,source);
  if(semantic){
   const response=this.identityResponse(frame,semantic.reply);
   if(semantic.reasoning)response.reasoning=semantic.reasoning;
   response.activatedBrainState.recalledConcept='conversation:'+(queryText!==rawText?'learned-language-query':semantic.outcome);
   return response;
  }
  if(frame.intent==='social') {
   const response=this.identityResponse(frame,'আমি একটি পরীক্ষামূলক সফটওয়্যার মডেল, মানুষের মতো অনুভূতি আছে বলে দাবি করি না। আপনি কেমন আছেন?');
   response.activatedBrainState.recalledConcept='conversation:conversation-clarification';
   return response;
  }
  return this.legacyProcess(rawText);
 }
 public exportState():Phase1MemoryState{const language=this.audioLanguage.exportState(),lexicon=this.lexicon.exportState();return structuredClone({identityEngrams:[...this.identityEngrams.values()],recentFrames:[...this.recentFrames],conversationRules:this.conversationRules.exportState(),semanticBeliefs:this.semanticBeliefs.exportState(),identityDialogue:this.identityDialogue,...(this.audioPerception.exportState()?{audioPerception:this.audioPerception.exportState()}:{}),...(this.organicEar.exportState()?{organicEar:this.organicEar.exportState()}:{}),...(this.audioConversation?{audioConversation:this.audioConversation}:{}),...(language.pending||language.examples.length?{audioLanguage:language}:{}),...(lexicon.claims.length?{lexicon}:{})});}
 public processAudio(samples:Float32Array,pcmSha256:string,label?:AudioLabel){
  const before=this.exportState();
  const circuit=this.cortex.getBrain().getNeocortex(),membranes=circuit.exportMembraneCheckpoint();
  try{
   const earBrainConnection=this.organicEar.process(samples,this.cortex.getBrain(),{captureSemanticFrames:true});
   return this.finishAudio(samples,pcmSha256,earBrainConnection,label);
  }catch(error){
   this.importState(before);circuit.importMembraneCheckpoint(membranes);throw error;
  }
 }
 private finishAudio(samples:Float32Array,pcmSha256:string,privateEar:ReturnType<OrganicEar['process']>,label?:AudioLabel){
   const report=this.audioPerception.process(samples,pcmSha256,label);
   const {semanticFrames,trainingFrames,...earBrainConnection}=privateEar;
   if(semanticFrames)this.audioLanguage.observe(semanticFrames,pcmSha256,report.features.seconds,earBrainConnection.routing.stages[3].events>0);
   const conversation=validateAudioConversation({version:1,count:(this.audioConversation?.count??0)+1,latest:{seconds:report.features.seconds,hasSignal:!report.features.silence,
    label:report.comparison.status==='reference-similarity'?report.comparison.label:null,connected:earBrainConnection.connected}})!;
   const recalled=this.audioLanguage.confirmedReadback();
   const dialogue={schema:'oi.audio-dialogue.v1',textReply:recalled?describeConfirmedReadback(recalled.transcript):describeAudioConversation(conversation),observation:conversation,
    generation:recalled?'user-confirmed-exact-source-recall':'bounded-acoustic-observation-summary-not-transcription',speakerCategoryInferred:false,transcriptionPerformed:false,meaningUnderstood:false,
    ...(semanticFrames?{teachingObservationId:this.audioLanguage.review().observationId}:{})};
   this.audioConversation=conversation;
   return {...report,auditory:this.organicEar.exportState()!.relay,auditorySource:'organic-ear-owned-relay',earBrainConnection,dialogue};
 }
 public async processAudioAligned(samples:Float32Array,pcmSha256:string,label:AudioLabel|undefined,processor:(input:AlignedEarInput)=>Promise<AlignedEarOutput>){
  const before=this.exportState(),circuit=this.cortex.getBrain().getNeocortex(),membranes=circuit.exportMembraneCheckpoint();
  // Keep feature extraction and worker integration bound to the same bytes while awaiting.
  const ownedSamples=samples.slice();
  // Validate ordinary input/label/capacity before expensive integration, without enrolling.
  const stagedAudio=new LocalAudioPerception();stagedAudio.importState(this.audioPerception.exportState());stagedAudio.process(ownedSamples,pcmSha256,label);
  try{
   const anchor={samples:ownedSamples,ear:this.organicEar.exportState(),membranes};
   const result=await processor(structuredClone(anchor));
   validateAlignedEarOutput(anchor,result);
   const ear=new OrganicEar();ear.importState(result.ear);
   if(result.ear.sampleCount!==(before.organicEar?.sampleCount??0)+samples.length||!result.report.selectedClockAligned||
    result.report.cellSimulationMs!==samples.length/16||!result.report.semanticFrames)throw new Error('Invalid aligned worker result');
   for(const id of ['Sensory_A1','Sensory_A2']){
    const a=membranes.neurons.find(n=>n.id===id),b=result.membranes.neurons.find(n=>n.id===id);
    if(!a||!b||Math.abs((b.checkpoint.runtime.timeMs-a.checkpoint.runtime.timeMs)-samples.length/16)>1e-5)throw new Error('Cortical clock did not advance with audio');
   }
   circuit.importMembraneCheckpoint(result.membranes);this.organicEar.importState(result.ear);
   return this.finishAudio(ownedSamples,pcmSha256,result.report,label);
  }catch(error){this.importState(before);circuit.importMembraneCheckpoint(membranes);throw error;}
 }
 public getAudioLanguageReview(){return this.audioLanguage.review();}
 public confirmAudioTranscript(input:unknown,source?:LearningSourceIdentity){
  if(source){source=validateLearningSource(source);if(source.channel!=='confirmed-audio-transcript')throw new Error('Wrong audio supervision source channel');}
  const before=this.exportState();
  try{
   const {transcript,...learning}=this.audioLanguage.confirm(input,source);
   const semantic=learning.accepted?this.semanticBeliefs.respond(transcript,undefined,source):null;
   return {learning:{...learning,semanticApplied:!!semantic&&semantic.outcome!=='semantic-unknown',sourceAuthority:'user-confirmed-transcript-not-independent-hearing',generalUnderstandingValidated:false},
    reply:semantic?'আপনার নিশ্চিত করা পাঠের ভিত্তিতে:\n'+semantic.reply:'পাঠের জোড়াটি রাখা/পরীক্ষা হয়েছে; এই বাক্যের অর্থ নিশ্চিতভাবে উদ্ধার হয়েছে বলছি না।',
    transcriptionPerformed:false,meaningSource:'user-confirmed-transcript'};
  }catch(error){this.importState(before);throw error;}
 }
 public advanceSemanticInquiry():boolean{return this.semanticBeliefs.advanceInquiry();}
 public getSemanticInquiries(){return this.semanticBeliefs.getInquiries();}
 public learnConfirmedLanguageRoles(input:unknown){return this.semanticBeliefs.learnConfirmedRoles(input);}
 public getLanguageLearningSummary(){return this.semanticBeliefs.roleLearningSummary();}
 public getLanguageRoleFeedbackProposals(speakerId?:string){return this.semanticBeliefs.roleFeedbackProposals(speakerId);}
 public exportPhase2State():Phase2MemoryState{return {distributed:this.distributedMemory.exportState()};}
 public importPhase2State(state?:Phase2MemoryState):void{if(state?.distributed)this.distributedMemory.importState(state.distributed);}
 public retrieveDistributedMemory(query:string,context:string[]=[]):DistributedMemoryMatch[]{return this.distributedMemory.retrieve(query,context);}
 public replayDistributedMemory(limit=16):number{return this.distributedMemory.replay(limit);}
 public consolidateDistributedMemory():number{return this.distributedMemory.consolidate();}
 public importState(state?:Phase1MemoryState):void{
  if(!state)return;
  const lexicon=new LearnedLexicon();lexicon.importState(state.lexicon);
  const dialogue=state.identityDialogue??{previous:[]};
  const p=dialogue.pending;
  if(p?.attribution)validateLearningSource(p.attribution);
  if(p?.previousValue!==undefined&&(typeof p.previousValue!=='string'||p.previousValue.length>1000))throw new Error('Invalid pending identity base value');
  for(const old of dialogue.previous??[])validateLearningSources(old.sources);
  if(!Array.isArray(dialogue.previous)||dialogue.previous.length>8||dialogue.previous.some(e=>!e||typeof e.value!=='string'||e.value.length>1000||!['user_identity','brain_identity'].includes(e.conceptId))||
    (p&&(!safeIdentityValue(p.value)||!['user_identity','brain_identity'].includes(p.conceptId)||typeof p.source!=='string'||p.source.length>1200||!Number.isFinite(p.createdAt)||p.createdAt<0)))throw new Error('Invalid identity dialogue');
  // Validate newly added state owners before replacing any live owner.
  const rules=new ConversationRules(),beliefs=new SemanticBeliefEngine(),audio=new LocalAudioPerception(),ear=new OrganicEar();
  const audioConversation=validateAudioConversation(state.audioConversation);
  ear.importState(state.organicEar);
  const audioLanguage=new AudioLanguageBridge();audioLanguage.importState(state.audioLanguage);
  audio.importState(state.audioPerception);
  rules.importState(state.conversationRules === undefined ? { version:1,nextId:1,rules:[] } : state.conversationRules);
  beliefs.importState(state.semanticBeliefs === undefined ? {version:1,modelRevision:'local-role-sgd-v1',nextId:1,beliefs:[],inquiries:[]} : state.semanticBeliefs);
  const engrams=structuredClone(state.identityEngrams||[]),frames=structuredClone(Array.isArray(state.recentFrames)?state.recentFrames.slice(-8):[]);
  if(!Array.isArray(engrams)||engrams.length>2||new Set(engrams.map(e=>e.conceptId)).size!==engrams.length||engrams.some(e=>!e||typeof e.value!=='string'||!['user_identity','brain_identity'].includes(e.conceptId)))throw new Error('Invalid identity engrams');
  for(const e of engrams)validateLearningSources(e.sources);
  this.conversationRules.importState(rules.exportState());this.semanticBeliefs.importState(beliefs.exportState());this.lexicon.importState(lexicon.exportState());
  this.audioPerception.importState(audio.exportState());
  this.organicEar.importState(ear.exportState());
  this.audioLanguage.importState(audioLanguage.exportState());
  this.audioConversation=audioConversation;
  this.identityEngrams.clear();
  for(const e of engrams)this.identityEngrams.set(e.conceptId,e);
  this.recentFrames=frames;
  this.identityDialogue=structuredClone(dialogue);
  const user=this.identityEngrams.get('user_identity'),brain=this.identityEngrams.get('brain_identity');
  if(user)this.cortex.setUserIdentity(user.value);if(brain)this.cortex.setBrainName(brain.value);
 }
 private storeIdentity(conceptId:'user_identity'|'brain_identity',value:string,source:string,attribution?:LearningSourceIdentity,confirmation?:LearningSourceIdentity):void{
  const old=this.identityEngrams.get(conceptId),now=Date.now();
  const sources=withLearningSource(withLearningSource(old?.value===value?old.sources:undefined,attribution),confirmation);
  this.identityEngrams.set(conceptId,{value,conceptId,encodingCount:(old?.encodingCount??0)+1,firstSeenMs:old?.firstSeenMs??now,lastRecalledMs:now,context:[...(old?.context??[]),source].slice(-8),confidence:0,...(sources?{sources}:{})});
  if(conceptId==='user_identity')this.cortex.setUserIdentity(value);else this.cortex.setBrainName(value);
  this.distributedMemory.encode({concept:value,context:[source,conceptId],associations:[conceptId],salience:.95});
 }
 private identityResponse(frame:SemanticFrame,reply:string):BrainDialogueResponse{return {userInput:frame.rawText,brainReply:reply,emotionalTone:'শান্ত ও অনুসন্ধিৎসু',activatedBrainState:{...this.cortex.getBrain().getCurrentDialogueState(),recalledConcept:'phase1:'+frame.intent+':'+(frame.referent||frame.subject)}};}
}
