import { WholeBrainIntegrationLayer2Runtime } from '../WholeBrainIntegrationLayer2Runtime';

const c=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;
const sensory=new Map([['Visual_Afferent',7],['Auditory_Afferent',6],['Somatosensory_Afferent',5]]);
const run=(socialCue:number,languageCue:number,threat:number)=>{
  const runtime=new WholeBrainIntegrationLayer2Runtime();
  let state=runtime.step(20,sensory,threat,0.8,{socialCue,languageCue,outcome:0.6});
  for(let i=0;i<12;i++) state=runtime.step(20,sensory,threat,0.8,{socialCue,languageCue,outcome:0.6});
  return state;
};

const normal=run(0.7,0.8,0.15);
const quiet=run(0.05,0.05,0.01);
const x=normal.wholeBrainIntegrationLayer2State;
const q=quiet.wholeBrainIntegrationLayer2State;

const bounded=[
  ['language-social coupling',c(x.languageSocialCoupling)],
  ['predictive-executive coupling',c(x.predictiveExecutiveCoupling)],
  ['memory-language coupling',c(x.memoryLanguageCoupling)],
  ['social-emotion coupling',c(x.socialEmotionCoupling)],
  ['executive-action coupling',c(x.executiveActionCoupling)],
  ['language prediction alignment',c(x.languagePredictionAlignment)],
  ['social prediction alignment',c(x.socialPredictionAlignment)],
  ['cross-domain coherence',c(x.crossDomainCoherence)],
  ['recurrent cross-domain loop',c(x.recurrentCrossDomainLoop)],
  ['integration gain',c(x.integrationGain)],
  ['time progressed',x.timeMs>0],
];
for(const [name,ok] of bounded) if(!ok) throw new Error(`Phase 4 layer 2 check failed: ${name}`);

const changed =
  Math.abs(x.languageSocialCoupling-q.languageSocialCoupling) > 1e-4 ||
  Math.abs(x.predictiveExecutiveCoupling-q.predictiveExecutiveCoupling) > 1e-4 ||
  Math.abs(x.socialEmotionCoupling-q.socialEmotionCoupling) > 1e-4 ||
  Math.abs(x.integrationGain-q.integrationGain) > 1e-4;
if(!changed) throw new Error('Phase 4 layer 2 sensitivity check failed: input perturbation produced no change');

const resetRuntime=new WholeBrainIntegrationLayer2Runtime();
resetRuntime.step(20,sensory,0.15,0.8,{socialCue:0.7,languageCue:0.8,outcome:0.6});
resetRuntime.reset();
const resetState=resetRuntime.step(20,new Map(),0,0,{});
if(resetState.wholeBrainIntegrationLayer2State.timeMs!==20) throw new Error('Phase 4 layer 2 reset check failed');

console.log('PHASE 4 WHOLE-BRAIN INTEGRATION LAYER 2 VERIFICATION: PASS');
