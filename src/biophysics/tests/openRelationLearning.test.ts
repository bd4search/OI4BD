import assert from 'node:assert/strict';
import {test} from 'node:test';
import {localOpenRelationModel,openRelationRevision} from '../OpenRelationModel';
import {SemanticBeliefEngine} from '../SemanticBeliefEngine';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicBrain} from '../OrganicBrain';

test('open slot tagger was trained locally on synthetic roles, not on country/property answers',()=>{
 const model=localOpenRelationModel();assert.equal(model.getTrainingSummary().examples,168);
 assert.equal(model.getTrainingSummary().epochs,32);
 for(const [statement,query,subject,relation,value] of [
  ['the favorite food of zephyra is noodles','what is the favorite food of zephyra?','zephyra','open:favorite food','noodles'],
  ["zephyra's home planet is vesta","zephyra's home planet is what?",'zephyra','open:home planet','vesta'],
  ['zephyra er activation threshold holo twelve','zephyra er activation threshold ki?','zephyra','open:activation threshold','twelve'],
  ['আকাশের প্রিয় খাবার হলো বিরিয়ানি','আকাশের প্রিয় খাবার কী?','আকাশ','open:প্রিয় খাবার','বিরিয়ানি'],
 ]){
  const a=model.predict(statement),q=model.predict(query);assert.ok(a,statement);assert.ok(q,query);
  assert.equal(a.subject,subject);assert.equal(a.relation,relation);assert.equal(a.value,value);assert.equal(a.act,'assertion');
  assert.equal(q.subject,subject);assert.equal(q.relation,relation);assert.equal(q.act,'question');assert.equal(q.value,null);
 }
});
test('unseen arbitrary predicates generalize without extending an enum or answer table',()=>{
 for(let i=0;i<24;i++){
  const e=new SemanticBeliefEngine(),subject='entity_'+i,predicate='attribute_'+(i+317),value='value_'+(i+701);
  assert.equal(e.respond('the '+predicate+' of '+subject+' is '+value)?.outcome,'semantic-assertion');
  assert.ok(e.respond('what is the '+predicate+' of '+subject+'?')!.reply.startsWith(value));
  assert.equal(e.exportState().beliefs[0].relation,'open:'+predicate);
  assert.equal(e.exportState().beliefs[0].claims[0].encoderRevision,openRelationRevision);
 }
});
test('formerly unsupported national-bird assertion is now a positive open-relation case',()=>{
 const e=new SemanticBeliefEngine();e.respond('the national bird of quillora is sova');
 assert.match(e.respond('what is the national bird of quillora?')!.reply,/^sova/);
 assert.equal(e.exportState().beliefs[0].relation,'open:national bird');
});
test('deictic personal preferences remain person-local and normal subject speaker is not an alias',()=>{
 const a=new SemanticBeliefEngine(),b=new SemanticBeliefEngine();
 a.respond('amar priyo khabar holo biryani');assert.match(a.respond('amar priyo khabar ki?')!.reply,/^biryani/);
 assert.equal(a.exportState().beliefs[0].claims[0].sourceKind,'self-report');
 assert.equal(a.exportState().inquiries.length,0);
 assert.match(a.respond('tar priyo khabar ki?')!.reply,/^biryani/);
 assert.doesNotMatch(b.respond('amar priyo khabar ki?')!.reply,/biryani/);
 a.respond('the priyo khabar of speaker is pasta');
 assert.match(a.respond('amar priyo khabar ki?')!.reply,/^biryani/);
 assert.match(a.respond('what is the priyo khabar of speaker?')!.reply,/^pasta/);
});
test('natural English deictic questions and possessive questions share the same new predicate',()=>{
 const e=new SemanticBeliefEngine();e.respond('my favorite food is noodles');
 assert.match(e.respond('what is my favorite food?')!.reply,/^noodles/);
 e.respond("zephyra's home planet is vesta");
 assert.match(e.respond("what is zephyra's home planet?")!.reply,/^vesta/);
});
test('open relation batch and pronoun context work through the real language wrapper',()=>{
 const e=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
 const r=e.processIncomingMessage('the home planet of zephyra is vesta. what is its home planet?');
 assert.equal(r.activatedBrainState.recalledConcept,'conversation:semantic-batch');assert.match(r.brainReply,/vesta/);
 assert.match(e.processIncomingMessage('what is its home planet?').brainReply,/^vesta/);
});
test('questions, negated/quoted/reported/modal statements and identity fields do not become open facts',()=>{
 const e=new SemanticBeliefEngine();
 for(const raw of [
  'what is the favorite food of zephyra?',
  'the favorite food of zephyra is not noodles',
  'zephyra er priyo khabar holo noodles na',
  'the favorite food of zephyra is maybe noodles',
  '"the favorite food of zephyra is noodles"',
  "'the favorite food of zephyra is noodles'",
  'my friend said the favorite food of zephyra is noodles',
  'if the favorite food of zephyra is noodles',
  'the password of zephyra is SECRET',
  'the name of zephyra is fake',
 ])e.respond(raw);
 assert.equal(e.exportState().beliefs.length,0);
});
test('new source assertions and conflicts preserve provenance without treating repeats as verification',()=>{
 const e=new SemanticBeliefEngine();e.respond('the home planet of zephyra is vesta');
 e.respond('the home planet of zephyra is vesta');
 assert.equal(e.exportState().beliefs[0].claims[0].repeats,2);
 e.advanceInquiry();const q=e.getInquiries()[0];assert.match(q.question,/home planet/);
 assert.equal(e.respond('book volume A',q.id)?.outcome,'semantic-source');
 assert.equal(e.respond('the home planet of zephyra is terra')?.outcome,'semantic-conflict');
 const state=e.exportState();assert.equal(state.beliefs[0].claims.length,2);
 assert.equal(state.inquiries[0].answers?.[0].verification,'user-asserted');
 const clone=new SemanticBeliefEngine();clone.importState(JSON.parse(JSON.stringify(state)));assert.deepEqual(clone.exportState(),state);
});
test('ASCII and Bengali numeric/decimal values survive as distinct exact tokens',()=>{
 const e=new SemanticBeliefEngine();
 e.respond('the reading ascii of zephyra is 12.5');e.respond('the reading bangla of zephyra is ১২.৫');
 assert.match(e.respond('what is the reading ascii of zephyra?')!.reply,/^12\.5/);
 assert.match(e.respond('what is the reading bangla of zephyra?')!.reply,/^১২\.৫/);
});
test('old three-family keys remain unchanged alongside new predicates and corrupt imports fail atomically',()=>{
 const e=new SemanticBeliefEngine();e.respond('bangladesh ar jatio foler nam kathal');
 e.respond('the home planet of zephyra is vesta');const state=e.exportState();
 assert.equal(state.beliefs[0].relation,'national-fruit');assert.equal(state.beliefs[1].relation,'open:home planet');
 const bad=structuredClone(state);bad.beliefs[1].relation='open:';assert.throws(()=>e.importState(bad));assert.deepEqual(e.exportState(),state);
 const badEncoder=structuredClone(state);badEncoder.beliefs[1].claims[0].encoderRevision='invented-encoder';assert.throws(()=>e.importState(badEncoder));assert.deepEqual(e.exportState(),state);
 const restored=new SemanticBeliefEngine();restored.importState(state);
 assert.match(restored.respond('what is the national fruit of bangladesh?')!.reply,/^kathal/);
});
test('representation ablation removes all extraction, including the open model fallback',()=>{
 const e=new SemanticBeliefEngine({predict:()=>null});assert.equal(e.respond('the home planet of zephyra is vesta'),null);assert.equal(e.exportState().beliefs.length,0);
});
