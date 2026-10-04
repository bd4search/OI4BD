import { NeuralCircuit177to180 } from '../NeuralCircuit177to180';
import { OrganicBrain } from '../OrganicBrain';

const assert=(x:boolean,m:string)=>{if(!x)throw new Error(m)};
const bounded=(x:number)=>Number.isFinite(x)&&x>=0&&x<=1;

const input={
  repetition:.7,rewardSignal:.65,delayedReward:.72,executiveAttention:.8,taskDemand:.62,
  externalWorld:{visual:.72,auditory:.55,tactile:.32,vestibular:.25,olfactory:.18,gustatory:.15,nociceptive:.04,novelty:.35,threat:.07,actionImpact:.35},
  organicBody:{activity:.35,stress:.15,energyIntake:.7,fluidIntake:.7,respiratoryDrive:.22,metabolicDemand:.28,temperatureDrive:.1,autonomicOutput:.4}
};

const circuit=new NeuralCircuit177to180();
let state=circuit.step(.5,new Map(),input);
for(let i=0;i<900;i++){
  state=circuit.step(.5,new Map(),{
    ...input,
    taskDemand:i%53===0?.9:.62,
    delayedReward:i%47===0?.85:.72,
    externalWorld:{...input.externalWorld,novelty:i%41===0?.75:.35,actionImpact:i%37===0?.8:.35,threat:i%71===0?.35:.07}
  });
}

const groups:any={
  control:state.executiveControl,
  planning:state.planningSequencing,
  switching:state.taskSwitchConflict,
  integration:state.executiveIntegration
};
for(const [g,o] of Object.entries(groups)){
  for(const [k,v] of Object.entries(o as any)){
    if(k!=='timeMs')assert(bounded(v as number),`${g}.${k} out of bounds`);
  }
}

assert(state.executiveControl.goalMaintenance>.03,'Executive goal maintenance did not emerge');
assert(state.executiveControl.inhibitoryControl>.03,'Executive inhibitory control did not emerge');
assert(state.executiveControl.cognitiveControl>.03,'Executive cognitive control did not emerge');
assert(state.planningSequencing.futureSimulation>.03,'Future simulation did not emerge');
assert(state.planningSequencing.planDepth>.03,'Plan depth did not emerge');
assert(state.planningSequencing.delayedConsequenceEvaluation>.03,'Delayed consequence evaluation did not emerge');
assert(state.taskSwitchConflict.taskSwitchReadiness>.03,'Task-switch readiness did not emerge');
assert(state.taskSwitchConflict.flexibility>.03,'Executive flexibility did not emerge');
assert(state.taskSwitchConflict.conflictSignal>.03,'Conflict monitoring did not emerge');
assert(state.executiveIntegration.goalActionArbitration>.03,'Goal-action arbitration did not emerge');
assert(state.executiveIntegration.planningControl>.03,'Planning control did not emerge');
assert(state.executiveIntegration.conflictResolution>.03,'Conflict resolution did not emerge');
assert(state.executiveIntegration.executiveLoopIntegrity>.03,'Executive loop integrity did not emerge');

circuit.reset();
const reset=circuit.step(.1);
assert(reset.executiveControl.timeMs<1&&reset.planningSequencing.timeMs<1&&reset.taskSwitchConflict.timeMs<1&&reset.executiveIntegration.timeMs<1,'Phase 177-180 reset failed');

const brain=new OrganicBrain();
let bs=brain.step(.1,new Map(),0,.8,{}, {}, {},input.externalWorld,input);
for(let i=0;i<12;i++)bs=brain.step(.1,new Map(),0,.8,{}, {}, {},input.externalWorld,input);
const cortex:any=bs.cortexState;
assert('executiveControl' in cortex,'OrganicBrain executive control integration missing');
assert('planningSequencing' in cortex,'OrganicBrain planning integration missing');
assert('taskSwitchConflict' in cortex,'OrganicBrain task-switch integration missing');
assert('executiveIntegration' in cortex,'OrganicBrain executive integration missing');

brain.reset();
const br=brain.step(.1);
const resetCortex:any=br.cortexState;
assert(resetCortex.executiveIntegration.timeMs<1,'OrganicBrain Phase 177-180 reset failed');

console.log('Phase 177-180 verification: PASS');
console.log(JSON.stringify({
  goalMaintenance:state.executiveControl.goalMaintenance,
  cognitiveControl:state.executiveControl.cognitiveControl,
  planDepth:state.planningSequencing.planDepth,
  delayedConsequenceEvaluation:state.planningSequencing.delayedConsequenceEvaluation,
  taskSwitchReadiness:state.taskSwitchConflict.taskSwitchReadiness,
  flexibility:state.taskSwitchConflict.flexibility,
  goalActionArbitration:state.executiveIntegration.goalActionArbitration,
  conflictResolution:state.executiveIntegration.conflictResolution,
  executiveLoopIntegrity:state.executiveIntegration.executiveLoopIntegrity
},null,2));
