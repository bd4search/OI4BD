import {test} from 'node:test';import assert from 'node:assert/strict';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';import {OrganicBrain} from '../OrganicBrain';
import {accountLearningSource} from '../LearningSourceIdentity';import {confirmationAct,describeDialogueCapabilities} from '../ConversationActs';
const engine=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
const source=(speaker='alice',observation='turn')=>accountLearningSource('fixture',speaker,observation,'chat-text');
const pending=()=>{const e=engine();e.processIncomingMessage('amar nam old',undefined,source('alice','old'));e.processIncomingMessage('amar nam newer',undefined,source('alice','proposed'));return e;};
test('confirmation is a contextual act across scripts, spelling and punctuation, with original source history',()=>{
 for(const text of ['ha','HA!','haa','hya','ji','হ্যাঁ','জি','yes please','ঠিক আছে','go ahead']){
  const e=pending();assert.equal(e.needsLanguageAnalysis(text),false);e.processIncomingMessage(text,undefined,source('alice','confirmed'));
  const s=e.exportState();assert.equal(s.identityEngrams[0].value,'newer',text);assert.equal(s.identityDialogue?.previous[0].value,'old');
  assert.deepEqual(s.identityEngrams[0].sources?.map(x=>x.observationId),['proposed','confirmed']);
 }
 for(const text of ['na','NO!','nope','না','cancel it']){const e=pending();e.processIncomingMessage(text,undefined,source());assert.equal(e.exportState().identityEngrams[0].value,'old');assert.equal(e.exportState().identityDialogue?.pending,undefined);}
});
test('uncertain assent preserves a proposal, quoted/questioned assent never authorizes it, unrelated turns end adjacency',()=>{
 for(const text of ['maybe','hmm','yes but not now','ha na']){const e=pending();e.processIncomingMessage(text,undefined,source());assert.ok(e.exportState().identityDialogue?.pending);assert.equal(e.exportState().identityEngrams[0].value,'old');}
 for(const text of ['"ha"','ha?','someone said yes']){const e=pending();e.processIncomingMessage(text,undefined,source());assert.equal(e.exportState().identityEngrams[0].value,'old');}
 const e=pending();e.processIncomingMessage('kemon acho',undefined,source());e.processIncomingMessage('ha',undefined,source());assert.equal(e.exportState().identityEngrams[0].value,'old');
});
test('both cancellation and confirmation require the original speaker; pending state survives restart and expires',()=>{
 for(const text of ['ha','na']){const e=pending();const before=e.exportState().identityDialogue;e.processIncomingMessage(text,undefined,source('bob'));assert.deepEqual(e.exportState().identityDialogue,before);}
 const e=pending(),reopened=engine();reopened.importState(e.exportState());reopened.processIncomingMessage('ha',undefined,source());assert.equal(reopened.exportState().identityEngrams[0].value,'newer');
 const expired=pending(),state=expired.exportState();state.identityDialogue!.pending!.createdAt=Date.now()-600001;expired.importState(state);expired.processIncomingMessage('ha',undefined,source());assert.equal(expired.exportState().identityEngrams[0].value,'old');
});
test('bare assent without a proposal is not fabricated learning or a global yes trigger',()=>{
 const e=engine();assert.match(e.processIncomingMessage('ha',undefined,source()).brainReply,/সক্রিয় পরিবর্তনের প্রস্তাব নেই/);assert.equal(e.exportState().identityEngrams.length,0);
 assert.equal(confirmationAct('the teacher said yes to a question'),null);
});
test('audio and lexical early-return paths cannot leave a stale identity confirmation or self topic',()=>{
 const audio=pending();audio.processIncomingMessage('কি শুনলে?',undefined,source());audio.processIncomingMessage('ha',undefined,source());assert.equal(audio.exportState().identityEngrams[0].value,'old');
 const words=pending();words.processIncomingMessage('foo and bar mean the same',undefined,source(),{act:'equivalence',intent:'none',pairs:[{left:'foo',right:'bar',equivalent:true}]});
 words.processIncomingMessage('ha',undefined,source());assert.equal(words.exportState().identityEngrams[0].value,'old');
 const topic=engine();topic.processIncomingMessage('what can you do?',undefined,source(),{act:'question',intent:'self_capabilities',pairs:[]});
 topic.processIncomingMessage('foo and bar mean the same',undefined,source(),{act:'equivalence',intent:'none',pairs:[{left:'foo',right:'bar',equivalent:true}]});assert.equal(topic.languageContext().selfCapabilitiesFollowup,false);
});
test('normalizing a question never lowercases the identity value or destroys its original spelling',()=>{
 const e=engine();e.processIncomingMessage('amar nam DevObaydulbc',undefined,source());
 assert.match(e.processIncomingMessage('amar nam ki?').brainReply,/DevObaydulbc/);
 e.processIncomingMessage("my name is O'Neil",undefined,source());e.processIncomingMessage('ha',undefined,source());
 assert.match(e.processIncomingMessage('my name what?').brainReply,/O'Neil/);
 assert.equal(e.exportState().identityDialogue?.previous[0].value,'DevObaydulbc');
 const brain=engine();brain.processIncomingMessage("tumar nam hochse 'Abu Hurayra'");assert.match(brain.processIncomingMessage('apnar nam ki?').brainReply,/Abu Hurayra/);
});
test('a capability act renders one code-backed report across paraphrases and restores a minimal topic, without changing identity',()=>{
 const e=pending(),before=e.exportState().identityEngrams;
 for(const raw of ['apnar kaj ki?','mane akhane apni ki ki koren?','What are your limitations?']){
  const r=e.processIncomingMessage(raw,undefined,source(),{act:'question',intent:'self_capabilities',pairs:[]});
  assert.equal(r.brainReply,describeDialogueCapabilities());assert.equal(r.activatedBrainState.recalledConcept,'conversation:self-capabilities');
  assert.deepEqual(e.exportState().identityEngrams,before);assert.equal(e.languageContext().selfCapabilitiesFollowup,true);
 }
 const reopened=engine();reopened.importState(e.exportState());assert.equal(reopened.languageContext().selfCapabilitiesFollowup,true);
 reopened.processIncomingMessage('kemon acho');assert.equal(reopened.languageContext().selfCapabilitiesFollowup,false);
 const quoted=engine();assert.notEqual(quoted.processIncomingMessage('"What can you do?"',undefined,source(),{act:'question',intent:'self_capabilities',pairs:[]}).brainReply,describeDialogueCapabilities());
});
