import { NeurovascularCouplingEngine } from '../NeurovascularCouplingEngine';
import { OxygenGlucoseDynamicsEngine } from '../OxygenGlucoseDynamicsEngine';
import { MetabolicStressRecoveryEngine } from '../MetabolicStressRecoveryEngine';
import { NeuralCircuit67to69 } from '../NeuralCircuit67to69';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const vascular=new NeurovascularCouplingEngine();
const v0=vascular.getState();
const v1=vascular.step({dtMs:20,neuronalActivity:.9,synapticDemand:.8,calciumDemand:.7,astrocyteSupport:.8,metabolicDemand:.75,oxygenAvailability:.95,glucoseAvailability:.9,inflammation:.1,carbonDioxideSignal:.7,attentionGain:1});
assert(v1.cerebralBloodFlow>v0.cerebralBloodFlow,'Phase 67: neural activity must couple to cerebral blood flow');
assert(v1.oxygenDelivery>0 && v1.glucoseDelivery>0,'Phase 67: vascular delivery missing');
vascular.reset();
assert(vascular.getState().vascularStress===0,'Phase 67: reset failed');

const oxygen=new OxygenGlucoseDynamicsEngine();
const o0=oxygen.getState();
const o1=oxygen.step({dtMs:20,cerebralBloodFlow:.85,oxygenDelivery:.9,glucoseDelivery:.9,neuronalActivity:.8,synapticDemand:.75,calciumDemand:.5,astrocyteSupport:.8,mitochondrialCapacity:.9,metabolicReserve:.9});
assert(o1.oxygenConsumption>o0.oxygenConsumption,'Phase 68: oxygen consumption must rise with activity');
assert(o1.glucoseConsumption>o0.glucoseConsumption,'Phase 68: glucose consumption must rise with activity');
assert(o1.energeticSufficiency>0,'Phase 68: energetic sufficiency missing');
oxygen.reset();
assert(oxygen.getState().metabolicDebt===0,'Phase 68: reset failed');

const stress=new MetabolicStressRecoveryEngine();
const s0=stress.getState();
const s1=stress.step({dtMs:20,energeticSufficiency:.25,metabolicDebt:.8,hypoxicStress:.7,calciumStress:.5,vascularStress:.6,oxygenAvailability:.3,glucoseAvailability:.4,mitochondrialCapacity:.45,inflammatoryLeak:.5,neuronalActivity:.8});
assert(s1.metabolicStress>s0.metabolicStress,'Phase 69: metabolic stress must rise under deficit');
assert(s1.failureRisk>0,'Phase 69: failure risk missing');
assert(s1.recoveryDrive>0,'Phase 69: recovery drive missing');
stress.reset();
assert(stress.getState().metabolicStress===0,'Phase 69: reset failed');

const circuit=new NeuralCircuit67to69();
const state=circuit.step(20,new Map(),{
  neurovascular:{neuronalActivity:.8,metabolicDemand:.7,oxygenAvailability:.9,glucoseAvailability:.9,astrocyteSupport:.8},
  oxygenGlucose:{cerebralBloodFlow:.8,oxygenDelivery:.8,glucoseDelivery:.8,mitochondrialCapacity:.8,metabolicReserve:.8},
  metabolicStress:{energeticSufficiency:.8,metabolicDebt:.1,hypoxicStress:.1,vascularStress:.1}
});
assert(state.neurovascular.cerebralBloodFlow>0,'Integrated Phase 67 state missing');
assert(state.oxygenGlucose.energeticSufficiency>0,'Integrated Phase 68 state missing');
assert(state.metabolicStress.recoveryDrive>0,'Integrated Phase 69 state missing');

circuit.reset();
const reset=circuit.step(1);
assert(reset.neurovascular.cerebralBloodFlow<.6,'Integrated Phase 67 reset failed');
assert(reset.oxygenGlucose.metabolicDebt<.01,'Integrated Phase 68 reset failed');
assert(reset.metabolicStress.metabolicStress<.01,'Integrated Phase 69 reset failed');

console.log('Phase 67-69 verification passed.');
