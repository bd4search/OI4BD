import { ReinforcementLearningRefinementEngine } from '../ReinforcementLearningRefinementEngine';
import { ContinualLearningEngine } from '../ContinualLearningEngine';
import { ForgettingReconsolidationEngine } from '../ForgettingReconsolidationEngine';
import { NeuralCircuit73to75 } from '../NeuralCircuit73to75';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const rl=new ReinforcementLearningRefinementEngine();
const r0=rl.getState();
const r1=rl.step({dtMs:20,reward:.9,predictionError:.5,dopamineUm:1,actionValue:.2,threatCost:.1,goalUtility:.7,attention:.8,explorationDrive:.6,plasticitySupport:.8});
assert(r1.rewardPredictionError>r0.rewardPredictionError,'Phase 73: RPE must respond to reward mismatch');
assert(r1.dopamineLearningGate>0,'Phase 73: dopamine learning gate missing');
assert(r1.reinforcementGain>0,'Phase 73: reinforcement gain missing');
rl.reset();
assert(rl.getState().actionValue===0,'Phase 73: reset failed');

const continual=new ContinualLearningEngine();
const c0=continual.getState();
const c1=continual.step({dtMs:20,newLearningSignal:.8,existingMemoryStrength:.7,predictionError:.6,attention:.8,plasticityGate:.8,consolidationGain:.7,replayDrive:.7,taskSimilarity:.8,interferencePressure:.1});
assert(c1.learningEligibility>c0.learningEligibility,'Phase 74: new learning must create eligibility');
assert(c1.newLearningRate>0,'Phase 74: new learning rate missing');
assert(c1.memoryRetention>0,'Phase 74: retention mechanism missing');
continual.reset();
assert(continual.getState().learningEligibility===0,'Phase 74: reset failed');

const recon=new ForgettingReconsolidationEngine();
const f0=recon.getState();
const f1=recon.step({dtMs:20,memoryTrace:.8,episodicStrength:.8,retrievalCompetition:.2,predictionError:.6,reinstatement:.7,consolidationGain:.8,attention:.8,novelty:.7,plasticityGate:.8,salientProtection:.8,decayPressure:.2});
assert(f1.traceLability>f0.traceLability,'Phase 75: retrieval must open trace lability');
assert(f1.reconsolidationDrive>0,'Phase 75: reconsolidation drive missing');
assert(f1.selectiveRetention>0,'Phase 75: selective retention missing');
recon.reset();
assert(recon.getState().traceLability===0,'Phase 75: reset failed');

const circuit=new NeuralCircuit73to75();
const state=circuit.step(20,new Map(),{
  reinforcementLearning:{reward:.8,predictionError:.4,dopamineUm:1,attention:.8},
  continualLearning:{newLearningSignal:.7,existingMemoryStrength:.7,predictionError:.5,attention:.8,plasticityGate:.8,consolidationGain:.7,replayDrive:.7},
  forgettingReconsolidation:{memoryTrace:.8,episodicStrength:.8,retrievalCompetition:.2,predictionError:.5,reinstatement:.7,consolidationGain:.8,attention:.8,novelty:.6,plasticityGate:.8,salientProtection:.8,decayPressure:.2}
});
assert(state.reinforcementLearning.reinforcementGain>0,'Integrated Phase 73 state missing');
assert(state.continualLearning.adaptiveCapacity>0,'Integrated Phase 74 state missing');
assert(state.forgettingReconsolidation.memoryStability>0,'Integrated Phase 75 state missing');

circuit.reset();
const reset=circuit.step(1);
assert(reset.reinforcementLearning.rewardPredictionError<.01,'Integrated Phase 73 reset failed');
assert(reset.continualLearning.learningEligibility<.01,'Integrated Phase 74 reset failed');
assert(reset.forgettingReconsolidation.traceLability<.01,'Integrated Phase 75 reset failed');

console.log('Phase 73-75 verification passed.');
