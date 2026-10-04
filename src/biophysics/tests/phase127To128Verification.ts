import { NeuralCircuit127to128 } from '../NeuralCircuit127to128';
import { OrganicBrain } from '../OrganicBrain';

const assert=(condition:boolean,message:string)=>{if(!condition)throw new Error(message);};
const finite=(x:number)=>Number.isFinite(x) && x>=0 && x<=1;

const circuit=new NeuralCircuit127to128();
let state=circuit.step(0.5,new Map(),{
  turnBoundary:0.5,topicShift:0.05,correctionSignal:0.35,userFeedback:0.75,referenceCue:0.6,
  conversationNovelty:0.4,sourceConfidence:0.85,languageExposure:0.7,conversationSalience:0.8,socialCue:0.7,turnCoherence:0.85
});
for(let i=0;i<600;i++){
  state=circuit.step(0.5,new Map(),{
    turnBoundary:i%8===0?1:0,topicShift:i%24===0?0.55:0.05,
    correctionSignal:i%13===0?0.8:0.25,userFeedback:i%17===0?0.9:0.7,
    referenceCue:0.65,conversationNovelty:i%19===0?0.8:0.3,sourceConfidence:0.85,
    languageExposure:0.75,languageFeedback:0.55,conversationSalience:0.8,socialCue:0.7,turnCoherence:0.82
  });
}
for(const [name,value] of Object.entries(state.continuousConversationContext)) if(name!=='timeMs') assert(finite(value as number),`Phase 127-128 context ${name} out of bounds`);
for(const [name,value] of Object.entries(state.conversationKnowledgeAdaptation)) if(name!=='timeMs') assert(finite(value as number),`Phase 127-128 adaptation ${name} out of bounds`);
assert(state.continuousConversationContext.contextPersistence>0.2,'Continuous context persistence did not emerge');
assert(state.continuousConversationContext.referenceResolution>0.2,'Reference resolution did not emerge');
assert(state.continuousConversationContext.contextStability>0.2,'Conversation context stability did not emerge');
assert(state.conversationKnowledgeAdaptation.conceptUpdate>0.2,'Concept adaptation did not emerge');
assert(state.conversationKnowledgeAdaptation.beliefRevision>0.2,'Belief revision did not emerge');
assert(state.conversationKnowledgeAdaptation.transferToLongTerm>0.2,'Long-term transfer did not emerge');

circuit.reset();
const resetState=circuit.step(0.1);
assert(resetState.continuousConversationContext.timeMs<1,'Context engine did not reset');
assert(resetState.conversationKnowledgeAdaptation.timeMs<1,'Adaptation engine did not reset');
assert(resetState.continuousConversationContext.contextPersistence<0.1,'Context state did not return to baseline');
assert(resetState.conversationKnowledgeAdaptation.conceptUpdate<0.1,'Adaptation state did not return to baseline');

const brain=new OrganicBrain();
const brainState=brain.step(0.1,new Map(),0,0.8);
assert('continuousConversationContext' in brainState.cortexState,'OrganicBrain is not exposing Phase 127-128 context state');
assert('conversationKnowledgeAdaptation' in brainState.cortexState,'OrganicBrain is not exposing Phase 127-128 adaptation state');
brain.reset();
const postReset=brain.step(0.1);
assert(postReset.cortexState.continuousConversationContext.timeMs<1,'OrganicBrain Phase 127-128 context reset failed');
assert(postReset.cortexState.conversationKnowledgeAdaptation.timeMs<1,'OrganicBrain Phase 127-128 adaptation reset failed');

console.log('Phase 127-128 verification: PASS');
console.log(JSON.stringify({
  contextStability:state.continuousConversationContext.contextStability,
  referenceResolution:state.continuousConversationContext.referenceResolution,
  beliefRevision:state.conversationKnowledgeAdaptation.beliefRevision,
  conceptUpdate:state.conversationKnowledgeAdaptation.conceptUpdate,
  transferToLongTerm:state.conversationKnowledgeAdaptation.transferToLongTerm
},null,2));
