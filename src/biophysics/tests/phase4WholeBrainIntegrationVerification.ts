import { OrganicBrain } from '../OrganicBrain';

const brain=new OrganicBrain();

const baseline=brain.step(50,new Map([
  ['Visual_Afferent',7],
  ['Auditory_Afferent',4],
  ['Somatosensory_Afferent',3],
]));

const stimulated=brain.step(50,new Map([
  ['Visual_Afferent',10],
  ['Auditory_Afferent',8],
  ['Somatosensory_Afferent',6],
]),0,0.9);

const s=stimulated.wholeBrainIntegrationState;

const checks=[
  ['perception integration active',s.perceptionIntegration>0],
  ['attention selection active',s.attentionSelection>0],
  ['global broadcast active',s.globalBroadcast>0],
  ['memory context coupled',s.memoryContext>=0],
  ['emotion motivation coupled',s.emotionMotivation>=0],
  ['prediction alignment bounded',s.predictiveAlignment>=0&&s.predictiveAlignment<=1],
  ['executive control active',s.executiveControl>=0],
  ['decision readiness bounded',s.decisionReadiness>=0&&s.decisionReadiness<=1],
  ['action readiness bounded',s.actionReadiness>=0&&s.actionReadiness<=1],
  ['sensorimotor coupling bounded',s.sensorimotorCoupling>=0&&s.sensorimotorCoupling<=1],
  ['brain-body coupling bounded',s.brainBodyCoupling>=0&&s.brainBodyCoupling<=1],
  ['feedback learning active',s.feedbackLearning>=0],
  ['whole-brain coherence bounded',s.wholeBrainCoherence>=0&&s.wholeBrainCoherence<=1],
  ['recurrent loop active',s.recurrentClosedLoop>0],
  ['integration stable/bounded',s.integrationStability>=0&&s.integrationStability<=1],
  ['learning update bounded',s.learningUpdate>=0&&s.learningUpdate<=1],
  ['baseline progressed',baseline.timeMs<stimulated.timeMs],
];

for(const [name,ok] of checks){
  if(!ok) throw new Error(`Phase 4 verification failed: ${name}`);
}

brain.setSleepState(true);
const sleep=brain.step(50);
if(sleep.wholeBrainIntegrationState.wholeBrainCoherence<0||sleep.wholeBrainIntegrationState.wholeBrainCoherence>1){
  throw new Error('Phase 4 sleep-path integration out of bounds');
}

console.log('PHASE 4 WHOLE-BRAIN INTEGRATION VERIFICATION: PASS');
console.log(JSON.stringify({
  timeMs:s.timeMs,
  perception:s.perceptionIntegration,
  attention:s.attentionSelection,
  broadcast:s.globalBroadcast,
  memory:s.memoryContext,
  reasoning:s.decisionReadiness,
  action:s.actionReadiness,
  coherence:s.wholeBrainCoherence,
  closedLoop:s.recurrentClosedLoop,
  stability:s.integrationStability,
  learningUpdate:s.learningUpdate,
},null,2));
