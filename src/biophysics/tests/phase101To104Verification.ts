import { NeuralCircuit101to104 } from '../NeuralCircuit101to104';
import { OrganicBrain } from '../OrganicBrain';

const assert=(condition:boolean,message:string)=>{if(!condition)throw new Error(message);};
const finite=(n:number)=>Number.isFinite(n);

const circuit=new NeuralCircuit101to104();
let state=circuit.step(0.1,new Map());
for(let i=0;i<30;i++)state=circuit.step(0.1,new Map());
assert(state.neuronPopulation.cellCount===16,'Phase 101 neuron population count mismatch');
assert(state.astrocytePopulation.cellCount===6,'Phase 102 astrocyte population count mismatch');
assert(state.oligodendrocytePopulation.cellCount===4,'Phase 103 oligodendrocyte population count mismatch');
assert(state.microgliaPopulation.cellCount===3,'Phase 103 microglia population count mismatch');
assert(finite(state.neuronPopulation.meanMembranePotentialMv),'Neuron population became non-finite');
assert(finite(state.astrocytePopulation.meanExtracellularKMm),'Astrocyte population became non-finite');
assert(finite(state.oligodendrocytePopulation.meanConductionVelocityMps),'Myelin population became non-finite');
assert(finite(state.microgliaPopulation.surveillanceIntegrity),'Microglia population became non-finite');
assert(state.cellularPopulationIntegration.cellularPopulationCoherence>=0&&state.cellularPopulationIntegration.cellularPopulationCoherence<=1,'Population coherence out of bounds');

const driven=circuit.step(0.1,new Map(),{neuronalDrive:0.7,axonalActivity:0.65,repairSignal:0.8});
assert(driven.neuronPopulation.populationActivity>=0,'Neuron activity invalid');
assert(driven.astrocytePopulation.meanExtracellularKMm>0,'Astrocyte K state invalid');
assert(driven.oligodendrocytePopulation.meanMyelinationFraction>=0,'Myelination invalid');

circuit.reset();
const reset=circuit.step(0.1,new Map());
assert(reset.neuronPopulation.timeMs<1,'Neuron population reset failed');
assert(reset.cellularPopulationIntegration.timeMs<1,'Population integration reset failed');

const brain=new OrganicBrain();
const live=brain.step(0.1,new Map());
assert('neuronPopulation' in live.cortexState,'OrganicBrain did not expose Phase 101-104 populations');
assert(live.cortexState.cellularPopulationIntegration.populationHealth>=0,'OrganicBrain population health invalid');
brain.reset();
const afterReset=brain.step(0.1,new Map());
assert(afterReset.cortexState.neuronPopulation.timeMs<1,'OrganicBrain population reset failed');

console.log('Phase 101-104 verification: PASS');
console.log(JSON.stringify({
  neurons:live.cortexState.neuronPopulation.cellCount,
  astrocytes:live.cortexState.astrocytePopulation.cellCount,
  oligodendrocytes:live.cortexState.oligodendrocytePopulation.cellCount,
  microglia:live.cortexState.microgliaPopulation.cellCount,
  coherence:live.cortexState.cellularPopulationIntegration.cellularPopulationCoherence
},null,2));
