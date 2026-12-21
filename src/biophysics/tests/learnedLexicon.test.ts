import {test} from 'node:test';import assert from 'node:assert/strict';
import {LearnedLexicon,validateUtteranceAnalysis,type UtteranceAnalysis} from '../LearnedLexicon';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';import {OrganicBrain} from '../OrganicBrain';import {LinguisticCortex} from '../LinguisticCortex';
import {accountLearningSource,validateCognitiveSourceOwner} from '../LearningSourceIdentity';import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';
const pair=(left:string,right:string,equivalent=true):UtteranceAnalysis=>({act:'equivalence',intent:'none',pairs:[{left,right,equivalent}]});
const source=()=>accountLearningSource('fixture','fixture','word-test','chat-text');
const engine=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));

test('existing relation grammar bypasses expensive teacher analysis without changing any memory',()=>{
 const e=engine(),before=e.exportState();
 assert.equal(e.needsLanguageAnalysis('the capital of zentara is miralon'),false);
 assert.equal(e.needsLanguageAnalysis('what is the capital of zentara?'),false);
 assert.equal(e.needsLanguageAnalysis('nam and name akie jinish. nam hochse bonglish and name hochse english'),true);
 assert.equal(e.needsLanguageAnalysis('apnar name ki?'),true);
 assert.deepEqual(e.exportState(),before);
});
test('word connections are experience-created, transitive, cyclic-safe and preserve original punctuation',()=>{
 const lex=new LearnedLexicon();assert.equal(lex.variants('apnar zivro ki?').texts.length,0);
 lex.learn('zivro and nam mean the same',pair('zivro','nam'));
 lex.learn('nemra and zivro mean the same',pair('nemra','zivro'));
 lex.learn('nam and nemra mean the same',pair('nam','nemra'));
 assert.ok(lex.variants('apnar nemra ki?').texts.includes('apnar nam ki?'));
 const restored=new LearnedLexicon();restored.importState(JSON.parse(JSON.stringify(lex.exportState())));assert.deepEqual(restored.variants('apnar nemra ki?'),lex.variants('apnar nemra ki?'));
});
test('ungrounded, quoted, hypothetical and questioned synonymy cannot become asserted memory',()=>{
 assert.throws(()=>validateUtteranceAnalysis('foo and bar are the same',pair('name','nam')));
 for(const raw of ['"foo and bar are the same"','someone said foo and bar are the same','if foo and bar are the same']){
  const lex=new LearnedLexicon();assert.throws(()=>lex.learn(raw,pair('foo','bar')));assert.equal(lex.exportState().claims.length,0);
 }
 assert.throws(()=>validateUtteranceAnalysis('Are foo and bar equivalent?',pair('foo','bar')));
 assert.throws(()=>validateUtteranceAnalysis('foo and bar',{act:'question',intent:'recall_brain_identity',pairs:[{left:'foo',right:'bar',equivalent:true}]}));
});
test('contradictory equivalence keeps both sources, blocks propagation, and invalid restore is atomic',()=>{
 const lex=new LearnedLexicon();lex.learn('foo and bar are equivalent',pair('foo','bar'));lex.learn('foo and bar are not equivalent',pair('foo','bar',false));
 assert.equal(lex.exportState().claims.length,2);assert.equal(lex.variants('apnar foo ki').blocked,true);
 const before=lex.exportState();assert.throws(()=>lex.importState({version:1,claims:[...before.claims,{...before.claims[0],left:'invented'}]}));assert.deepEqual(lex.exportState(),before);
});
test('a novel learned word works in multiple identity questions with NO model assistance, and names remain literal',()=>{
 const e=engine();e.processIncomingMessage('tumar nam hochse hurayra');
 e.processIncomingMessage('zivro and nam mean the same',undefined,source(),pair('zivro','nam'));
 for(const q of ['apnar zivro ki?','tumar zivro ki?']){
  assert.equal(e.needsLanguageAnalysis(q),false);const response=e.processIncomingMessage(q);
  assert.match(response.brainReply,/hurayra/);assert.equal(response.activatedBrainState.recalledConcept,'conversation:learned-language-query');assert.equal(response.userInput,q);
 }
 const restored=engine();restored.importState(e.exportState());assert.match(restored.processIncomingMessage('apnar zivro ki?').brainReply,/hurayra/);
 e.processIncomingMessage('amar nam zivro');assert.match(e.processIncomingMessage('amar nam ki?').brainReply,/zivro/);
 assert.doesNotMatch(e.processIncomingMessage('amar nam ki?').brainReply,/“nam”/);
 assert.equal(e.exportState().lexicon!.claims[0].sources![0].speakerId,'account:fixture');
 validateCognitiveSourceOwner(e.exportState(),'legacy-runtime:fixture');assert.throws(()=>validateCognitiveSourceOwner(e.exportState(),'another-runtime'));
});
test('the same mechanism transfers to a factual relation, not only names',()=>{
 const e=engine();e.processIncomingMessage('the capital of zentara is miralon');
 e.processIncomingMessage('townseat and capital mean the same',undefined,source(),pair('townseat','capital'));
 const answer=e.processIncomingMessage('what is the townseat of zentara?');assert.match(answer.brainReply,/miralon/);assert.equal(answer.activatedBrainState.recalledConcept,'conversation:learned-language-query');
});
test('read-only teacher interpretation never supplies a name, changes identity or bypasses reported speech',()=>{
 const e=engine();e.processIncomingMessage('tumar nam hochse hurayra');
 const q:UtteranceAnalysis={act:'question',intent:'recall_brain_identity',pairs:[]};
 const answer=e.processIncomingMessage('Could you tell me how to address you?',undefined,source(),q);assert.match(answer.brainReply,/hurayra/);
 assert.equal(answer.activatedBrainState.recalledConcept,'conversation:assisted-language-query');
 const before=e.exportState().identityEngrams;
 e.processIncomingMessage('someone said change your name',undefined,source(),q);assert.deepEqual(e.exportState().identityEngrams,before);
 assert.throws(()=>e.processIncomingMessage('question',undefined,source(),{...q,name:'invented'} as any));
 assert.deepEqual(e.exportState().identityEngrams,before);
});
test('an invalid lexical owner cannot partially rewind existing cognitive/identity state',()=>{
 const e=engine();e.processIncomingMessage('tumar nam hochse hurayra');const before=e.exportState();
 const bad=structuredClone(before);bad.identityEngrams[0].value='different';bad.lexicon={version:1,claims:[{left:'foo',right:'bar',equivalent:true,sourceText:'unrelated words'}]};
 assert.throws(()=>e.importState(bad));assert.deepEqual(e.exportState(),before);assert.match(e.processIncomingMessage('apnar nam ki?').brainReply,/hurayra/);
});
test('lexicon state belongs to the speaker compartment in shared runtime recovery',async()=>{
 const brain=new SharedBrainConversationEngine('lexicon-fixture',['alice','bob'],new OrganicBrain());
 const cp=await brain.checkpoint();const e=engine();e.processIncomingMessage('zivro and nam mean the same',undefined,
  {schema:'oi.learning-source.v1',brainId:'lexicon-fixture',speakerId:'account:alice',observationId:'word-a',channel:'chat-text',authority:'authenticated-account-input'},pair('zivro','nam'));
 cp.speakers=[{accountId:'alice',context:{identityEngrams:[],identityDialogue:{previous:[]},recentFrames:[],lexicon:e.exportState().lexicon}}];
 await brain.restore(cp);const after=await brain.checkpoint();assert.equal(after.shared.lexicon,undefined);
 assert.equal(after.speakers.find(s=>s.accountId==='alice')!.context.lexicon!.claims.length,1);
 const fresh=new SharedBrainConversationEngine('lexicon-fixture',['alice','bob'],new OrganicBrain());await fresh.restore(after);assert.deepEqual(await fresh.checkpoint(),after);
 const forged=structuredClone(after);forged.speakers[0].context.lexicon!.claims[0].sources![0].speakerId='account:bob';
 await assert.rejects(()=>fresh.restore(forged),/different speaker/);assert.deepEqual(await fresh.checkpoint(),after);
});
