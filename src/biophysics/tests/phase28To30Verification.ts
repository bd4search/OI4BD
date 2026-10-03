/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 28–30 direct verification.
 */
import { CellularEnergyIntegrationEngine } from '../CellularEnergyIntegrationEngine';
import { BiologicalMemorySubstrateEngine } from '../BiologicalMemorySubstrateEngine';
import { CorticalMicrocircuitEngine } from '../CorticalMicrocircuitEngine';
import { NeuralCircuit } from '../NeuralCircuit';
import { HippocampusCircuit } from '../HippocampusCircuit';

const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};

const energy=new CellularEnergyIntegrationEngine();
const e0=energy.step({dtMs:1,spikeRateHz:2,synapticReleaseEvents:1,calciumLoad:1,atpPercentage:100});
const e1=energy.step({dtMs:1,spikeRateHz:100,synapticReleaseEvents:20,calciumLoad:100,atpPercentage:40,oxygenAvailability:0.4,glucoseAvailability:0.4});
assert(e1.metabolicDemand>e0.metabolicDemand,'high activity must increase metabolic demand');
assert(e1.stressFraction>e0.stressFraction,'low ATP/substrate/oxygen must increase metabolic stress');
energy.reset(); assert(energy.getState().metabolicDemand===0,'energy reset must clear demand');

const memory=new BiologicalMemorySubstrateEngine();
const m0=memory.getState();
const m1=memory.encode('engram-A',0.9,1);
assert(m1.traceStrength>m0.traceStrength,'encoding must strengthen a live engram trace');
const awake=memory.step(1000,false,0.2);
const sleeping=memory.step(1000,true,0.9);
assert(sleeping.consolidationFraction>awake.consolidationFraction,'sleep-associated state must increase consolidation');
const recalled=memory.retrieve('engram-A');
assert(recalled.retrievalPriming>0,'retrieval must prime the stored trace');
memory.reset(); assert(memory.getState().activeEngramCells===0,'memory reset must remove live engram traces');

const micro=new CorticalMicrocircuitEngine();
const baseline=micro.step({dtMs:1,pyramidalActivity:0.6,pvActivity:0.2,sstActivity:0.2,vipActivity:0,recurrentExcitation:0.2});
const disinhibited=micro.step({dtMs:1,pyramidalActivity:0.6,pvActivity:0.2,sstActivity:0.2,vipActivity:1,recurrentExcitation:0.8});
assert(disinhibited.gainControl>baseline.gainControl,'VIP disinhibition must increase circuit gain');
assert(disinhibited.recurrentAmplification>baseline.recurrentAmplification,'recurrent excitation must amplify the circuit');
assert(disinhibited.netDrive>baseline.netDrive,'disinhibition/recurrent drive must raise net drive');

const circuit=new NeuralCircuit();
circuit.addNeuron('pyr',true,'Pyramidal');
circuit.addNeuron('pv',false,'PVInterneuron');
circuit.addNeuron('sst',false,'SSTInterneuron');
circuit.addNeuron('vip',false,'VIPInterneuron');
circuit.connect('pyr','pv','Excitatory',0.4,'basal');
circuit.connect('pyr','sst','Excitatory',0.3,'basal');
circuit.connect('vip','pv','Inhibitory',0.3,'basal');
const cs=circuit.step(0.1,new Map([['pyr',8]]));
assert(cs.cellularEnergy.metabolicDemand>=0,'integrated circuit must expose cellular energy state');
assert(cs.corticalMicrocircuit.gainControl>0,'integrated circuit must expose microcircuit state');
circuit.reset();
assert(circuit.getCellularEnergy().getState().metabolicDemand===0,'circuit reset must clear energy integration');
assert(circuit.getCorticalMicrocircuit().getState().recurrentAmplification===0,'circuit reset must clear microcircuit state');

const hippocampus=new HippocampusCircuit();
hippocampus.encodeMemory([1,0,1,0,0.8,0,0,0]);
const hs=hippocampus.step(100);
assert(hs.memorySubstrate.activeEngramCells>0,'hippocampus must expose live memory substrate');
hippocampus.reset();
assert(hippocampus.step(1).memorySubstrate.activeEngramCells===0,'hippocampus reset must clear memory substrate');

console.log('Phase 28-30 verification: PASSED');
