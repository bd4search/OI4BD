import { NeuralCircuit185to188 } from '../NeuralCircuit185to188';
import { OrganicBrain } from '../OrganicBrain';

const assert=(x:boolean,m:string)=>{if(!x)throw new Error(m)};
const bounded=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;

const input={
  selfModelAttention:.82,
  selfPredictionFeedback:.75,
  metacognitiveAttention:.8,
  metacognitiveFeedback:.7,
  repetition:.65,
  rewardSignal:.72,
  delayedReward:.7,
  executiveAttention:.82,
  taskDemand:.58,
  externalWorld:{visual:.72,auditory:.58,tactile:.35,vestibular:.25,olfactory:.18,gustatory:.15,nociceptive:.03,novelty:.38,threat:.08,actionImpact:.42},
  organicBody:{activity:.3,stress:.12,energyIntake:.72,fluidIntake:.72,respiratoryDrive:.2,metabolicDemand:.25,temperatureDrive:.08,autonomicOutput:.38}
};

const circuit=new NeuralCircuit185to188();
let state=circuit.step(.5,new Map(),input);
for(let i=0;i<1200;i++){
 state=circuit.step(.5,new Map(),{
   ...input,
   taskDemand:i%61===0?.88:.58,
   rewardSignal:i%53===0?.86:.72,
   selfModelAttention:i%47===0?.92:.82,
   selfPredictionFeedback:i%43===0?.88:.75,
   externalWorld:{...input.externalWorld,
     novelty:i%41===0?.72:.38,
     actionImpact:i%37===0?.78:.42,
     threat:i%71===0?.3:.08
   },
   organicBody:{...input.organicBody,stress:i%67===0?.3:.12}
 });
}

const groups:any={
 internal:state.internalSelfState,
 capability:state.selfCapabilityAgency,
 distinction:state.selfPredictionDistinction,
 integration:state.selfModelIntegration
};
for(const [g,o] of Object.entries(groups)){
 for(const [k,v] of Object.entries(o as any)){
  if(k!=='timeMs')assert(bounded(v as number),`${g}.${k} out of bounds`);
 }
}

assert(state.internalSelfState.selfStateRepresentation>.03,'Internal self-state representation did not emerge');
assert(state.internalSelfState.bodyStateAwareness>.03,'Body-state self awareness did not emerge');
assert(state.internalSelfState.selfContinuity>.03,'Self continuity did not emerge');
assert(state.selfCapabilityAgency.capabilityEstimate>.03,'Capability estimate did not emerge');
assert(state.selfCapabilityAgency.limitationEstimate>.03,'Limitation estimate did not emerge');
assert(state.selfCapabilityAgency.agencyEstimate>.03,'Agency estimate did not emerge');
assert(state.selfCapabilityAgency.actionOwnership>.03,'Action ownership did not emerge');
assert(state.selfPredictionDistinction.selfPrediction>.03,'Self prediction did not emerge');
assert(state.selfPredictionDistinction.selfWorldDistinction>.03,'Self/world distinction did not emerge');
assert(state.selfPredictionDistinction.selfAttribution>.03,'Self attribution did not emerge');
assert(state.selfPredictionDistinction.worldAttribution>.03,'World attribution did not emerge');
assert(state.selfModelIntegration.selfModelIntegration>.03,'Self-model integration did not emerge');
assert(state.selfModelIntegration.selfModelStability>.03,'Self-model stability did not emerge');
assert(state.selfModelIntegration.agencyIntegration>.03,'Agency integration did not emerge');
assert(state.selfModelIntegration.capabilityLimitationBalance>.03,'Capability/limitation balance did not emerge');
assert(state.selfModelIntegration.selfPredictionConsistency>.03,'Self prediction consistency did not emerge');
assert(state.selfModelIntegration.selfModelLoopIntegrity>.03,'Self-model loop integrity did not emerge');

circuit.reset();
const reset=circuit.step(.1);
assert(reset.internalSelfState.timeMs<1&&reset.selfCapabilityAgency.timeMs<1&&reset.selfPredictionDistinction.timeMs<1&&reset.selfModelIntegration.timeMs<1,'Phase 185-188 circuit reset failed');

const brain=new OrganicBrain();
let bs=brain.step(.1,new Map(),0,.8,{}, {}, {},input.externalWorld,input);
for(let i=0;i<1800;i++)bs=brain.step(.1,new Map(),0,.8,{}, input.organicBody, input.externalWorld, input);
const cortex:any=bs.cortexState;
assert('internalSelfState' in cortex,'OrganicBrain internal self-state integration missing');
assert('selfCapabilityAgency' in cortex,'OrganicBrain capability/agency integration missing');
assert('selfPredictionDistinction' in cortex,'OrganicBrain self/world distinction integration missing');
assert('selfModelIntegration' in cortex,'OrganicBrain self-model integration missing');
assert(cortex.selfModelIntegration.selfModelLoopIntegrity>.03,'OrganicBrain self-model loop did not emerge');

brain.reset();
const br=brain.step(.1);
const resetCortex:any=br.cortexState;
assert(resetCortex.internalSelfState.timeMs<1&&resetCortex.selfModelIntegration.timeMs<1,'OrganicBrain Phase 185-188 reset failed');

console.log('Phase 185-188 verification: PASS');
console.log(JSON.stringify({
 selfStateRepresentation:state.internalSelfState.selfStateRepresentation,
 bodyStateAwareness:state.internalSelfState.bodyStateAwareness,
 capabilityEstimate:state.selfCapabilityAgency.capabilityEstimate,
 limitationEstimate:state.selfCapabilityAgency.limitationEstimate,
 agencyEstimate:state.selfCapabilityAgency.agencyEstimate,
 selfPrediction:state.selfPredictionDistinction.selfPrediction,
 selfWorldDistinction:state.selfPredictionDistinction.selfWorldDistinction,
 selfModelIntegration:state.selfModelIntegration.selfModelIntegration,
 selfModelStability:state.selfModelIntegration.selfModelStability,
 selfPredictionConsistency:state.selfModelIntegration.selfPredictionConsistency,
 selfModelLoopIntegrity:state.selfModelIntegration.selfModelLoopIntegrity
},null,2));
