import { CognitiveMemoryEngine } from '../CognitiveMemoryEngine';

function assert(condition:boolean,message:string):void{if(!condition)throw new Error(message);}

const brain=new CognitiveMemoryEngine();

brain.step({
  dtMs:16,incomingInformation:.8,goalRelevance:.9,attention:.9,distractorLoad:.1,
  prefrontalMaintenance:.8,globalBroadcast:.8,recurrentAmplification:.7,novelty:.5,
  capacityPressure:.2,predictionError:.15,worldPredictionError:.1,memoryAccess:.8,
  actionOutcome:.8,confidenceEstimate:.8,errorAwareness:.2,policyAdaptation:.4,
  strategyMonitoring:.8,reward:.7,
});

brain.updateWorkingMemory({
  goal:'learn Phase 1 cognitive memory',
  focus:'persistent retrieval',
  items:['persistent memory survives across active steps','retrieval should track evidence'],
  constraints:['bounded working memory'],
  hypotheses:['evidence should raise confidence'],
});

const evidence=brain.learnEvidence({
  sourceType:'document',
  sourceTitle:'Phase 1 test source',
  sourceFingerprint:'phase1-test-source',
  factCount:2,
  confidence:.9,
});
assert(evidence.confidence===.9,'evidence confidence should be retained');

const hit=brain.retrieve('retrieval evidence');
assert(hit.item!==null,'retrieval should find a working-memory item');
assert(hit.record.evidenceCount===1,'retrieval should see learned evidence');
assert(hit.record.id.length>0,'retrieval should have an id');
assert(hit.record.confidence>0,'retrieval should produce confidence');
assert(hit.record.uncertainty<1,'retrieval should produce uncertainty');

const error=brain.recordError({
  query:'retrieval evidence',
  expected:'evidence-backed retrieval',
  actual:'unsupported answer',
  note:'test correction',
});
assert(error.corrected===false,'new errors should start uncorrected');
assert(brain.correctError(error.id,'corrected by evidence'),'error should be correctable');

const state=brain.snapshot();
assert(state.workingMemory.items.length===2,'working memory should retain bounded items');
assert(state.stats.retrievals===1,'retrieval counter should increment');
assert(state.stats.successfulRetrievals===1,'successful retrieval counter should increment');
assert(state.stats.evidenceEvents===1,'evidence counter should increment');
assert(state.stats.errors===1,'error counter should increment');
assert(state.stats.corrections===1,'correction counter should increment');
assert(state.confidence.confidencePrecision>=0,'uncertainty/confidence engine should be active');
assert(state.selfEvaluation.learningFromMistake>=0,'self-evaluation engine should be active');

console.log('Phase 1 cognitive memory verification: PASS');
