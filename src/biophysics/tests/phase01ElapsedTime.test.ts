import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CognitiveMemoryEngine} from '../CognitiveMemoryEngine';
import {LearningConsolidationEngine} from '../LearningConsolidationEngine';
import {MetacognitiveReasoningEngine} from '../MetacognitiveReasoningEngine';
import {WholeBrainIntegrationEngine} from '../WholeBrainIntegrationEngine';
import {WorkingMemoryDynamicsEngine} from '../WorkingMemoryDynamicsEngine';
import {UncertaintyConfidenceEngine} from '../UncertaintyConfidenceEngine';
import {SelfEvaluationLearningEngine} from '../SelfEvaluationLearningEngine';
import {ContinualLearningEngine} from '../ContinualLearningEngine';
import {CognitiveFlexibilityEngine} from '../CognitiveFlexibilityEngine';
import {ActiveLearningSelectionEngine} from '../ActiveLearningSelectionEngine';
import type {IntrinsicCuriosityState} from '../IntrinsicCuriosityEngine';
import type {UnifiedMemoryState} from '../UnifiedMemoryArchitectureEngine';
import type {ConversationKnowledgeAdaptationState} from '../ConversationKnowledgeAdaptationEngine';
import {VestibularProcessingEngine} from '../VestibularProcessingEngine';
import {GliaImmuneMyelinPlasticityEngine} from '../GliaImmuneMyelinPlasticityEngine';
import {HypothalamicPituitaryIntegrationEngine} from '../HypothalamicPituitaryIntegrationEngine';
import {SpeechMotorControlEngine} from '../SpeechMotorControlEngine';
import {VisualSensoryProcessingEngine} from '../VisualSensoryProcessingEngine';
import {Cochlea} from '../Cochlea';
import {OrganicBrain} from '../OrganicBrain';

const cognitive=new CognitiveMemoryEngine().snapshot();
const learning=new LearningConsolidationEngine().snapshot();
const reasoning=new MetacognitiveReasoningEngine().snapshot();
const curiosity:IntrinsicCuriosityState={timeMs:0,novelty:.4,uncertainty:.4,curiosityDrive:.4,informationValue:.4,attentionPriority:.4,explorationPressure:.4,intrinsicReward:.4,curiosityStability:.4};
const memory:UnifiedMemoryState={timeMs:0,episodic:.4,semantic:.4,working:.4,procedural:.4,emotional:.4,encodingGain:.4,retrievalGain:.4,crossMemoryCoherence:.4,unifiedMemoryStability:.4};
const adaptation:ConversationKnowledgeAdaptationState={timeMs:0,correctionSensitivity:.4,beliefRevision:.4,conceptUpdate:.4,conversationalSchema:.4,feedbackLearning:.4,sourceReliability:.4,transferToLongTerm:.4,adaptationStability:.4};
const cognitiveInput={dtMs:0,incomingInformation:.6,goalRelevance:.5,attention:.8,distractorLoad:.2,
 prefrontalMaintenance:.5,globalBroadcast:.4,recurrentAmplification:.5,novelty:.6,capacityPressure:.3,
 predictionError:.2,worldPredictionError:.3,memoryAccess:.4,actionOutcome:.5,confidenceEstimate:.7,
 errorAwareness:.2,policyAdaptation:.4,strategyMonitoring:.5,reward:.3};
function runner<I extends {dtMs:number},S>(engine:{step(i:I):S},input:I){return (dtMs:number)=>engine.step({...input,dtMs});}
const cases=[
 {name:'cognitive memory',make:()=>runner(new CognitiveMemoryEngine(),cognitiveInput)},
 {name:'learning consolidation',make:()=>runner(new LearningConsolidationEngine(),{dtMs:0,cognitive,sleepFraction:.2,attention:.7,novelty:.4,predictionError:.2,reward:.3,plasticity:.5,semanticSimilarity:.6,applicationSuccess:.5,workingMemoryStability:.4,curiosity,memory,adaptation})},
 {name:'reasoning',make:()=>runner(new MetacognitiveReasoningEngine(),{dtMs:0,cognitive,learning,predictionError:.2,attention:.7,workingMemoryStability:.5,curiosity:.4,goalClarity:.5,evidenceQuality:.6,contradictionSignal:.2,outcomeQuality:.5,riskTolerance:.5,actionCompetition:.3})},
 {name:'whole-brain integration',make:()=>runner(new WholeBrainIntegrationEngine(),{dtMs:0,sensoryDrive:.5,thalamicRelay:.5,corticalIntegration:.5,corticalCoherence:.5,hippocampalRecall:.3,amygdalaSalience:.3,dopamine:.3,arousal:.4,cognitive,learning,reasoning,motorPerformance:.4,motorGoal:.5,cerebellarCorrection:.2,bodyCoupling:.5,externalPredictionError:.2,executiveDrive:.5,actionSelection:.3})},
 {name:'working dynamics',make:()=>runner(new WorkingMemoryDynamicsEngine(),cognitiveInput)},
 {name:'uncertainty',make:()=>runner(new UncertaintyConfidenceEngine(),cognitiveInput)},
 {name:'self evaluation',make:()=>runner(new SelfEvaluationLearningEngine(),{...cognitiveInput,confidenceUpdating:.3,uncertainty:.4})},
 {name:'continual learning',make:()=>runner(new ContinualLearningEngine(),{dtMs:0,newLearningSignal:.5,existingMemoryStrength:.4,predictionError:.2,attention:.7,plasticityGate:.5,consolidationGain:.3,replayDrive:.3,taskSimilarity:.5,interferencePressure:.2})},
 {name:'cognitive flexibility',make:()=>runner(new CognitiveFlexibilityEngine(),{dtMs:0,setShifting:.4,goalStrength:.5,workingMemoryStability:.6,distractorLoad:.2,predictionError:.3,exploration:.4,attention:.7,actionCompetition:.3,learningGate:.5})},
 {name:'active selection',make:()=>runner(new ActiveLearningSelectionEngine(),{dtMs:0,curiosity,memory,adaptation,feedback:.4,confidence:.5})},
 {name:'vestibular',make:()=>runner(new VestibularProcessingEngine(),{dtMs:0,yaw:1,pitch:0,roll:0,linearAcceleration:.3,gravityReference:.5,visualMotion:.3,proprioception:.4,attentionGain:1,prediction:.5})},
 {name:'glial immune myelin',make:()=>runner(new GliaImmuneMyelinPlasticityEngine(),{dtMs:0,networkActivity:.3,synapticStability:.3,metabolicStress:.3,recoveryCapacity:.3,sleepDrive:.3})},
 {name:'pituitary',make:()=>runner(new HypothalamicPituitaryIntegrationEngine(),{dtMs:0,hypothalamicEndocrineDrive:.5,homeostaticError:.2,stressDrive:.2,energyAvailability:.8,glucoseAvailability:.7,sleepFraction:0,arousal:.3,osmolarityFraction:.5})},
 {name:'speech motor',make:()=>runner(new SpeechMotorControlEngine(),{dtMs:0,semanticActivation:.6,articulationPlanning:.5,auditoryDrive:.4,somatosensoryDrive:.3,motorReadiness:.7,cerebellarCorrection:.2,attention:.8,predictionGain:.4})},
 {name:'visual features',make:()=>runner(new VisualSensoryProcessingEngine(),{dtMs:0,luminance:1,contrast:1,motion:.5,colorContrast:.5,spatialDetail:.5})},
 {name:'cochlear scalar owner',make:()=>{const e=new Cochlea();return (dt:number)=>e.step(dt,1,1);}},
];
for(const {name,make} of cases){
 test(`${name}: zero and invalid time do not mutate warm state`,()=>{
  const run=make(),before=run(.7);
  assert.deepEqual(run(0),before);
  for(const dt of [-1,NaN,Infinity,-Infinity]){
   assert.throws(()=>run(dt));assert.deepEqual(run(0),before);
  }
 });
 test(`${name}: positive small intervals are not inflated`,()=>{
  const small=make()(.01),large=make()(.1);
  assert.notDeepEqual(small,large);
  if('timeMs' in small)assert.equal(small.timeMs,.01);
 });
}

test('new cognitive owner and nested clocks start at true zero, not constructor-time steps',()=>{
 const e=new CognitiveMemoryEngine(),state=e.snapshot();
 assert.equal(state.timeMs,0);assert.equal(state.confidence.timeMs,0);assert.equal(state.selfEvaluation.timeMs,0);
 for(let i=0;i<10;i++)e.step({...cognitiveInput,dtMs:.01});
 const after=e.snapshot();for(const t of [after.timeMs,after.confidence.timeMs,after.selfEvaluation.timeMs])assert.ok(Math.abs(t-.1)<1e-12);
 const before=e.snapshot();e.step({...cognitiveInput,dtMs:0,reward:1,novelty:1});assert.deepEqual(e.snapshot(),before);
});

test('linear constant-target controls match elapsed-time analytical solutions',()=>{
 const controls=[
  {index:10,field:'semicircularCanalDrive',target:1/3,tau:55},
  {index:11,field:'astrocyteSupport',target:.625,tau:320},
  {index:12,field:'crhDrive',target:.276,tau:180},
  {index:13,field:'phonologicalMotorPlan',target:.555,tau:70},
 ];
 for(const {index,field,target,tau} of controls){
  const coarse=cases[index].make(),fine=cases[index].make();
  const read=(s:object)=>Number((s as Record<string,unknown>)[field]);
  const expected=target*(-Math.expm1(-20/tau));
  assert.ok(Math.abs(read(coarse(20))-expected)<1e-13,field);
  let state=fine(.1);for(let i=1;i<200;i++)state=fine(.1);
  assert.ok(Math.abs(read(state)-expected)<1e-12,field);
 }
});

test('visual features preserve every state field under constant and piecewise subdivision',()=>{
 const a=new VisualSensoryProcessingEngine(),b=new VisualSensoryProcessingEngine();
 const close=()=>{for(const k of Object.keys(a.getState()) as (keyof ReturnType<typeof a.getState>)[])assert.ok(Math.abs(a.getState()[k]-b.getState()[k])<1e-12,k);};
 for(const [ms,light,feedback] of [[20,1,0],[7,.2,.3],[53,.8,.1]]){
  const i={dtMs:ms,luminance:light,contrast:.8,motion:.4,colorContrast:.3,spatialDetail:.6,corticalFeedback:feedback};
  a.step(i);for(let t=0;t<ms*10;t++)b.step({...i,dtMs:.1});close();
 }
 const oracle=new VisualSensoryProcessingEngine().step({dtMs:20,luminance:1,contrast:1,motion:.5,colorContrast:.5,spatialDetail:.5});
 assert.ok(Math.abs(oracle.v1FeatureDrive-(.5920833333333334)*(1-Math.exp(-1)))<1e-14);
});

test('expanded report reads true cognitive, regional and oscillator clocks and exposes omitted groups',()=>{
 const b=new OrganicBrain();assert.ok(Object.values(b.getOwnedClockReport().clocksMs).every(t=>t===0));
 for(const dt of [.01,.02,.07])b.step(dt);
 const report=b.getOwnedClockReport();assert.equal(report.aligned,true);
 for(const t of Object.values(report.clocksMs))assert.ok(Math.abs(t-.1)<1e-9);
 assert.ok(report.coverage.includedOwnerIds.includes('cognition:memory'));
 assert.ok(report.coverage.unverifiedOwnerGroups.length>0);assert.equal(report.allOwnersAudited,false);
 b.getCognitiveMemory().step({...cognitiveInput,dtMs:.01});
 assert.deepEqual(b.getOwnedClockReport().mismatchedOwners.sort(),['cognition:memory','cognition:self-evaluation','cognition:uncertainty']);
 // Selected body recovery must not pretend to restore unrelated cognition.
 assert.doesNotThrow(()=>b.exportBodyLoopCheckpoint());
 report.coverage.includedOwnerIds.length=0;assert.ok(b.getOwnedClockReport().coverage.includedOwnerIds.length>0);
});

test('owner clocks reject overflow without changing valid state',()=>{
 const e=new CognitiveMemoryEngine();e.step({...cognitiveInput,dtMs:Number.MAX_VALUE});
 const before=e.snapshot();assert.throws(()=>e.step({...cognitiveInput,dtMs:Number.MAX_VALUE}));assert.deepEqual(e.snapshot(),before);
});
