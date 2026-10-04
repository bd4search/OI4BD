import { NeuralCircuit133to136 } from '../NeuralCircuit133to136';
import { OrganicBrain } from '../OrganicBrain';

const assert=(x:boolean,m:string)=>{if(!x)throw new Error(m);};
const bounded=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;

const circuit=new NeuralCircuit133to136();
let state=circuit.step(.5,new Map(),{
  observedBehavior:.75,observedEmotion:.65,observedOutcome:.8,identityCue:.7,
  socialNovelty:.8,observedAction:.72,socialFeedback:.8,socialReward:.75,
  observedReliability:.82,reciprocity:.78,betrayalError:.08,inhibition:.25,
  languageExposure:.8,conversationSalience:.7,socialCue:.75,turnCoherence:.85
});
for(let i=0;i<700;i++){
  state=circuit.step(.5,new Map(),{
    observedBehavior:i%17===0?.85:.62,
    observedEmotion:i%19===0?.8:.55,
    observedOutcome:i%23===0?.9:.7,
    identityCue:.72,
    socialNovelty:i%29===0?.9:.45,
    observedAction:i%13===0?.82:.6,
    socialFeedback:.78,socialReward:i%31===0?.85:.65,
    observedReliability:i%37===0?.35:.82,
    reciprocity:i%11===0?.85:.72,
    betrayalError:i%37===0?.7:.08,
    inhibition:.25,
    languageExposure:.75,conversationSalience:.7,socialCue:.7,turnCoherence:.82
  });
}
for(const [group,obj] of Object.entries({
 perception:state.socialPerception,
 imitation:state.socialPredictionImitation,
 relationship:state.socialTrustRelationship,
 memory:state.socialMemoryConsolidation
}))for(const [name,value] of Object.entries(obj))if(name!=='timeMs')assert(bounded(value as number),`Phase 133-136 ${group}.${name} out of bounds`);

assert(state.socialPerception.agentSalience>.2,'Social agent salience did not emerge');
assert(state.socialPerception.intentionInference>.2,'Social intention inference did not emerge');
assert(state.socialPredictionImitation.socialLearningSignal>.2,'Social learning signal did not emerge');
assert(state.socialPredictionImitation.observationalLearning>.2,'Observational learning did not emerge');
assert(state.socialTrustRelationship.trustFormation>.2,'Trust formation did not emerge');
assert(state.socialTrustRelationship.reliabilityEstimate>.2,'Reliability estimate did not emerge');
console.log('SOCIAL_DIAGNOSTIC',JSON.stringify({agentSalience:state.socialPerception.agentSalience,behavioralPrediction:state.socialPerception.behavioralPrediction,intentionInference:state.socialPerception.intentionInference,modelUpdating:state.socialPredictionImitation.modelUpdating,personModelStrength:state.socialMemoryConsolidation.personModelStrength}));
assert(state.socialMemoryConsolidation.personModelStrength>.2,'Person model did not emerge');
assert(state.socialMemoryConsolidation.relationshipMemory>.2,'Relationship memory did not emerge');
assert(state.socialMemoryConsolidation.normLearning>.2,'Social norm learning did not emerge');

circuit.reset();
const reset=circuit.step(.1);
assert(reset.socialPerception.timeMs<1&&reset.socialPredictionImitation.timeMs<1&&reset.socialTrustRelationship.timeMs<1&&reset.socialMemoryConsolidation.timeMs<1,'Phase 133-136 reset failed');
assert(reset.socialPerception.agentSalience<.1&&reset.socialTrustRelationship.trustFormation<.1&&reset.socialMemoryConsolidation.personModelStrength<.1,'Phase 133-136 state did not return to baseline');

const brain=new OrganicBrain();
const brainState=brain.step(.1,new Map(),0,.8);
assert('socialPerception' in brainState.cortexState,'OrganicBrain social perception integration missing');
assert('socialPredictionImitation' in brainState.cortexState,'OrganicBrain social prediction integration missing');
assert('socialTrustRelationship' in brainState.cortexState,'OrganicBrain social relationship integration missing');
assert('socialMemoryConsolidation' in brainState.cortexState,'OrganicBrain social memory integration missing');

brain.reset();
const postReset=brain.step(.1);
assert(postReset.cortexState.socialPerception.timeMs<1&&postReset.cortexState.socialMemoryConsolidation.timeMs<1,'OrganicBrain social reset failed');

console.log('Phase 133-136 verification: PASS');
console.log(JSON.stringify({
  agentSalience:state.socialPerception.agentSalience,
  socialLearningSignal:state.socialPredictionImitation.socialLearningSignal,
  trustFormation:state.socialTrustRelationship.trustFormation,
  personModelStrength:state.socialMemoryConsolidation.personModelStrength,
  relationshipMemory:state.socialMemoryConsolidation.relationshipMemory,
  normLearning:state.socialMemoryConsolidation.normLearning
},null,2));
