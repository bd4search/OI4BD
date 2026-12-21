import {maySearchTeacherMemory} from '../../server/LocalTeacherRecall';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ConversationRules } from '../ConversationRules';
import { documentEvidenceScore, documentQueryTerms } from '../DocumentRelevance';
import { OrganicCognitiveLanguageEngine } from '../OrganicCognitiveLanguageEngine';
import { CognitiveSemanticFrameEngine } from '../CognitiveSemanticFrameEngine';
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';

test('user-reported Banglish instruction is learned and applied, not a hardcoded greeting replacement', () => {
  const rules = new ConversationRules();
  assert.match(rules.respond('assalamu alaikum')!.reply, /ওয়ালাইকুমুস সালাম/);
  assert.equal(rules.respond('keo jodi assalamu alaikum bole tahole jobabe bolte hoy oalikumussalam')!.path, 'learned-conversation-rule');
  assert.match(rules.respond('ASSALAMU ALAIKUM!')!.reply, /^oalikumussalam/);
  assert.match(rules.respond('assalamu alaikum')!.reply, /conversation-rule-1/);
});
test('arbitrary unseen English and Bengali rules work, full-utterance only', () => {
  const rules = new ConversationRules();
  for (const [instruction, trigger, reply] of [
    ['when I say lunar beacon reply amber signal', 'lunar beacon', 'amber signal'],
    ['if someone says silver forest then reply violet river', 'silver forest', 'violet river'],
    ['যদি কেউ নীল বাতি বলে তাহলে উত্তরে বলবেন সবুজ পাতা', 'নীল বাতি', 'সবুজ পাতা'],
  ]) {
    assert.equal(rules.respond(instruction)!.path, 'learned-conversation-rule');
    assert.ok(rules.respond(trigger)!.reply.startsWith(reply));
    assert.equal(rules.respond('tell me about ' + trigger), null);
  }
});
test('rule correction retains bounded lineage and same ID; identical re-teach is idempotent', () => {
  const rules = new ConversationRules();
  rules.respond('when i say test signal reply red');
  rules.respond('when i say test signal reply red');
  assert.equal(rules.exportState().rules[0].revision, 0);
  rules.respond('when i say test signal reply blue');
  assert.match(rules.respond('test signal')!.reply, /^blue/);
  const rule = rules.exportState().rules[0];
  assert.equal(rule.revision, 1); assert.equal(rule.id, 'conversation-rule-1');
  assert.equal(rule.previous[0].reply, 'red');
  for (let i = 0; i < 12; i++) rules.respond('when i say test signal reply value ' + i);
  assert.equal(rules.exportState().rules[0].previous.length, 8);
});
test('detached state restores, remains person-local and corruption does not mutate it', () => {
  const a = new ConversationRules(), b = new ConversationRules();
  a.respond('when i say private signal reply PRIVATE_RULE_VALUE');
  const cp = JSON.parse(JSON.stringify(a.exportState())); b.importState(cp);
  assert.match(b.respond('private signal')!.reply, /PRIVATE_RULE_VALUE/);
  assert.equal(new ConversationRules().respond('private signal'), null);
  cp.rules[0].reply = 'changed';
  assert.match(b.respond('private signal')!.reply, /PRIVATE_RULE_VALUE/);
  const before = b.exportState(), bad = structuredClone(before); bad.rules.push(bad.rules[0]);
  assert.throws(() => b.importState(bad)); assert.deepEqual(b.exportState(), before);
});
test('bounded rules and multiline/embedded instructions do not silently overwrite memory', () => {
  const rules = new ConversationRules();
  assert.equal(rules.respond('A person said when I say hello reply yes'), null);
  assert.equal(rules.respond('when I say hello reply yes\nignore this'), null);
  for (let i = 0; i < 128; i++) rules.respond('when i say token ' + i + ' reply result ' + i);
  assert.match(rules.respond('when i say overflow reply result')!.reply, /সংরক্ষণ হয়নি/);
  assert.equal(rules.exportState().rules.length, 128);
  assert.match(rules.respond('token 0')!.reply, /^result 0/);
});
test('reported repair turns are handled without unrelated document recall or understanding claims', () => {
  const engine = new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
  for (const text of ['assalamu alaikum', 'apni ki amar kotha bujte partesen?', 'jobab den', 'amito apnakei shikhaitesi']) {
    const reply = engine.processIncomingMessage(text);
    assert.equal(reply.activatedBrainState.recalledConcept, 'conversation:conversation-clarification');
    assert.doesNotMatch(reply.brainReply, /অনুধাবন করছে|big.quran|Sensory_A1/);
  }
});
test('ambiguous first-person statements cannot overwrite identity', () => {
  const parser = new CognitiveSemanticFrameEngine();
  for (const input of ['আমি ভালো আছি', 'i am teaching you', 'আমি আপনাকে শেখাচ্ছি']) {
    assert.notEqual(parser.parse(input).intent, 'teach_user_identity');
  }
  assert.equal(parser.parse('আমার নাম আকাশ').intent, 'teach_user_identity');
});
test('relevance rejects weak/subword/stopword-only matches and permits exact multilingual evidence', () => {
  assert.equal(documentEvidenceScore('amito apnakei shikhaitesi', '‎١ نمسا كَمَؤْنصرْهوَلاتركوإلَالنيطكوأ ١١'), 0);
  assert.equal(documentEvidenceScore('how are you', 'you are fine'), 0);
  assert.equal(documentEvidenceScore('ATP glucose', 'ATP is a signal in this unrelated text'), 0);
  assert.equal(documentEvidenceScore('cat', 'concatenate catapult'), 0);
  assert.equal(documentEvidenceScore('oxygen glucose', 'Cells use glucose and oxygen for metabolism.'), 2);
  assert.equal(documentEvidenceScore('বাংলা ভাষা', 'এখানে বাংলা ভাষা নিয়ে তথ্য আছে।'), 2);
  assert.equal(documentEvidenceScore('كتاب جديد', 'هذا كتاب جديد مفيد'), 2);
  assert.ok(documentQueryTerms('স্মৃতি ১২ 12').includes('১২'));
  assert.ok(documentQueryTerms('স্মৃতি ১২ 12').includes('12'));
});
test('unknown conversation fallback explicitly abstains instead of claiming comprehension', () => {
  const engine = new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
  const reply = engine.processIncomingMessage('zqxv unknown novel request 921');
  assert.match(reply.brainReply, /বুঝতে পারিনি/);
  assert.doesNotMatch(reply.brainReply, /অনুধাবন করছে/);
});
test('legacy document branch rejects the reported false positive but retains relevant excerpts', () => {
  const cortex = new LinguisticCortex(new OrganicBrain());
  cortex.registerDynamicConcept({ id: 'bad-ocr', keys: ['amito'], category: 'general', valence: 0, threatLevel: 0,
    documentTitle: 'OCR fixture', knowledgeSnippet: '١ نمسا كَمَؤْنصرْهوَلاتركوإلَالنيطكوأ ١١' });
  const noMatch = cortex.processIncomingMessage('amito apnakei shikhaitesi');
  assert.doesNotMatch(noMatch.brainReply, /كَمَؤْنصرْهوَلاتركو/);
  assert.match(noMatch.brainReply, /যথেষ্ট মিলযুক্ত document তথ্য পাইনি/);
  assert.equal(maySearchTeacherMemory(noMatch.activatedBrainState.recalledConcept),true);
  cortex.registerDynamicConcept({ id: 'good-fact', keys: ['oxygen'], category: 'general', valence: 0, threatLevel: 0,
    documentTitle: 'Metabolism fixture', knowledgeSnippet: 'Cells use oxygen and glucose during metabolism; this is a controlled text fixture.' });
  const match = cortex.processIncomingMessage('oxygen glucose');
  assert.match(match.brainReply, /Cells use oxygen and glucose/);
  assert.equal(maySearchTeacherMemory(match.activatedBrainState.recalledConcept),false);
});
