import { EpisodicMemoryDynamicsEngine } from '../EpisodicMemoryDynamicsEngine';
import { SleepCircadianRegulationEngine } from '../SleepCircadianRegulationEngine';
import { MemoryConsolidationReplayEngine } from '../MemoryConsolidationReplayEngine';
import { NeuralCircuit } from '../NeuralCircuit';
const assert=(v:boolean,m:string)=>{if(!v)throw new Error(m);};

const episodic=new EpisodicMemoryDynamicsEngine();
const e0=episodic.step({dtMs:20,sensoryContext:.1,hippocampalDrive:.1,corticalContext:.1,attention:.1,goalRelevance:.1,predictionError:.1,memoryTrace:.1});
const e1=episodic.step({dtMs:20,sensoryContext:.9,hippocampalDrive:.9,corticalContext:.8,attention:.9,goalRelevance:.8,predictionError:.8,memoryTrace:.7});
assert(e1.contextBinding>e0.contextBinding,'Phase 58: contextual input must increase episodic binding');
assert(e1.sequenceBinding>e0.sequenceBinding,'Phase 58: hippocampal/context input must increase sequence binding');
assert(e1.episodicStrength>e0.episodicStrength,'Phase 58: encoding/reinstatement must increase episodic strength');
episodic.reset(); assert(episodic.getState().episodicStrength===0,'Phase 58: reset failed');

const sleep=new SleepCircadianRegulationEngine();
const w0=sleep.step({dtMs:20,lightDrive:.9,activityLoad:.8,arousal:.9,attention:.8,metabolicStress:.2,sleepInitiationBias:.1});
const w1=sleep.step({dtMs:60*60*1000,lightDrive:.05,activityLoad:.1,arousal:.05,attention:.1,metabolicStress:.2,sleepInitiationBias:.9});
assert(w1.sleepPressure>w0.sleepPressure,'Phase 59: wake duration/load must increase sleep pressure');
assert(w1.nremDrive>w0.nremDrive,'Phase 59: sleep pressure must increase NREM drive');
sleep.reset(); assert(sleep.getState().sleepState==='Wake','Phase 59: reset failed');

const consolidation=new MemoryConsolidationReplayEngine();
const c0=consolidation.step({dtMs:20,sleepState:'Wake',slowWaveActivity:0,spindleDrive:0,hippocampalDrive:.1,corticalContext:.1,episodicStrength:.2,memoryTrace:.2,plasticityGate:.2,neuromodulatorySupport:.1});
const c1=consolidation.step({dtMs:100, sleepState:'NREM',slowWaveActivity:.9,spindleDrive:.8,hippocampalDrive:.9,corticalContext:.8,episodicStrength:.8,memoryTrace:.8,plasticityGate:.9,neuromodulatorySupport:.8});
assert(c1.replayDrive>c0.replayDrive,'Phase 60: NREM must increase replay drive');
assert(c1.hippocampalCorticalTransfer>c0.hippocampalCorticalTransfer,'Phase 60: coordinated replay must increase transfer');
assert(c1.consolidationGain>c0.consolidationGain,'Phase 60: replay must increase consolidation gain');
consolidation.reset(); assert(consolidation.getState().consolidationGain===0,'Phase 60: reset failed');

const circuit=new NeuralCircuit(); circuit.addNeuron('p',true,'Pyramidal');
const state=circuit.step(1);
assert(state.episodicMemory.episodicStrength>=0,'Integrated Phase 58 state missing');
assert(state.sleepCircadian.sleepPressure>=0,'Integrated Phase 59 state missing');
assert(state.memoryConsolidation.consolidationGain>=0,'Integrated Phase 60 state missing');
circuit.reset();
assert(circuit.getEpisodicMemory().getState().episodicStrength===0,'Integrated Phase 58 reset failed');
assert(circuit.getSleepCircadian().getState().sleepState==='Wake','Integrated Phase 59 reset failed');
assert(circuit.getMemoryConsolidation().getState().consolidationGain===0,'Integrated Phase 60 reset failed');
console.log('Phase 58-60 verification passed.');
