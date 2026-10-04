import { MolecularSignalTransductionEngine } from '../MolecularSignalTransductionEngine';
import { CellularHomeostasisRefinementEngine } from '../CellularHomeostasisRefinementEngine';
import { GliaImmuneMyelinPlasticityEngine } from '../GliaImmuneMyelinPlasticityEngine';
import { BiologicalVariabilityResilienceEngine } from '../BiologicalVariabilityResilienceEngine';
import { NeuralCircuit85to96 } from '../NeuralCircuit85to96';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const molecular=new MolecularSignalTransductionEngine();
let m=molecular.getState();
for(let k=0;k<40;k++)m=molecular.step({dtMs:20,calciumDrive:.9,receptorDrive:.85,plasticitySignal:.9,learningDrive:.8,metabolicReserve:.9});
assert(m.receptorTrafficking>.25,'Phase 85-87: receptor trafficking failed to build');
assert(m.proteinSynthesisDrive>.25,'Phase 85-87: protein synthesis drive failed');
assert(m.molecularMemoryTrace>.15,'Phase 85-87: molecular trace failed');
molecular.reset();
assert(molecular.getState().molecularMemoryTrace===0,'Phase 85-87: reset failed');

const cellular=new CellularHomeostasisRefinementEngine();
let ch=cellular.getState();
for(let k=0;k<40;k++)ch=cellular.step({dtMs:20,energyBalance:.9,metabolicStress:.15,membraneStability:.9,networkActivity:.75,calciumLoad:.25});
assert(ch.ionHomeostasis>.3,'Phase 88-90: ion homeostasis failed');
assert(ch.membraneIntegrity>.5,'Phase 88-90: membrane integrity failed');
assert(ch.calciumClearance>.3,'Phase 88-90: calcium clearance failed');
cellular.reset();
assert(cellular.getState().ionHomeostasis===0,'Phase 88-90: reset failed');

const glia=new GliaImmuneMyelinPlasticityEngine();
let gs=glia.getState();
for(let k=0;k<40;k++)gs=glia.step({dtMs:20,networkActivity:.75,synapticStability:.8,metabolicStress:.15,recoveryCapacity:.8,sleepDrive:.4});
assert(gs.astrocyteSupport>.25,'Phase 91-93: astrocyte support failed');
assert(gs.microglialSurveillance>.25,'Phase 91-93: microglial surveillance failed');
assert(gs.myelinPlasticity>.25,'Phase 91-93: myelin plasticity failed');
glia.reset();
assert(glia.getState().glialHomeostasis===0,'Phase 91-93: reset failed');

const variability=new BiologicalVariabilityResilienceEngine();
let vr=variability.getState();
for(let k=0;k<40;k++)vr=variability.step({dtMs:20,globalStateGain:.75,networkIntegration:.8,metabolicStress:.15,homeostaticReserve:.85,predictionError:.2});
assert(vr.resilience>.25,'Phase 94-96: resilience failed');
assert(vr.perturbationTolerance>.2,'Phase 94-96: perturbation tolerance failed');
assert(vr.robustness>.25,'Phase 94-96: robustness failed');
variability.reset();
assert(variability.getState().robustness===0,'Phase 94-96: reset failed');

const circuit=new NeuralCircuit85to96();
let state=circuit.step(20,new Map(),{
 molecular:{calciumDrive:.8,receptorDrive:.8,plasticitySignal:.8,learningDrive:.7,metabolicReserve:.8},
 cellular:{energyBalance:.85,metabolicStress:.15,membraneStability:.8,networkActivity:.7,calciumLoad:.25},
 glia:{networkActivity:.7,synapticStability:.8,metabolicStress:.15,recoveryCapacity:.8,sleepDrive:.3},
 variability:{globalStateGain:.75,networkIntegration:.8,metabolicStress:.15,homeostaticReserve:.8,predictionError:.15}
});
for(let k=0;k<30;k++)state=circuit.step(20);
assert(state.molecularSignalTransduction.molecularMemoryTrace>0,'Integrated Phase 85-87 state missing');
assert(state.cellularHomeostasisRefinement.membraneIntegrity>0,'Integrated Phase 88-90 state missing');
assert(state.gliaImmuneMyelinPlasticity.glialHomeostasis>0,'Integrated Phase 91-93 state missing');
assert(state.biologicalVariabilityResilience.robustness>0,'Integrated Phase 94-96 state missing');

circuit.reset();
const reset=circuit.step(1);
assert(reset.molecularSignalTransduction.molecularMemoryTrace<.01,'Integrated Phase 85-87 reset failed');
assert(reset.cellularHomeostasisRefinement.ionHomeostasis<.01,'Integrated Phase 88-90 reset failed');
assert(reset.gliaImmuneMyelinPlasticity.glialHomeostasis<.01,'Integrated Phase 91-93 reset failed');
assert(reset.biologicalVariabilityResilience.robustness<.01,'Integrated Phase 94-96 reset failed');

console.log('Phase 85-96 verification passed.');
