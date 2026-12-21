import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {OrganicBrain} from '../OrganicBrain';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {AudioLanguageBridge} from '../AudioLanguageBridge';
import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';

const make=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
const frames=()=>Array.from({length:32},(_,t)=>Array.from({length:18},(_,k)=>.1+.03*Math.sin(t+k)));
const hash='a'.repeat(64),otherHash='b'.repeat(64);
const tone=Float32Array.from({length:16000},(_,i)=>.3*Math.sin(2*Math.PI*400*i/16000));
const digest=createHash('sha256').update(new Uint8Array(tone.buffer)).digest('hex');
function teach(b:AudioLanguageBridge,transcript='কি1১'){
 b.observe(frames(),hash,1,true);
 return b.confirm({observationId:b.review().observationId,transcript,confirmed:true});
}

test('mixed identity and question turns are handled in order without a substring social reply swallowing the rest',()=>{
 const e=make();
 const reply=e.processIncomingMessage('কেমন আছো তুমি? আমার নাম আকাশ। আমার নাম কী বলো তো?');
 assert.match(reply.brainReply,/আকাশ/);
 assert.equal(e.exportState().identityEngrams[0].value,'আকাশ');
 assert.equal(e.exportState().recentFrames.length,3);
 assert.equal(reply.userInput,'কেমন আছো তুমি? আমার নাম আকাশ। আমার নাম কী বলো তো?');
 assert.equal(reply.activatedBrainState.recalledConcept,'conversation:semantic-batch');
 assert.match(e.processIncomingMessage('আমার নাম কী?').brainReply,/আকাশ/);
});

test('mixed batches keep identity corrections as proposals and do not execute reports, quotes or hypothetical commands',()=>{
 const e=make();e.processIncomingMessage('my name is alice');
 e.processIncomingMessage('my name is bob. what is your name?');
 e.processIncomingMessage('yes');assert.equal(e.exportState().identityEngrams[0].value,'alice');
 for(const text of ['"my name is bob. how are you?"','if my name is bob. what is your name?',
  'my friend said: my name is bob. how are you?']){
  const n=make();n.processIncomingMessage(text);assert.equal(n.exportState().identityEngrams.length,0,text);
 }
});

test('late mixed-batch source failure rolls back language and distributed memory, not an invented body checkpoint',()=>{
 const e=make();e.processIncomingMessage('my name is alice');const before=e.exportState(),distributed=e.exportPhase2State();
 assert.throws(()=>e.processIncomingMessage('how are you? my name is bob',undefined,{} as any));
 assert.deepEqual(e.exportState(),before);assert.deepEqual(e.exportPhase2State(),distributed);
 const single=(e as any).processSingleIncomingMessage.bind(e);let calls=0;
 (e as any).processSingleIncomingMessage=(...args:any[])=>{if(++calls===2)throw new Error('late injected failure');return single(...args);};
 assert.throws(()=>e.processIncomingMessage('my name is bob. how are you?'),/late injected/);
 assert.deepEqual(e.exportState(),before);assert.deepEqual(e.exportPhase2State(),distributed);
});

test('confirmed source readback is read-only, Unicode-exact, recoverable and never a CTC transcription claim',()=>{
 const b=new AudioLanguageBridge();assert.equal(b.confirmedReadback(),null);teach(b);
 const before=b.exportState();
 assert.deepEqual(b.confirmedReadback(),{transcript:'কি1১',authority:'user-confirmed-exact-source-recall',independentlyTranscribed:false});
 assert.deepEqual(b.exportState(),before);
 const restored=new AudioLanguageBridge();restored.importState(JSON.parse(JSON.stringify(before)));
 assert.deepEqual(restored.confirmedReadback(),b.confirmedReadback());
 const legacy=structuredClone(before);delete legacy.latestSourceHash;restored.importState(legacy);
 assert.equal(restored.confirmedReadback(),null); // no guess about which old example was latest
 b.observe(frames(),otherHash,1,true);assert.equal(b.confirmedReadback(),null);
 b.observe(frames(),hash,1,true);assert.equal(b.confirmedReadback()?.transcript,'কি1১');
 b.observe(frames(),hash,1,false);assert.equal(b.confirmedReadback(),null);
});

test('sparse/non-number auditory vectors and unbound readback references reject atomically',()=>{
 const b=new AudioLanguageBridge();teach(b);const before=b.exportState();
 for(const mutate of [(x:number[][])=>{delete x[0];},(x:number[][])=>{delete x[0][0];},
  (x:number[][])=>{x[0][0]=null as any;}]){
  const f=frames();mutate(f);assert.throws(()=>b.observe(f,otherHash,1,true));assert.deepEqual(b.exportState(),before);
 }
 for(const mutate of [(s:ReturnType<typeof b.exportState>)=>{s.latestSourceHash=otherHash;},
  (s:ReturnType<typeof b.exportState>)=>{delete s.examples[0].frames[0][0];}]){
  const bad=structuredClone(before);mutate(bad);assert.throws(()=>b.importState(bad));assert.deepEqual(b.exportState(),before);
 }
 assert.throws(()=>b.observe(frames(),hash,1.01,true));assert.deepEqual(b.exportState(),before);
});

test('confirmed audio readback reaches chat, never runs a stored command, never labels a speaker, and does not retrain on replay',()=>{
 const e=make();e.processAudio(tone,digest);
 e.confirmAudioTranscript({observationId:e.getAudioLanguageReview().observationId,transcript:'sleep',confirmed:true});
 const learned=e.exportState().audioLanguage!;
 assert.match(e.processIncomingMessage('কি শুনলে?').brainReply,/sleep/);
 assert.match(e.processIncomingMessage('কি শুনলে?').brainReply,/স্বাধীনভাবে শুনে লেখা নয়/);
 assert.equal(e.exportState().identityEngrams.length,0);
 const replay=e.processAudio(tone,digest);
 assert.match(replay.dialogue.textReply,/sleep/);assert.equal(replay.dialogue.transcriptionPerformed,false);
 assert.equal(replay.dialogue.meaningUnderstood,false);
 assert.deepEqual(e.exportState().audioLanguage!.model,learned.model);
 assert.equal(e.exportState().audioLanguage!.updates,learned.updates);
 assert.doesNotMatch(e.processIncomingMessage('is this a female voice?').brainReply,/sleep/);
 const restored=make();restored.importState(JSON.parse(JSON.stringify(e.exportState())));
 assert.match(restored.processIncomingMessage('what did you hear?').brainReply,/sleep/);
 assert.doesNotMatch(make().processIncomingMessage('what did you hear?').brainReply,/sleep/);
});

test('audio completion failure restores pending/readback as well as ear and membrane state',()=>{
 const e=make();e.processAudio(tone,digest);const state=e.exportState();
 state.audioConversation!.count=Number.MAX_SAFE_INTEGER;e.importState(state);
 const before=e.exportState();assert.throws(()=>e.processAudio(tone,digest));assert.deepEqual(e.exportState(),before);
});

test('rejected quoted transcript is stored as a teaching pair but not reported as semantic learning',()=>{
 const e=make();e.processAudio(tone,digest);
 const result=e.confirmAudioTranscript({observationId:e.getAudioLanguageReview().observationId,
  transcript:'"the capital of z is q"',confirmed:true});
 assert.equal(result.learning.accepted,true);assert.equal(result.learning.semanticApplied,false);
 assert.equal(e.exportState().semanticBeliefs!.beliefs.length,0);
});

test('confirmed source readback stays speaker-local in the shared brain before and after restore',async()=>{
 const primary=make(),bridge=new AudioLanguageBridge();teach(bridge,'private audio text');
 const phase1=primary.exportState();phase1.audioLanguage=bridge.exportState();
 phase1.audioConversation={version:1,count:1,latest:{seconds:1,hasSignal:true,label:'voice',connected:true}};
 const shared=await SharedBrainConversationEngine.fromPrimary({brainId:'readback-test',primaryAccountId:'alice',
  allowedAccounts:['alice','bob'],brain:new OrganicBrain(),phase1,phase2:primary.exportPhase2State()});
 assert.match((await shared.chat('alice','what did you hear?')).brainReply,/private audio text/);
 assert.doesNotMatch((await shared.chat('bob','what did you hear?')).brainReply,/private audio text/);
 const saved=await shared.checkpoint(),restored=new SharedBrainConversationEngine('readback-test',['alice','bob'],new OrganicBrain());
 await restored.restore(JSON.parse(JSON.stringify(saved)));
 assert.doesNotMatch((await restored.chat('bob','কি শুনলে?')).brainReply,/private audio text/);
 assert.match((await restored.chat('alice','কি শুনলে?')).brainReply,/private audio text/);
});

test('a future audio observation cannot be confirmed after a wall-clock rewind',()=>{
 const b=new AudioLanguageBridge();b.observe(frames(),hash,1,true);const future=b.exportState();
 future.pending!.createdAt=Date.now()+60000;b.importState(future);const before=b.exportState();
 assert.throws(()=>b.confirm({observationId:b.review().observationId,transcript:'text',confirmed:true}));
 assert.deepEqual(b.exportState(),before);
});
