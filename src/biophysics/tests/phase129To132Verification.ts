import { NeuralCircuit129to132 } from '../NeuralCircuit129to132';
import { OrganicBrain } from '../OrganicBrain';

const assert=(condition:boolean,message:string)=>{if(!condition)throw new Error(message);};
const bounded=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;

const circuit=new NeuralCircuit129to132();
let state=circuit.step(0.5,new Map(),{
  predictionError:0.65,curiosityNovelty:0.8,uncertainty:0.75,learningProgress:0.25,
  explorationFeedback:0.7,sourceConfidence:0.7,activeAttention:0.35,
  languageExposure:0.8,languageFeedback:0.65,conversationSalience:0.8,socialCue:0.65,turnCoherence:0.8
});
for(let i=0;i<600;i++){
  state=circuit.step(0.5,new Map(),{
    predictionError:i%11===0?0.8:0.35,
    curiosityNovelty:i%17===0?0.9:0.45,
    uncertainty:i%13===0?0.85:0.45,
    learningProgress:i%19===0?0.2:0.55,
    explorationFeedback:i%23===0?0.9:0.65,
    sourceConfidence:0.78,activeAttention:i%29===0?0.25:0.55,
    languageExposure:0.75,languageFeedback:0.55,conversationSalience:0.75,
    socialCue:0.65,turnCoherence:0.82
  });
}
for(const [name,value] of Object.entries(state.intrinsicCuriosity))if(name!=='timeMs')assert(bounded(value as number),`Phase 129-132 curiosity ${name} out of bounds`);
for(const [name,value] of Object.entries(state.activeLearningSelection))if(name!=='timeMs')assert(bounded(value as number),`Phase 129-132 active ${name} out of bounds`);
for(const [name,value] of Object.entries(state.curiosityMemoryCoupling))if(name!=='timeMs')assert(bounded(value as number),`Phase 129-132 coupling ${name} out of bounds`);
assert(state.intrinsicCuriosity.curiosityDrive>0.2,'Intrinsic curiosity did not emerge');
assert(state.intrinsicCuriosity.intrinsicReward>0.2,'Intrinsic reward did not emerge');
assert(state.activeLearningSelection.samplePriority>0.2,'Active sample priority did not emerge');
assert(state.activeLearningSelection.explorationSelection>0.2,'Exploration selection did not emerge');
assert(state.curiosityMemoryCoupling.curiosityEncoding>0.2,'Curiosity did not reach memory encoding');
assert(state.curiosityMemoryCoupling.schemaExpansion>0.2,'Curiosity-driven schema expansion did not emerge');
assert(state.curiosityMemoryCoupling.adaptiveKnowledgeGain>0.2,'Adaptive knowledge gain did not emerge');

circuit.reset();
const reset=circuit.step(0.1);
assert(reset.intrinsicCuriosity.timeMs<1&&reset.activeLearningSelection.timeMs<1&&reset.curiosityMemoryCoupling.timeMs<1,'Phase 129-132 reset failed');
assert(reset.intrinsicCuriosity.curiosityDrive<0.1&&reset.activeLearningSelection.samplePriority<0.1&&reset.curiosityMemoryCoupling.curiosityEncoding<0.1,'Phase 129-132 state did not return to baseline');

const brain=new OrganicBrain();
const brainState=brain.step(0.1,new Map(),0,0.8);
assert('intrinsicCuriosity' in brainState.cortexState,'OrganicBrain is not exposing Phase 129-132 curiosity state');
assert('activeLearningSelection' in brainState.cortexState,'OrganicBrain is not exposing Phase 129-132 active-learning state');
assert('curiosityMemoryCoupling' in brainState.cortexState,'OrganicBrain is not exposing Phase 129-132 memory-coupling state');
brain.reset();
const postReset=brain.step(0.1);
assert(postReset.cortexState.intrinsicCuriosity.timeMs<1,'OrganicBrain curiosity reset failed');
assert(postReset.cortexState.activeLearningSelection.timeMs<1,'OrganicBrain active-learning reset failed');
assert(postReset.cortexState.curiosityMemoryCoupling.timeMs<1,'OrganicBrain curiosity-memory reset failed');

console.log('Phase 129-132 verification: PASS');
console.log(JSON.stringify({
 curiosityDrive:state.intrinsicCuriosity.curiosityDrive,
 intrinsicReward:state.intrinsicCuriosity.intrinsicReward,
 samplePriority:state.activeLearningSelection.samplePriority,
 explorationSelection:state.activeLearningSelection.explorationSelection,
 curiosityEncoding:state.curiosityMemoryCoupling.curiosityEncoding,
 schemaExpansion:state.curiosityMemoryCoupling.schemaExpansion,
 adaptiveKnowledgeGain:state.curiosityMemoryCoupling.adaptiveKnowledgeGain
},null,2));
