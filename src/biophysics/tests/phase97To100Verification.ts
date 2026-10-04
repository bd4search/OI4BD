import { OrganicBrain } from '../OrganicBrain';
import { NeuralCircuit97to100 } from '../NeuralCircuit97to100';
import { UnifiedOrganicBrainRuntimeEngine } from '../UnifiedOrganicBrainRuntimeEngine';
import { CrossScaleCausalCouplingEngine } from '../CrossScaleCausalCouplingEngine';
import { BiologicalStateContinuityEngine } from '../BiologicalStateContinuityEngine';
import { OrganicBrainArchitectureValidationEngine } from '../OrganicBrainArchitectureValidationEngine';

const assert=(condition:boolean,message:string)=>{
  if(!condition) throw new Error(`Phase 97-100 verification failed: ${message}`);
};

const runtime=new UnifiedOrganicBrainRuntimeEngine();
let runtimeState=runtime.getState();
for(let i=0;i<80;i++) runtimeState=runtime.step({
  dtMs:10,
  corticalIntegration:.9,
  molecularPlasticity:.85,
  cellularHomeostasis:.9,
  glialSupport:.88,
  variabilityRobustness:.92,
  hippocampalActivity:.8,
  amygdalaSalience:.55,
  actionSelection:.75,
  cerebellarCorrection:.7,
  hypothalamicHomeostasis:.9,
  neurovascularSupport:.9,
  sleeping:0,
});
assert(runtimeState.liveIntegrationGain>.45,'unified runtime did not integrate');
assert(runtimeState.crossScaleCoherence>.45,'cross-scale coherence remained too low');

const causal=new CrossScaleCausalCouplingEngine();
let causalState=causal.getState();
for(let i=0;i<80;i++) causalState=causal.step({
  dtMs:10,
  molecularSignal:.85,
  cellularIntegrity:.9,
  glialHomeostasis:.88,
  networkIntegration:.9,
  cognitiveIntegration:.86,
  learningDrive:.82,
  memoryStability:.8,
  predictionError:.15,
  metabolicReserve:.9,
});
assert(causalState.causalCoherence>.45,'causal coherence did not emerge');
assert(causalState.crossScaleGain>.45,'cross-scale gain remained too low');

const continuity=new BiologicalStateContinuityEngine();
let continuityState=continuity.getState();
for(let i=0;i<80;i++) continuityState=continuity.step({
  dtMs:10,
  runtimeContinuity:.9,
  homeostaticReserve:.9,
  recoveryCapacity:.85,
  memoryStability:.88,
  workingMemoryStability:.86,
  globalStateGain:.9,
  sleepDrive:.1,
  metabolicReserve:.9,
});
assert(continuityState.continuityIntegrity>.45,'biological continuity did not stabilize');

const circuit=new NeuralCircuit97to100();
let circuitState=circuit.step(1,new Map([
  ['Sensory_A1',18],
  ['Sensory_A2',14],
  ['Associative_B1',10],
]));
for(let i=0;i<160;i++){
  circuitState=circuit.step(5,new Map([
    ['Sensory_A1',18],
    ['Sensory_A2',14],
    ['Associative_B1',10],
  ]));
}
assert(circuitState.molecularSignalTransduction !== undefined,'Phase 85-96 state missing');
assert(circuitState.unifiedOrganicBrainRuntime !== undefined,'Phase 97 runtime state missing');
assert(circuitState.crossScaleCausalCoupling !== undefined,'Phase 98 state missing');
assert(circuitState.biologicalStateContinuity !== undefined,'Phase 99 state missing');
assert(circuitState.organicBrainArchitectureValidation !== undefined,'Phase 100 validation state missing');
assert(circuitState.organicBrainArchitectureValidation.coverageScore>.35,'architecture coverage did not emerge');

const brain=new OrganicBrain();
let brainState=brain.step(1,new Map([['Sensory_A1',18],['Sensory_A2',12]]));
for(let i=0;i<120;i++) brainState=brain.step(5,new Map([['Sensory_A1',18],['Sensory_A2',12]]));
assert(brainState.cortexState.unifiedOrganicBrainRuntime !== undefined,'OrganicBrain is not using Phase 97-100 runtime');
assert(brainState.cortexState.organicBrainArchitectureValidation !== undefined,'OrganicBrain validation layer is not live');

const beforeReset=brainState.cortexState.unifiedOrganicBrainRuntime.masterTimeMs;
assert(beforeReset>0,'authoritative OrganicBrain master runtime did not advance');
brain.reset();
const resetState=brain.step(.1);
assert(resetState.cortexState.unifiedOrganicBrainRuntime.masterTimeMs>.0,'master runtime did not restart after reset');
assert(resetState.cortexState.unifiedOrganicBrainRuntime.masterTimeMs<1,'master runtime reset integrity failed');

runtime.reset();
causal.reset();
continuity.reset();
circuit.reset();

assert(runtime.getState().liveIntegrationGain===0,'runtime reset failed');
assert(causal.getState().crossScaleGain===0,'causal coupling reset failed');
assert(continuity.getState().continuityIntegrity===0,'continuity reset failed');
assert(circuit.getOrganicBrainArchitectureValidation().getState().overallIntegrationScore===0,'Phase 100 reset failed');

console.log('Phase 97-100 verification passed.');
console.log(JSON.stringify({
  runtimeIntegration:runtimeState.liveIntegrationGain,
  crossScaleCoherence:causalState.causalCoherence,
  continuityIntegrity:continuityState.continuityIntegrity,
  circuitValidation:circuitState.organicBrainArchitectureValidation,
  organicBrainRuntime:brainState.cortexState.unifiedOrganicBrainRuntime,
},null,2));
