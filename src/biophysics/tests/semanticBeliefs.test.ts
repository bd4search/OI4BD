import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localRelationModel } from '../LearnedRelationModel';
import { SemanticBeliefEngine } from '../SemanticBeliefEngine';
import { OrganicCognitiveLanguageEngine } from '../OrganicCognitiveLanguageEngine';
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';

test('SGD model generalizes token roles to held-out entities across seeded grammar forms',()=>{
  const model=localRelationModel();
  assert.equal(model.getTrainingSummary().examples,1447);
  for(const [statement,question,subject,value,relation] of [
    ['bangladesh ar jatio foler nam kathal','what is the national fruit of bangladesh?','bangladesh','kathal','national-fruit'],
    ['the capital of zentara is miralon','zentara er rajdhani ki?','zentara','miralon','capital'],
    ['বাংলাদেশের জাতীয় ফল কাঁঠাল','বাংলাদেশের জাতীয় ফল কী?','বাংলাদেশের','কাঁঠাল','national-fruit'],
    ['obaydul er priyo rong nil','what is the favorite color of obaydul?','obaydul','nil','favorite-color'],
  ]){
    const parsed=model.predict(statement),query=model.predict(question);
    assert.equal(parsed?.act,'assertion');assert.equal(parsed?.subject,subject);assert.equal(parsed?.value,value);assert.equal(parsed?.relation,relation);
    assert.equal(query?.act,'question');assert.equal(query?.relation,relation);
  }
});
test('natural statement learns source-bound claim then alternate-language question retrieves without commands',()=>{
  const e=new SemanticBeliefEngine();
  assert.equal(e.respond('bangladesh ar jatio foler nam kathal. ata ki apni janten?')?.outcome,'semantic-assertion');
  assert.match(e.respond('what is the national fruit of bangladesh?')!.reply,/^kathal/);
  assert.match(e.respond('bangladesh er jatio fol ki?')!.reply,/স্বাধীনভাবে যাচাই করা সত্য নয়/);
  assert.equal(e.exportState().beliefs.length,1);
});
test('entity-disjoint synthetic evaluation does not rely on developer-provided country answers',()=>{
  for(let i=0;i<20;i++){
    const e=new SemanticBeliefEngine(),subject='quorenta_'+i,value='valestri_'+(i+71);
    assert.equal(e.respond('the capital of '+subject+' is '+value)?.outcome,'semantic-assertion');
    assert.ok(e.respond(subject+' er rajdhani ki?')!.reply.startsWith(value));
  }
});
test('questions, negations, quotation and unsupported requests never become asserted beliefs',()=>{
  const e=new SemanticBeliefEngine();
  for(const text of [
    'what is the capital of quillora?',
    'quillora er rajdhani moren na',
    'the capital of quillora is not moren',
    '"the capital of quillora is moren"',
    'please summarize the national bird of quillora',
    'if quillora capital is moren',
  ]) e.respond(text);
  assert.equal(e.exportState().beliefs.length,0);
});
test('conflicts preserve both claims/provenance; repetition is not independent verification',()=>{
  const e=new SemanticBeliefEngine();
  e.respond('the capital of quillora is moren');
  e.respond('the capital of quillora is moren');
  assert.equal(e.exportState().beliefs[0].claims.length,1);
  assert.equal(e.exportState().beliefs[0].claims[0].repeats,2);
  const conflict=e.respond('the capital of quillora is navel');
  assert.equal(conflict?.outcome,'semantic-conflict');
  assert.match(conflict!.reply,/moren/);assert.match(conflict!.reply,/navel/);
  assert.equal(e.respond('what is the capital of quillora?')?.outcome,'semantic-conflict');
});
test('checkpoint is detached, rejects corruption atomically and isolates owners',()=>{
  const a=new SemanticBeliefEngine(),b=new SemanticBeliefEngine();
  a.respond('the capital of quillora is moren');
  const cp=JSON.parse(JSON.stringify(a.exportState()));b.importState(cp);
  cp.beliefs[0].claims[0].value='tampered';
  assert.match(b.respond('what is the capital of quillora?')!.reply,/^moren/);
  const before=b.exportState(),bad=structuredClone(before);bad.beliefs[0].claims[0].modelScore=NaN;
  assert.throws(()=>b.importState(bad));assert.deepEqual(b.exportState(),before);
  const other=new SemanticBeliefEngine();
  assert.equal(other.respond('what is the capital of quillora?')?.outcome,'semantic-unknown');
});
test('idle inquiry advances without input, is bounded/deduplicated and missing knowledge is not invented',()=>{
  const e=new SemanticBeliefEngine();
  e.respond('the capital of quillora is moren');
  assert.equal(e.getInquiries().length,0);
  assert.equal(e.advanceInquiry(),true);
  assert.equal(e.advanceInquiry(),false);
  assert.match(e.getInquiries()[0].question,/উৎস/);
  e.respond('what is the capital of norvanna?');
  e.respond('what is the capital of norvanna?');
  assert.equal(e.exportState().inquiries.length,2);
  e.advanceInquiry();
  assert.equal(e.respond('what is the capital of norvanna?')?.outcome,'semantic-unknown');
  assert.equal(e.exportState().beliefs.length,1);
});
test('full inquiry queue explicitly refuses new questions without evicting old records',()=>{
  const e=new SemanticBeliefEngine();
  for(let i=0;i<64;i++)e.respond('what is the capital of place'+i+'?');
  assert.equal(e.exportState().inquiries.length,64);
  const reply=e.respond('what is the capital of overflowland?');
  assert.match(reply!.reply,/queue পূর্ণ/);
  assert.equal(e.exportState().inquiries.length,64);
  const copy=new SemanticBeliefEngine();copy.importState(e.exportState());
  assert.deepEqual(copy.exportState(),e.exportState());
});
test('representation ablation removes the new extraction ability rather than faking learning',()=>{
  const off=new SemanticBeliefEngine({predict:()=>null});
  assert.equal(off.respond('the capital of quillora is moren'),null);
  assert.equal(off.exportState().beliefs.length,0);
});
test('integrated person language layer records semantic paths, not scripted greetings as understanding',()=>{
  const engine=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
  const learned=engine.processIncomingMessage('the capital of quillora is moren');
  assert.equal(learned.activatedBrainState.recalledConcept,'conversation:semantic-assertion');
  const restored=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
  restored.importState(engine.exportState());
  assert.match(restored.processIncomingMessage('quillora er rajdhani ki?').brainReply,/^moren/);
});
