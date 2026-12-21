import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SemanticBeliefEngine} from '../SemanticBeliefEngine';
import {splitDiscourseTurn} from '../DiscourseTurn';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicBrain} from '../OrganicBrain';
import {safeChatTrace} from '../../utils/testDiagnostics';

test('multiple supported clauses are learned with exact original source spans and same-turn recall',()=>{
 const e=new SemanticBeliefEngine();
 const raw='  the capital of zentara is miralon.\n the capital of quillora is moren; what is the capital of quillora?';
 const reply=e.respond(raw)!;assert.equal(reply.outcome,'semantic-batch');assert.match(reply.reply,/moren/);
 const state=e.exportState();assert.equal(state.beliefs.length,2);
 for(const b of state.beliefs){const c=b.claims[0];assert.equal(c.source,raw);assert.ok(c.sourceSpan);assert.match(raw.slice(c.sourceSpan!.start,c.sourceSpan!.end),new RegExp(b.subject));}
 assert.match(e.respond('what is the capital of quillora?')!.reply,/^moren/);
});
test('one referent resolves supported English, Banglish and Bengali question forms without inventing facts',()=>{
 for(const q of ['what is its capital?','what is the capital of it?','tar rajdhani ki?','etar rajdhani ki?']){
  const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon');
  const reply=e.respond(q)!;assert.equal(reply.outcome,'semantic-context');assert.match(reply.reply,/^miralon/);
  assert.equal(e.exportState().beliefs.length,1);
 }
 const e=new SemanticBeliefEngine();e.respond('বাংলাদেশের জাতীয় ফল কাঁঠাল');
 assert.match(e.respond('তার জাতীয় ফল কী?')!.reply,/^কাঁঠাল/);
});
test('held-out synthetic entities use the same representation, not developer country answers',()=>{
 for(let i=0;i<15;i++){
  const e=new SemanticBeliefEngine(),subject='quorenta_'+i,value='valestri_'+(i+123);
  e.respond('the capital of '+subject+' is '+value);
  assert.ok(e.respond('what is its capital?')!.reply.startsWith(value));
 }
});
test('multiple referents, absent context, unrelated turns and stale/future clocks do not guess',()=>{
 const absent=new SemanticBeliefEngine();assert.match(absent.respond('what is its capital?')!.reply,/কোন বিষয়টি/);assert.equal(absent.exportState().beliefs.length,0);
 const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon. the capital of quillora is moren.');
 assert.match(e.respond('what is its capital?')!.reply,/কোন বিষয়টি/);
 e.respond('what is the capital of zentara?');e.respond('unrelated novel content');
 assert.match(e.respond('what is its capital?')!.reply,/কোন বিষয়টি/);
 for(const offset of [-120001,600000]){
  e.respond('what is the capital of zentara?');const cp=e.exportState();cp.discourse!.updatedAt=Date.now()+offset;e.importState(cp);
  assert.match(e.respond('what is its capital?')!.reply,/কোন বিষয়টি/);
 }
});
test('clarifying with an explicit subject narrows a previously ambiguous topic',()=>{
 const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon. the capital of quillora is moren.');
 e.respond('what is the capital of quillora?');assert.match(e.respond('tar rajdhani ki?')!.reply,/^moren/);
});
test('quoted, hypothetical and reported scenarios never turn later clauses into direct claims',()=>{
 for(const text of [
  'if the capital of zentara is miralon. the capital of quillora is moren.',
  'my friend said: the capital of zentara is miralon. the capital of quillora is moren.',
  'for example: the capital of zentara is miralon; the capital of quillora is moren.',
  '“the capital of zentara is miralon. the capital of quillora is moren.”',
  '"the capital of zentara is miralon. the capital of quillora is moren.',
 ]){const e=new SemanticBeliefEngine();e.respond(text);assert.equal(e.exportState().beliefs.length,0,text);}
 const e=new SemanticBeliefEngine();e.respond('the capital of zentara is not miralon. what is the capital of quillora?');assert.equal(e.exportState().beliefs.length,0);
});
test('an unsupported clause is explicitly reported, not presented as learned',()=>{
 const e=new SemanticBeliefEngine();const reply=e.respond('the capital of zentara is miralon. amar priyo khabar biryani.')!;
 assert.match(reply.reply,/অন্য 1টি অংশ/);assert.equal(e.exportState().beliefs.length,1);
});
test('an unsupported topic switch inside a batch cannot reuse the older referent',()=>{
 const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon');
 const reply=e.respond('we are now discussing a different planet. what is its capital?')!;
 assert.match(reply.reply,/কোন বিষয়টি/);assert.doesNotMatch(reply.reply,/miralon/);
 assert.equal(e.exportState().beliefs.length,1);
});
test('sentence limits refuse all facts and splitter preserves decimals and quoted sentence boundaries',()=>{
 const e=new SemanticBeliefEngine();e.respond(Array.from({length:9},(_,i)=>'the capital of place'+i+' is value'+i+'.').join(' '));
 assert.equal(e.exportState().beliefs.length,0);
 const split=splitDiscourseTurn('value 3.14 is here. "A. B." next?');
 assert.equal(split.clauses.length,2);assert.ok(split.clauses[0].text.includes('3.14'));assert.equal(split.clauses[1].text,'"A. B." next?');
});
test('discourse checkpoint is detached, old schema is accepted and invalid context/spans fail atomically',()=>{
 const e=new SemanticBeliefEngine();e.respond('the capital of zentara is miralon');
 const cp=JSON.parse(JSON.stringify(e.exportState())),other=new SemanticBeliefEngine();other.importState(cp);
 cp.discourse.focus[0]='tampered';assert.match(other.respond('what is its capital?')!.reply,/^miralon/);
 const before=other.exportState(),bad=structuredClone(before);bad.discourse!.focus=['zentara','zentara'];
 assert.throws(()=>other.importState(bad));assert.deepEqual(other.exportState(),before);
 const badSpan=structuredClone(before);badSpan.beliefs[0].claims[0].sourceSpan!.end=9999;
 assert.throws(()=>other.importState(badSpan));assert.deepEqual(other.exportState(),before);
 const legacy=structuredClone(before);delete legacy.discourse;for(const b of legacy.beliefs)for(const c of b.claims)delete c.sourceSpan;
 other.importState(legacy);assert.match(other.respond('what is the capital of zentara?')!.reply,/^miralon/);
 assert.match(new SemanticBeliefEngine().respond('what is its capital?')!.reply,/কোন বিষয়টি/);
});
test('a predictor error during a batch rolls back claims, inquiries and discourse',()=>{
 let calls=0;const e=new SemanticBeliefEngine({predict:()=>{
  if(++calls===2)throw new Error('injected model failure');
  return {act:'assertion',subject:'quillora',relation:'capital',value:'moren',modelScore:.9,modelRevision:'local-role-sgd-v1'};
 }});const before=e.exportState();
 assert.throws(()=>e.respond('first clause. second clause.'),/injected/);assert.deepEqual(e.exportState(),before);
});
test('integrated greetings end the referent and content-free traces preserve the new routing labels',()=>{
 const e=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
 e.processIncomingMessage('the capital of zentara is miralon');
 assert.match(e.processIncomingMessage('what is its capital?').brainReply,/^miralon/);
 e.processIncomingMessage('assalamu alaikum');assert.match(e.processIncomingMessage('what is its capital?').brainReply,/কোন বিষয়টি/);
 for(const path of ['semantic-context','semantic-batch']){const trace=safeChatTrace({responsePath:path,focus:['PRIVATE_TOPIC']});assert.equal(trace.responsePath,path);assert.ok(!JSON.stringify(trace).includes('PRIVATE_TOPIC'));}
});
test('quotation, questions and embedded identity instructions cannot bypass the primary learner through legacy fallback',()=>{
 for(const raw of ['"my name is alice"','a reader wrote amar nam alice','amar nam alice?','my friend said: my name is alice']){
  const cortex=new LinguisticCortex(new OrganicBrain()),e=new OrganicCognitiveLanguageEngine(cortex);
  e.processIncomingMessage(raw);assert.equal(e.exportState().identityEngrams.length,0,raw);assert.equal(cortex.getLearnedUserIdentity(),null,raw);
 }
 const e=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
 e.processIncomingMessage('amar nam alice');
 e.processIncomingMessage('اسمي أحمد');assert.equal(e.exportState().identityEngrams[0].value,'alice');
 e.processIncomingMessage('yes');assert.equal(e.exportState().identityEngrams[0].value,'أحمد');
 const cortex=new LinguisticCortex(new OrganicBrain());cortex.processIncomingMessage('a reader wrote amar nam alice');assert.equal(cortex.getLearnedUserIdentity(),null);
});
