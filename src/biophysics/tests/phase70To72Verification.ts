import { HypothalamicPituitaryIntegrationEngine } from '../HypothalamicPituitaryIntegrationEngine';
import { HormonalNeuromodulationEngine } from '../HormonalNeuromodulationEngine';
import { BrainBodyHomeostasisEngine } from '../BrainBodyHomeostasisEngine';
import { NeuralCircuit70to72 } from '../NeuralCircuit70to72';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const pit=new HypothalamicPituitaryIntegrationEngine();
const p0=pit.getState();
const p1=pit.step({dtMs:20,hypothalamicEndocrineDrive:.8,homeostaticError:.7,stressDrive:.6,energyAvailability:.4,glucoseAvailability:.45,sleepFraction:.2,arousal:.7,osmolarityFraction:.65});
assert(p1.cortisolDrive>p0.cortisolDrive,'Phase 70: stress must activate HPA axis');
assert(p1.pituitaryOutput>0,'Phase 70: pituitary output missing');
assert(p1.vasopressinDrive>0,'Phase 70: vasopressin pathway missing');
pit.reset();
assert(pit.getState().pituitaryOutput===0,'Phase 70: reset failed');

const hormone=new HormonalNeuromodulationEngine();
const h0=hormone.getState();
const h1=hormone.step({dtMs:20,cortisol:.7,thyroidAxis:.7,gonadalAxis:.5,igf1:.6,vasopressin:.7,oxytocin:.5,dopamineUm:.5,serotoninUm:.3,acetylcholineUm:.3,norepinephrineUm:.4,stressDrive:.6,attention:.7,learningGate:.7});
assert(h1.hormoneNeuromodulatoryGain>h0.hormoneNeuromodulatoryGain,'Phase 71: hormones must modulate neural gain');
assert(h1.stressLoad>0,'Phase 71: cortisol/stress load missing');
assert(h1.plasticitySupport>0,'Phase 71: hormonal plasticity support missing');
hormone.reset();
assert(hormone.getState().hormoneNeuromodulatoryGain===0,'Phase 71: reset failed');

const body=new BrainBodyHomeostasisEngine();
const b0=body.getState();
const b1=body.step({dtMs:20,energyAvailability:.8,glucoseAvailability:.8,osmolarity:.5,temperature:.5,cardiovascularControl:.8,respiratoryControl:.8,sympatheticOutput:.2,parasympatheticOutput:.7,interoceptiveSalience:.2,hypothalamicError:.1,endocrineOutput:.7,cortisol:.2,vasopressin:.4,thyroidAxis:.7,sleepFraction:.6,metabolicStress:.1});
assert(b1.homeostaticStability>b0.homeostaticStability*.9,'Phase 72: stable body inputs must preserve homeostatic stability');
assert(b1.brainBodyFeedback>0,'Phase 72: brain-body feedback missing');
body.reset();
assert(body.getState().integratedHomeostaticError===0,'Phase 72: reset failed');

const circuit=new NeuralCircuit70to72();
const state=circuit.step(20,new Map(),{
  hypothalamicPituitary:{hypothalamicEndocrineDrive:.7,homeostaticError:.5,stressDrive:.4,energyAvailability:.7,glucoseAvailability:.7,sleepFraction:.3},
  hormonalNeuromodulation:{cortisol:.5,thyroidAxis:.6,vasopressin:.5},
  brainBodyHomeostasis:{energyAvailability:.7,glucoseAvailability:.7,osmolarity:.5,temperature:.5}
});
assert(state.hypothalamicPituitary.pituitaryOutput>0,'Integrated Phase 70 state missing');
assert(state.hormonalNeuromodulation.hormoneNeuromodulatoryGain>0,'Integrated Phase 71 state missing');
assert(state.brainBodyHomeostasis.brainBodyFeedback>0,'Integrated Phase 72 state missing');

circuit.reset();
const reset=circuit.step(1);
assert(reset.hypothalamicPituitary.pituitaryOutput<.01,'Integrated Phase 70 reset failed');
assert(reset.hormonalNeuromodulation.hormoneNeuromodulatoryGain<.01,'Integrated Phase 71 reset failed');
assert(reset.brainBodyHomeostasis.integratedHomeostaticError<.01,'Integrated Phase 72 reset failed');

console.log('Phase 70-72 verification passed.');
