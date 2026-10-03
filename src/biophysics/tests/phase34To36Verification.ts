/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 34–36 direct verification.
 */
import { MitochondrialQualityControlEngine } from '../MitochondrialQualityControlEngine';
import { MetabolicFailureRecoveryEngine } from '../MetabolicFailureRecoveryEngine';
import { SynapticStateMemoryEngine } from '../SynapticStateMemoryEngine';
import { SynapticJunction } from '../SynapticJunction';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};

const qc=new MitochondrialQualityControlEngine();
const healthy=qc.step({dtMs:100,atpPercentage:100,membranePotentialFraction:1,rosFraction:0.05,metabolicDemand:0.2});
const stressed=qc.step({dtMs:100,atpPercentage:35,membranePotentialFraction:0.35,rosFraction:0.8,metabolicDemand:0.9});
assert(stressed.damageFraction>healthy.damageFraction,'mitochondrial stress must increase damage');
assert(stressed.fissionFraction>healthy.fissionFraction,'damage must increase fission pressure');
assert(stressed.qualityIndex<healthy.qualityIndex,'quality index must fall under stress');
qc.reset(); assert(qc.getState().damageFraction===0,'quality-control reset must clear damage');

const recovery=new MetabolicFailureRecoveryEngine();
const failure=recovery.step({dtMs:100,atpPercentage:20,oxygenAvailability:0.1,glucoseAvailability:0.3,calciumLoad:0.8,mitochondrialCapacity:0.25});
assert(failure.failureFraction>0,'metabolic failure must emerge under severe substrate limitation');
assert(failure.ionHomeostasisFraction<1,'energy failure must reduce ion-homeostasis reserve');
const recovered=recovery.step({dtMs:1000,atpPercentage:95,oxygenAvailability:1,glucoseAvailability:1,calciumLoad:0.1,mitochondrialCapacity:0.95});
assert(recovered.energyDeficit<failure.energyDeficit,'restored supply must reduce energy deficit');
assert(recovered.metabolicReserve>failure.metabolicReserve,'restored supply must increase reserve');
recovery.reset(); assert(recovery.getState().failureFraction===0,'recovery reset must clear failure');

const memory=new SynapticStateMemoryEngine();
const m0=memory.step({dtMs:100,synapticWeight:1,baselineWeight:1,proteinSynthesisFraction:0,pnnStability:0.1,recentActivity:0});
const m1=memory.step({dtMs:3000,synapticWeight:2.2,baselineWeight:1,proteinSynthesisFraction:0.9,pnnStability:0.8,recentActivity:1});
assert(m1.efficacyTrace>m0.efficacyTrace,'strong synaptic weight must increase efficacy trace');
assert(m1.consolidationFraction>m0.consolidationFraction,'biochemical/PNN support must increase consolidation');
assert(m1.memoryPersistence>m0.memoryPersistence,'cellular synaptic state must persist more strongly after potentiation');
memory.reset(); assert(memory.getState().memoryPersistence===0,'synaptic memory reset must clear trace');

const synapse=new SynapticJunction('Glutamate');
const s0=synapse.step(35,1,1,0,0.1);
const s1=synapse.step(35,50,1,0,0.8);
assert(s1.synapticStateMemory.memoryPersistence>=s0.synapticStateMemory.memoryPersistence,'synapse must expose Phase 36 cellular memory state');
synapse.reset();
assert(synapse.getState().synapticStateMemory.memoryPersistence===0,'synapse reset must clear Phase 36 state');

const circuit=new NeuralCircuit();
circuit.addNeuron('pyr',true,'Pyramidal');
const c0=circuit.step(0.1,new Map([['pyr',8]]));
assert(c0.mitochondrialQualityControl.qualityIndex>0,'integrated circuit must expose mitochondrial quality state');
assert(c0.metabolicFailureRecovery.metabolicReserve>0,'integrated circuit must expose metabolic recovery state');
const connection=circuit.connect('pyr','pyr','Excitatory',0.8,'basal');
const c1=circuit.step(0.1,new Map([['pyr',10]]));
assert(c1.synapticWeights['pyr->pyr']!==undefined,'integrated circuit must retain synaptic state ownership');
circuit.reset();
assert(circuit.getMitochondrialQualityControl().getState().damageFraction===0,'circuit reset must clear mitochondrial quality state');
assert(circuit.getMetabolicFailureRecovery().getState().failureFraction===0,'circuit reset must clear metabolic recovery state');
assert(connection.synapse.getState().synapticStateMemory.memoryPersistence===0,'circuit reset must clear synaptic memory state');

console.log('Phase 34-36 verification: PASSED');
