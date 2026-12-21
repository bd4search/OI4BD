import { CognitiveMemoryEngine } from '../CognitiveMemoryEngine';
import { LearningConsolidationEngine } from '../LearningConsolidationEngine';
import { MetacognitiveReasoningEngine } from '../MetacognitiveReasoningEngine';

function assert(condition:boolean,message:string):void{if(!condition)throw new Error(message);}

const memory=new CognitiveMemoryEngine();
memory.step({
  dtMs:16,incomingInformation:.9,goalRelevance:.9,attention:.9,distractorLoad:.1,
  prefrontalMaintenance:.9,globalBroadcast:.8,recurrentAmplification:.8,novelty:.7,
  capacityPressure:.2,predictionError:.1,worldPredictionError:.1,memoryAccess:.8,
  actionOutcome:.9,confidenceEstimate:.8,errorAwareness:.1,policyAdaptation:.6,
  strategyMonitoring:.8,reward:.8,
});
memory.updateWorkingMemory({
  goal:'learn and reason',
  focus:'retrieval practice',
  items:['retrieval practice strengthens learning','evidence supports confidence'],
});
memory.learnEvidence({sourceType:'test',sourceTitle:'Phase 2/3 source',sourceFingerprint:'p23',factCount:2,confidence:.9});
memory.retrieve('retrieval learning');

const learning=new LearningConsolidationEngine();
const ls=learning.step({
  dtMs:16,cognitive:memory.snapshot(),sleepFraction:.2,attention:.9,novelty:.7,
  predictionError:.1,reward:.8,plasticity:.8,semanticSimilarity:.8,
  applicationSuccess:.9,workingMemoryStability:.8,
});
assert(ls.encodingGain>0,'Phase 2 encoding should activate');
assert(ls.consolidation>0,'Phase 2 consolidation should activate');
assert(ls.retrievalPractice>0,'Phase 2 retrieval practice should be measurable');
assert(ls.traces.length>0,'Phase 2 should create learning traces');

const reasoning=new MetacognitiveReasoningEngine();
const rs=reasoning.step({
  dtMs:16,cognitive:memory.snapshot(),learning:ls,predictionError:.1,attention:.9,
  workingMemoryStability:.8,curiosity:.7,goalClarity:.9,evidenceQuality:.9,
  contradictionSignal:.2,outcomeQuality:.9,riskTolerance:.6,actionCompetition:.2,
});
assert(rs.metacognitiveAwareness>0,'Phase 3 metacognition should activate');
assert(rs.criticalThinking>0,'Phase 3 critical thinking should activate');
assert(rs.causalReasoning>0,'Phase 3 causal reasoning should activate');

const h=reasoning.proposeHypothesis('evidence-backed retrieval is more reliable');
const evaluated=reasoning.evaluateHypothesis(h.id,{evidenceFor:.9,evidenceAgainst:.1,quality:.9});
assert(evaluated!==null&&evaluated.confidence>.5,'hypothesis evaluation should update confidence');

const d=reasoning.makeDecision({
  question:'which strategy to use?',
  options:['retrieve then apply','guess'],
  values:[.9,.2],
  risks:[.1,.8],
  reversible:true,
});
assert(d.selected==='retrieve then apply','decision layer should select higher-value option');
assert(reasoning.recordOutcome(d.id,.9),'decision outcome should update strategy');

console.log('Phase 2 + Phase 3 cognitive verification: PASS');
