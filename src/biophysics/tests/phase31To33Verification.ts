/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 31–33 direct verification.
 */
import { ThalamocorticalRelayEngine } from '../ThalamocorticalRelayEngine';
import { BrainStateControlEngine } from '../BrainStateControlEngine';
import { HippocampalCorticalIntegrationEngine } from '../HippocampalCorticalIntegrationEngine';
import { NeuralCircuit } from '../NeuralCircuit';
import { HippocampusCircuit } from '../HippocampusCircuit';

const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};

const relay=new ThalamocorticalRelayEngine();
const tonic=relay.step({dtMs:1,sensoryDrive:0.9,corticothalamicFeedback:0.7,neuromodulatoryGain:1.2,membranePotentialMv:-50});
assert(tonic.sensoryGate>0,'sensory input must open thalamocortical gate');
assert(tonic.tonicTransmission>0,'depolarized relay must support tonic transmission');
const burst=relay.step({dtMs:1,sensoryDrive:0.9,corticothalamicFeedback:0.7,neuromodulatoryGain:1.2,sleepFraction:1,membranePotentialMv:-90});
assert(burst.burstProbability>tonic.burstProbability,'hyperpolarization/sleep must increase burst probability');
relay.reset(); assert(relay.getState().relayDrive===0,'relay reset must clear state');

const state=new BrainStateControlEngine();
const focused=state.step({dtMs:1,dopamineUm:0.5,serotoninUm:0.1,acetylcholineUm:0.7,norepinephrineUm:0.2,thetaPower:0.3,gammaPower:0.8,sleepFraction:0});
assert(focused.attention>0 && focused.learningGate>0,'neuromodulators must gate attention and learning');
const sleeping=state.step({dtMs:1,dopamineUm:0.05,serotoninUm:0.2,acetylcholineUm:0.08,norepinephrineUm:0.05,thetaPower:0.7,gammaPower:0.2,sleepFraction:1});
assert(sleeping.consolidationDrive>focused.consolidationDrive,'sleep must increase consolidation drive');
state.reset(); assert(state.getState().learningGate===0,'state reset must clear learning gate');

const bridge=new HippocampalCorticalIntegrationEngine();
const b0=bridge.step({dtMs:1,hippocampalActivity:0.8,corticalActivity:0.6,replayDrive:0,attentionGate:0.2,consolidationDrive:0,sensoryContext:0.4});
const b1=bridge.step({dtMs:1,hippocampalActivity:0.8,corticalActivity:0.8,replayDrive:1,attentionGate:0.8,consolidationDrive:1,sensoryContext:0.8});
assert(b1.replayCoupling>b0.replayCoupling,'replay must couple hippocampus to cortex');
assert(b1.patternCompletionSupport>b0.patternCompletionSupport,'hippocampal replay/attention must support completion');
bridge.reset(); assert(bridge.getState().replayCoupling===0,'bridge reset must clear coupling');

const circuit=new NeuralCircuit();
circuit.addNeuron('pyr',true,'Pyramidal');
const cs=circuit.step(0.1,new Map([['pyr',8]]));
assert(cs.thalamocortical.sensoryGate>0,'integrated circuit must expose thalamocortical gating');
assert(cs.brainStateControl.signalToNoiseGain>0,'integrated circuit must expose brain-state control');
circuit.reset();
assert(circuit.getThalamocorticalRelay().getState().relayDrive===0,'circuit reset must clear relay state');
assert(circuit.getBrainStateControl().getState().learningGate===0,'circuit reset must clear brain-state state');

const hippocampus=new HippocampusCircuit();
hippocampus.encodeMemory([1,0,1,0,1,0,0,0]);
const hs=hippocampus.step(100);
assert(hs.hippocampalCorticalIntegration.hippocampalOutput>0,'hippocampus must expose cortical integration state');
assert(hs.hippocampalCorticalIntegration.encodingDrive>=0,'integration must expose encoding drive');
hippocampus.reset();
assert(hippocampus.getState().hippocampalCorticalIntegration.replayCoupling===0,'hippocampus reset must clear integration state');

console.log('Phase 31-33 verification: PASSED');
