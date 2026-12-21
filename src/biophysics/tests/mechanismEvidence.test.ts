import {test} from 'node:test';import assert from 'node:assert/strict';
import {OrganicBrain} from '../OrganicBrain';
import {LinguisticCortex,type BrainDialogueResponse} from '../LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {captureMechanismWitness,observeMechanism,finalAnswerMechanism} from '../MechanismEvidence';
import {safeChatTrace,safeMechanismEvidence,safeTestEvent} from '../../utils/testDiagnostics';
import {chatTestTrace} from '../ChatDiagnostics';
const requestId='12345678-1234-4234-8234-123456789abc';
const fixture=()=>{const brain=new OrganicBrain(),cortex=new LinguisticCortex(brain);return {brain,cortex,engine:new OrganicCognitiveLanguageEngine(cortex)};};

test('supported symbolic learning and recall report the observed bypass without claiming neural learning',()=>{
 const {brain,engine}=fixture(),before=brain.getOwnedClockReport();
 const learned=engine.processIncomingMessage('the capital of quillora is moren');
 assert.equal(learned.mechanismEvidence?.answerDriver,'symbolic-language-state');
 assert.equal(learned.mechanismEvidence?.symbolicStoreChanged,true);
 assert.equal(learned.mechanismEvidence?.controllerDeltaMs,0);
 assert.equal(learned.mechanismEvidence?.changedClockOwners,0);
 brain.step=()=>{throw Error('CONTROLLED_NEURAL_CONTROLLER_CUT');};
 const recalled=engine.processIncomingMessage('what is the capital of quillora?');
 assert.match(recalled.brainReply,/moren/);
 assert.equal(recalled.mechanismEvidence?.symbolicStoreChanged,false);
 assert.equal(recalled.mechanismEvidence?.neuralNecessityEstablished,false);
 assert.deepEqual(brain.getOwnedClockReport(),before);
});

test('quick identity and empty replies sample current ATP and modulators without materializing or stepping',()=>{
 const {brain,cortex,engine}=fixture();
 const first=brain.getNeocortex().getNeuron('Sensory_A1')!.getMitochondria();
 first.setAtpLevel(first.getState().maxCapacity*.25);brain.triggerDopamineReward(.7);
 const before=brain.getOwnedClockReport(),current=brain.getCurrentDialogueState();
 assert.ok(current.atpPercentage<100);assert.notEqual(current.dopamineUm,.15);
 assert.deepEqual(engine.processIncomingMessage('amar nam FixtureName').activatedBrainState,
  {...current,recalledConcept:'conversation:conversation-clarification'});
 const reply=engine.processIncomingMessage('amar nam ki?');
 assert.equal(reply.activatedBrainState.atpPercentage,current.atpPercentage);
 assert.equal(reply.activatedBrainState.dopamineUm,current.dopamineUm);
 assert.equal(cortex.processIncomingMessage('').activatedBrainState.atpPercentage,current.atpPercentage);
 assert.deepEqual(brain.getOwnedClockReport(),before);
});

test('direct current readout observes changed membrane ATP after an older materialized snapshot',()=>{
 const {brain,engine}=fixture();brain.step(.1);
 const old=brain.exportState().state.wholeBrainAtpPercentage;
 const cell=brain.getNeocortex().getNeuron('Sensory_A1')!.getMitochondria();cell.setAtpLevel(0);
 const clocks=brain.getOwnedClockReport();
 const reply=engine.processIncomingMessage('apnar nam ki?');
 assert.ok(reply.activatedBrainState.atpPercentage<old);
 assert.equal(reply.activatedBrainState.atpPercentage,brain.getCurrentDialogueState().atpPercentage);
 assert.deepEqual(brain.getOwnedClockReport(),clocks);
});

test('elapsed controller time alone cannot establish neural necessity or complete owner alignment',()=>{
 const brain=new OrganicBrain(),before=captureMechanismWitness(brain,'same');brain.step(.2);
 const evidence=observeMechanism(before,captureMechanismWitness(brain,'same'),'legacy-language-path');
 assert.equal(evidence.controllerDeltaMs,.2);assert.ok(evidence.changedClockOwners!>0);
 assert.equal(evidence.symbolicStoreChanged,false);assert.equal(evidence.neuralNecessityEstablished,false);
 assert.equal(evidence.allOwnersAudited,false);
 const cell=brain.getNeocortex().getNeuron('Sensory_A1')!;cell.step(.1);
 assert.equal(observeMechanism(before,captureMechanismWitness(brain,'same'),'legacy-language-path').reportedClocksAligned,false);
});

test('a measured fallback operation retains actual execution deltas without rewriting learned state',()=>{
 const brain=new OrganicBrain(),cortex=new LinguisticCortex(brain);
 const engine=new OrganicCognitiveLanguageEngine(cortex,raw=>{
  brain.step(.2);return {userInput:raw,brainReply:'fixture fallback',emotionalTone:'শান্ত ও অনুসন্ধিৎসু',
   activatedBrainState:{...brain.getCurrentDialogueState(),recalledConcept:'fixture-legacy'}};
 });
 const reply=engine.processIncomingMessage('fixture unsupported utterance');
 assert.equal(reply.brainReply,'fixture fallback');assert.equal(reply.mechanismEvidence?.answerDriver,'legacy-language-path');
 assert.equal(reply.mechanismEvidence?.controllerDeltaMs,.2);
 assert.equal(reply.mechanismEvidence?.neuralNecessityEstablished,false);
});

test('final archive, document or teacher source overrides controller attribution without erasing observations',()=>{
 const {brain}=fixture(),before=captureMechanismWitness(brain,'one');brain.step(.1);
 const observed=observeMechanism(before,captureMechanismWitness(brain,'two'),'legacy-language-path');
 for(const [path,driver] of [['archive-memory-command','explicit-archive'],['teacher-semantic-recall','teacher-assisted-memory'],['document-reconstruction','document-memory'],['relationship-safety','relationship-policy']] as const){
  const updated=finalAnswerMechanism(observed,path)!;
  assert.equal(updated.answerDriver,driver);assert.equal(updated.controllerDeltaMs,.1);
  assert.equal(updated.symbolicStoreChanged,true);assert.equal(observed.answerDriver,'legacy-language-path');
 }
 const unobserved=finalAnswerMechanism(undefined,'teacher-semantic-recall')!;
 assert.equal(unobserved.answerDriver,'teacher-assisted-memory');assert.equal(unobserved.observationBoundary,'unobserved');
 assert.equal(unobserved.controllerDeltaMs,null);assert.equal(unobserved.symbolicStoreChanged,null);
 assert.equal(finalAnswerMechanism(undefined,'unknown-source'),undefined);
});

test('mechanism exports never contain messages, ownership identifiers, weights or caller-supplied proof flags',()=>{
 const unsafe={schema:'oi.mechanism-evidence.v1',answerDriver:'PRIVATE_DRIVER',controllerDeltaMs:-1,changedClockOwners:Infinity,
  reportedClocksAligned:true,symbolicStoreChanged:false,rawText:'PRIVATE_QUERY',clocks:{'PRIVATE_OWNER':0},
  symbolicStore:'PRIVATE_KNOWLEDGE',weights:[1,2],allOwnersAudited:true,neuralNecessityEstablished:true,humanEquivalenceValidated:true};
 const safe=safeMechanismEvidence(unsafe)!;
 assert.equal(safe.answerDriver,'unavailable');assert.equal(safe.controllerDeltaMs,null);assert.equal(safe.changedClockOwners,null);
 assert.equal(safe.neuralNecessityEstablished,false);assert.equal(safe.allOwnersAudited,false);assert.equal(safe.humanEquivalenceValidated,false);
 const trace=chatTestTrace({requestId,durationMs:1,inputCharacters:2,replyCharacters:3,responsePath:'semantic-recall',personMemorySaved:true,mechanism:unsafe});
 const event=safeTestEvent({kind:'chat-result',trace});assert.ok(!JSON.stringify(event).includes('PRIVATE_'));
 assert.equal(event.trace?.mechanism?.answerDriver,'unavailable');
 assert.equal(safeChatTrace({}).mechanism,null);
 assert.equal(safeMechanismEvidence({schema:'other',answerDriver:'symbolic-language-state'}),null);
});

test('diagnostics are detached and do not become persisted conversation or speaker content',()=>{
 const {engine}=fixture();const learned=engine.processIncomingMessage('the capital of quillora is moren');
 const saved=engine.exportState();assert.ok(!JSON.stringify(saved).includes('mechanismEvidence'));
 learned.mechanismEvidence!.controllerDeltaMs=12345;
 const next=engine.processIncomingMessage('what is the capital of quillora?');
 assert.equal(next.mechanismEvidence?.controllerDeltaMs,0);
 const other=fixture();other.engine.importState(saved);
 const restored=other.engine.processIncomingMessage('what is the capital of quillora?');
 assert.match(restored.brainReply,/moren/);assert.equal(restored.mechanismEvidence?.symbolicStoreChanged,false);
 assert.equal(restored.mechanismEvidence?.controllerDeltaMs,0);
});
