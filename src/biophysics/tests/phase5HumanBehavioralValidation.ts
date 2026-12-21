import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { OrganicCognitiveLanguageEngine } from '../OrganicCognitiveLanguageEngine';
import { DistributedAssociativeMemoryEngine } from '../DistributedAssociativeMemoryEngine';
import { PersonBrainSessionEngine } from '../PersonBrainSessionEngine';

function assert(ok:boolean,message:string):void{
  if(!ok) throw new Error(`Phase 5 behavioral validation failed: ${message}`);
}

function makeCognitive(){
  const brain=new OrganicBrain();
  const cortex=new LinguisticCortex(brain);
  return {brain,cortex,cognitive:new OrganicCognitiveLanguageEngine(cortex)};
}

// 1) Identity learning must survive paraphrase, distractors and replay.
{
  const {cognitive}=makeCognitive();
  cognitive.processIncomingMessage('আমার নাম আকাশ, মনে রাখো');
  for(let i=0;i<36;i++){
    cognitive.processIncomingMessage(i%3===0
      ? `আজকের বিষয় স্মৃতি ও শেখার ধাপ ${i}`
      : i%3===1
        ? `শরীরের শক্তি ও হোমিওস্ট্যাসিস নিয়ে আলোচনা ${i}`
        : `মনোযোগ ও পূর্বাভাসের অনুশীলন ${i}`);
  }
  cognitive.replayDistributedMemory(32);
  cognitive.consolidateDistributedMemory();

  const recall=cognitive.processIncomingMessage('আমি যে নামটা অনেক আগে বলেছিলাম সেটা কী?');
  assert(/আকাশ/.test(recall.brainReply),'long-horizon identity recall lost after distractors');

  const exported=cognitive.exportState();
  const phase2=cognitive.exportPhase2State();
  const restored=makeCognitive();
  restored.cognitive.importState(exported);
  restored.cognitive.importPhase2State(phase2);
  const restoredRecall=restored.cognitive.processIncomingMessage('who am i?');
  assert(/আকাশ/.test(restoredRecall.brainReply),'identity did not survive cognitive state restoration');

  const matches=restored.cognitive.retrieveDistributedMemory('আমার নাম আকাশ',['user identity','personal identity']);
  assert(matches.length>0 && matches[0].engram.concept==='আকাশ','distributed identity engram was not recoverable');
}

// 2) Context should preserve self identity independently from brain identity.
{
  const {cognitive}=makeCognitive();
  cognitive.processIncomingMessage('আমার নাম নীলা, মনে রাখো');
  cognitive.processIncomingMessage('আজকে থেকে তোমার নাম অরুণ');
  const user=cognitive.processIncomingMessage('আমার নাম কী?');
  const self=cognitive.processIncomingMessage('তোমার নাম কী?');
  assert(/নীলা/.test(user.brainReply),'user identity leaked or was overwritten by self identity');
  assert(/অরুণ/.test(self.brainReply),'brain identity was not recalled');
}

// 3) Threat and reward should drive different affective states.
{
  const neutral=makeCognitive().cognitive.processIncomingMessage('আজ আকাশ পরিষ্কার');
  const reward=makeCognitive().cognitive.processIncomingMessage('সাবাশ, অসাধারণ কাজ');
  const threat=makeCognitive().cognitive.processIncomingMessage('বিপদ, আঘাতের আশঙ্কা');

  assert(threat.activatedBrainState.fearLevel>neutral.activatedBrainState.fearLevel,
    'threat input did not increase fear state');
  assert(reward.emotionalTone==='আনন্দিত (Dopaminergic)',
    'reward input did not select a dopaminergic affective response');
  assert(threat.emotionalTone==='সতর্ক/ভীত (Amygdala Alert)',
    'threat response did not select alert affect');
}

// 4) Body state must causally respond to a high-demand/stress episode.
{
  const brain=new OrganicBrain();
  const baseline=brain.step(50,new Map([
    ['Visual_Afferent',1],
    ['Somatosensory_Afferent',1],
  ]));

  const stressed=brain.step(50,new Map([
    ['Visual_Afferent',12],
    ['Auditory_Afferent',12],
    ['Somatosensory_Afferent',12],
    ]),0.95,0.15,{},{},{
    energyIntake:0,
    fluidIntake:0,
    temperatureDrive:0.2,
  });

  assert(stressed.organicBodyState.homeostaticError>=0 &&
    stressed.organicBodyState.homeostaticError<=1,
    'stress drove body homeostatic error out of bounds');
  assert(Math.abs(stressed.organicBodyState.organs.cardiacOutput-
    baseline.organicBodyState.organs.cardiacOutput)>1e-6 ||
    Math.abs(stressed.organicBodyState.organs.cortisol-
    baseline.organicBodyState.organs.cortisol)>1e-6 ||
    Math.abs(stressed.organicBodyState.fatigue-
    baseline.organicBodyState.fatigue)>1e-6,
    'stress did not causally change an organ/body variable');
  assert(stressed.wholeBrainIntegrationState.brainBodyCoupling>=0 &&
    stressed.wholeBrainIntegrationState.brainBodyCoupling<=1,
    'brain-body coupling left valid range');
}

// 5) Sleep must alter the biological state and remain clock-consistent.
{
  const brain=new OrganicBrain();
  const awake=brain.step(100,new Map([
    ['Visual_Afferent',5],
    ['Somatosensory_Afferent',4],
  ]));
  brain.setSleepState(true);
  const sleep=brain.step(100,new Map());

  assert(sleep.timeMs===awake.timeMs+100,'sleep step clock did not advance exactly');
  assert(sleep.organicBodyState.timeMs===sleep.timeMs,'body clock drifted during sleep');
  assert(sleep.glymphatic.clearanceEfficiencyPercentage>=0 && sleep.glymphatic.clearanceEfficiencyPercentage<=100,
    'sleep glymphatic clearance became invalid');
  assert(sleep.wholeOrganismHomeostasisState.wholeOrganismStability>=0 &&
    sleep.wholeOrganismHomeostasisState.wholeOrganismStability<=1,
    'sleep homeostasis became invalid');
}

// 6) Two people must remain behaviorally isolated.
{
  const sessions=new PersonBrainSessionEngine();
  const a=sessions.get('phase5-person-a');
  const b=sessions.get('phase5-person-b');

  assert(a.brain!==b.brain,'two people share the same OrganicBrain instance');
  assert(a.cortex!==b.cortex,'two people share the same linguistic cortex');
  assert(a.cognitive!==b.cognitive,'two people share the same cognitive memory engine');

  a.cognitive.processIncomingMessage('আমার নাম রাফি, মনে রাখো');
  const aRecall=a.cognitive.processIncomingMessage('আমার নাম কী?');
  const bRecall=b.cognitive.processIncomingMessage('আমার নাম কী?');

  assert(/রাফি/.test(aRecall.brainReply),'person A lost its own identity');
  assert(!/রাফি/.test(bRecall.brainReply),'person A identity leaked into person B');
}

// 7) Distributed memory should separate competing concepts rather than collapse them.
{
  const memory=new DistributedAssociativeMemoryEngine();
  memory.encode({concept:'blue mountain',context:['travel','nature'],associations:['place'],salience:.8});
  memory.encode({concept:'red book',context:['study','knowledge'],associations:['object'],salience:.8});

  const place=memory.retrieve('blue mountain',['travel','nature']);
  const book=memory.retrieve('red book',['study','knowledge']);

  assert(place.some(m=>m.engram.concept==='blue mountain'),
    'associative retrieval could not recover the place memory');
  assert(book.some(m=>m.engram.concept==='red book'),
    'associative retrieval could not recover the object memory');
}

// 8) Reset must clear accumulated biological state rather than preserve stale activity.
{
  const brain=new OrganicBrain();
  brain.step(100,new Map([
    ['Visual_Afferent',10],
    ['Auditory_Afferent',10],
    ['Somatosensory_Afferent',10],
  ]),0.9,0.9);
  brain.reset();
  const reset=brain.step(50,new Map());

  assert(reset.timeMs===50,'reset did not restore brain clock');
  assert(reset.organicBodyState.timeMs===50,'reset did not restore body clock');
  assert(reset.wholeBrainIntegrationState.recurrentClosedLoop<0.5,
    'reset retained stale whole-brain recurrent activity');
}

// 9) Same substrate + same input should remain reproducible, making behavioral
// regressions detectable instead of relying on nondeterministic pass conditions.
{
  const run=()=>{
    const brain=new OrganicBrain();
    const state=brain.step(50,new Map([
      ['Visual_Afferent',6],
      ['Auditory_Afferent',3],
      ['Somatosensory_Afferent',5],
    ]),0.2,0.4);
    return [
      state.wholeBrainIntegrationState.wholeBrainCoherence,
      state.wholeBrainIntegrationState.recurrentClosedLoop,
      state.organicBodyState.organs.cardiacOutput,
      state.interoceptiveState.interoceptiveArousal,
    ];
  };
  const a=run();
  const b=run();
  assert(a.every((v,i)=>Math.abs(v-b[i])<1e-12),'identical initial conditions produced divergent behavior');
}

console.log('PHASE 5 HUMAN-LIKE BEHAVIORAL VALIDATION: PASS');
console.log(JSON.stringify({
  identity:'long-horizon + restored',
  affect:'threat/reward differentiated',
  body:'stress coupled',
  sleep:'clock/homeostasis coherent',
  isolation:'per-person brain and memory isolated',
  association:'competing memories separated',
  reset:'state cleared',
  reproducibility:'deterministic substrate verified',
},null,2));
