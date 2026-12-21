import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SemanticBeliefEngine} from '../SemanticBeliefEngine';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicBrain} from '../OrganicBrain';
import {CognitiveSemanticFrameEngine} from '../CognitiveSemanticFrameEngine';
import {safeChatTrace} from '../../utils/testDiagnostics';
const language=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));

test('source answer binds to explicitly selected own inquiry, never verifies a book assertion',()=>{
 const e=new SemanticBeliefEngine();e.respond('the capital of quillora is moren');e.advanceInquiry();
 const id=e.getInquiries()[0].id;
 assert.equal(e.respond('book a ase. sokol bangladeshi book a ase.'),null);
 assert.equal(e.respond('book a ase. sokol bangladeshi book a ase.',id)?.outcome,'semantic-source');
 const state=e.exportState();assert.equal(state.inquiries[0].answers?.[0].verification,'user-asserted');
 assert.equal(state.inquiries[0].status,'ready');assert.equal(state.beliefs[0].claims.length,1);
 assert.match(e.respond('Atlas edition 2 page 45',id)!.reply,/যাচাই করিনি/);
 assert.equal(e.exportState().inquiries[0].status,'answered');
 assert.equal(e.respond('another book page 3',id)?.outcome,'semantic-unknown');
 const copy=new SemanticBeliefEngine();copy.importState(JSON.parse(JSON.stringify(e.exportState())));
 assert.deepEqual(copy.exportState(),e.exportState());
 assert.match(copy.respond('what is the capital of quillora?')!.reply,/যাচাই করা সত্য নয়/);
});
test('foreign, stale, unrelated and over-limit source replies cannot silently mutate knowledge',()=>{
 const e=new SemanticBeliefEngine(),before=e.exportState();
 e.respond('book page 2','inquiry-999');assert.deepEqual(e.exportState(),before);
 e.respond('the capital of quillora is moren');e.advanceInquiry();const id=e.getInquiries()[0].id;
 e.respond('amar nam alice',id);assert.equal(e.exportState().inquiries[0].answers,undefined);
 for(let i=0;i<8;i++)e.respond('book volume '+String.fromCharCode(65+i),id);
 const full=e.exportState();assert.match(e.respond('book volume Z',id)!.reply,/সংরক্ষণ হয়নি/);
 assert.deepEqual(e.exportState(),full);
 const bad=structuredClone(full);bad.inquiries[0].answers![0].verification='verified' as any;
 assert.throws(()=>e.importState(bad));assert.deepEqual(e.exportState(),full);
});
test('reported name questions and unsafe tail are parsed without storing the tail as identity',()=>{
 const p=new CognitiveSemanticFrameEngine();
 for(const q of ['apnar nam ki?','apnar kuno nam nai?','আপনার নাম কী?','what is your name?'])assert.equal(p.parse(q).intent,'recall_brain_identity');
 for(const q of ['amar nam devobaydubc ata sotto na mittha','amar nam alice and is this true','Someone said amar nam alice'])assert.notEqual(p.parse(q).intent,'teach_user_identity');
 assert.equal(p.parse('amar nam devobaydulbc').entity,'devobaydulbc');
});
test('identity correction needs adjacent confirmation, preserves previous identity across restore',()=>{
 const e=language();e.processIncomingMessage('amar nam alice');
 e.processIncomingMessage('amar nam bob');
 assert.equal(e.exportState().identityEngrams[0].value,'alice');
 const copy=language();copy.importState(JSON.parse(JSON.stringify(e.exportState())));
 copy.processIncomingMessage('হ্যাঁ');assert.equal(copy.exportState().identityEngrams[0].value,'bob');
 assert.equal(copy.exportState().identityDialogue?.previous[0].value,'alice');
 copy.processIncomingMessage('amar nam carol');copy.processIncomingMessage('কেমন আছো');copy.processIncomingMessage('yes');
 assert.equal(copy.exportState().identityEngrams[0].value,'bob');
 copy.processIncomingMessage('amar nam carol');copy.processIncomingMessage('না');assert.equal(copy.exportState().identityEngrams[0].value,'bob');
 assert.equal(language().exportState().identityEngrams.length,0);
});
test('suspicious legacy identity is retained but not asserted; repair preserves original lineage',()=>{
 const e=language(),state=e.exportState();
 state.identityEngrams=[{value:'devobaydubc ata sotto na mittha',conceptId:'user_identity',encodingCount:1,firstSeenMs:1,lastRecalledMs:1,context:['original'],confidence:1}];
 e.importState(state);assert.match(e.processIncomingMessage('amar nam ki@').brainReply,/নিশ্চিত নাম হিসেবে বলছি না/);
 assert.equal(e.exportState().identityEngrams[0].value,state.identityEngrams[0].value);
 e.processIncomingMessage('amar nam alice');e.processIncomingMessage('yes');
 assert.equal(e.exportState().identityEngrams[0].value,'alice');
 assert.equal(e.exportState().identityDialogue?.previous[0].value,state.identityEngrams[0].value);
});
test('bounded self description and greeting do not claim general comprehension',()=>{
 const e=language();
 assert.match(e.processIncomingMessage('apnar nam ki?').brainReply,/নাম/);
 assert.match(e.processIncomingMessage('apnar brain kivabe kaj kore?').brainReply,/পূর্ণ মানব মস্তিষ্ক/);
 assert.equal(e.processIncomingMessage('oalaikumussalam').activatedBrainState.recalledConcept,'conversation:conversation-clarification');
 const trace=safeChatTrace({responsePath:'semantic-source',source:'PRIVATE_BOOK'});
 assert.equal(trace.responsePath,'semantic-source');assert.ok(!JSON.stringify(trace).includes('PRIVATE_BOOK'));
});
test('invalid context import leaves all language owners intact and restored identity is detached',()=>{
 const e=language();e.processIncomingMessage('amar nam alice');e.processIncomingMessage('when I say private ping reply private pong');
 const before=e.exportState(),bad=structuredClone(before);
 bad.conversationRules!.rules[0].reply='changed';bad.semanticBeliefs!.nextId=999;
 assert.throws(()=>e.importState(bad));assert.deepEqual(e.exportState(),before);
 const copy=language();copy.importState(before);before.identityEngrams[0].value='tampered';
 assert.equal(copy.exportState().identityEngrams[0].value,'alice');
});
