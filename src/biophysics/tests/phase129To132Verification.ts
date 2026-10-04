import { NeuralCircuit129to132 } from '../NeuralCircuit129to132';
import { OrganicBrain } from '../OrganicBrain';

const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};
const finite=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;

const circuit=new NeuralCircuit129to132();
let state=circuit.step(0.5,new Map(),{
 curiosityNovelty:0.85,uncertainty:0.8,learningProgress:0.2,priorKnowledge:0.25,
 feedbackQuality:0.85,sourceConfidence:0.9,cognitiveLoad:0.2,activeGoalRelevance:0.8,
 predictionError:0.75,languageExposure:0.8,conversationSalience:0.8,socialCue:0.75,turnCoherence:0.85
});
for(let i=0;i<700;i++){
 state=circuit.step(0.5,new Map(),{
  curiosityNovelty:i%17===0?0.9:0.65,
  uncertainty:i%11===0?0.85:0.55,
  learningProgress:i%23===0?0.25:0.45,
  priorKnowledge:i%29===0?0.2:0.35,
  feedbackQuality:0.8,sourceConfidence:0.9,cognitiveLoad:i%19===0?0.45:0.2,
  activeGoalRelevance:0.8,predictionError:i%13===0?0.8:0.45,
  languageExposure:0.8,languageFeedback:0.65,conversationSalience:0.8,socialCue:0.75,turnCoherence:0.85
 });
}
for(const [group,obj] of Object.entries({
 curiosity:state.intrinsicCuriosity,information:state.informationGain,
 active:state.activeLearning,integration:state.intrinsicLearningIntegration
 })){
 for(const [name,value] of Object.entries(obj)) if(name!=='timeMs') assert(finite(value as number),`Phase 129-132 ${group}.${name} out of bounds`);
}
assert(state.intrinsicCuriosity.curiosityDrive>0.2,'Curiosity drive did not emerge');
assert(state.intrinsicCuriosity.intrinsicReward>0.2,'Intrinsic reward did not emerge');
assert(state.informationGain.informationGain>0.2,'Information gain did not emerge');
assert(state.informationGain.knowledgeGap>0.2,'Knowledge gap did not emerge');
assert(state.activeLearning.explorationSelection>0.2,'Exploration selection did not emerge');
assert(state.activeLearning.learningEfficiency>0.2,'Active learning efficiency did not emerge');
assert(state.intrinsicLearningIntegration.curiosityMemoryCoupling>0.2,'Curiosity-memory coupling did not emerge');
assert(state.intrinsicLearningIntegration.longTermKnowledgeGrowth>0.2,'Long-term knowledge growth did not emerge');

circuit.reset();
const reset=circuit.step(0.1);
assert(reset.intrinsicCuriosity.timeMs<1,'Curiosity reset failed');
assert(reset.informationGain.timeMs<1,'Information gain reset failed');
assert(reset.activeLearning.timeMs<1,'Active learning reset failed');
assert(reset.intrinsicLearningIntegration.timeMs<1,'Intrinsic integration reset failed');

const brain=new OrganicBrain();
const brainState=brain.step(0.1);
assert('intrinsicCuriosity' in brainState.cortexState,'OrganicBrain does not expose Phase 129-132 curiosity state');
assert('informationGain' in brainState.cortexState,'OrganicBrain does not expose Phase 129-132 information state');
assert('activeLearning' in brainState.cortexState,'OrganicBrain does not expose Phase 129-132 active learning state');
assert('intrinsicLearningIntegration' in brainState.cortexState,'OrganicBrain does not expose Phase 129-132 integration state');
brain.reset();
const postReset=brain.step(0.1);
assert(postReset.cortexState.intrinsicCuriosity.timeMs<1,'OrganicBrain curiosity reset failed');
assert(postReset.cortexState.informationGain.timeMs<1,'OrganicBrain information reset failed');

console.log('Phase 129-132 verification: PASS');
console.log(JSON.stringify({
 curiosityDrive:state.intrinsicCuriosity.curiosityDrive,
 informationGain:state.informationGain.informationGain,
 explorationSelection:state.activeLearning.explorationSelection,
 knowledgeGrowth:state.intrinsicLearningIntegration.longTermKnowledgeGrowth
 },null,2));
