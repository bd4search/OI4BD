import { OlfactoryProcessingEngine } from '../OlfactoryProcessingEngine';
import { AmygdalaValenceSalienceEngine } from '../AmygdalaValenceSalienceEngine';
import { HypothalamicHomeostasisEngine } from '../HypothalamicHomeostasisEngine';
import { NeuralCircuit } from '../NeuralCircuit';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

const olfactory = new OlfactoryProcessingEngine();
const lowOdor = olfactory.step({ dtMs: 10, odorIntensity: 0.2, molecularComplexity: 0.2, concentration: 0.2, familiarity: 0.8 });
const highOdor = olfactory.step({ dtMs: 10, odorIntensity: 0.9, molecularComplexity: 0.8, concentration: 0.9, familiarity: 0.2, attentionGain: 0.9 });
assert(highOdor.olfactoryBulbDrive > lowOdor.olfactoryBulbDrive, 'Phase 43: stronger odor must increase bulb drive');
assert(highOdor.noveltyDrive > lowOdor.noveltyDrive, 'Phase 43: novelty must increase with unfamiliar odor');
olfactory.reset();
assert(olfactory.getState().receptorDrive === 0, 'Phase 43: reset must clear olfactory state');

const amygdala = new AmygdalaValenceSalienceEngine();
const neutral = amygdala.step({ dtMs: 10, sensorySalience: 0.3, threatCue: 0.1, rewardCue: 0.1, uncertainty: 0.1, hippocampalContext: 0.3, olfactoryAssociation: 0.2, dopamineUm: 0.05, norepinephrineUm: 0.05, serotoninUm: 0.1 });
const threat = amygdala.step({ dtMs: 10, sensorySalience: 0.8, threatCue: 0.9, rewardCue: 0.05, uncertainty: 0.8, hippocampalContext: 0.4, olfactoryAssociation: 0.7, dopamineUm: 0.05, norepinephrineUm: 0.6, serotoninUm: 0.1 });
assert(threat.threatDrive > neutral.threatDrive, 'Phase 44: threat cue must increase threat drive');
assert(threat.autonomicDefenseDrive > neutral.autonomicDefenseDrive, 'Phase 44: threat must increase autonomic defense drive');
amygdala.reset();
assert(amygdala.getState().centralAmygdalaOutput === 0, 'Phase 44: reset must clear amygdala state');

const hypothalamus = new HypothalamicHomeostasisEngine();
const balanced = hypothalamus.step({ dtMs: 10, energyAvailability: 0.95, glucoseAvailability: 0.95, osmolarityFraction: 0.05, coreTemperatureFraction: 0.5, sleepFraction: 0.3, stressDrive: 0.05, arousal: 0.4 });
const depleted = hypothalamus.step({ dtMs: 10, energyAvailability: 0.2, glucoseAvailability: 0.25, osmolarityFraction: 0.8, coreTemperatureFraction: 0.8, sleepFraction: 0.1, stressDrive: 0.7, arousal: 0.8 });
assert(depleted.hungerDrive > balanced.hungerDrive, 'Phase 45: energy deficit must increase hunger drive');
assert(depleted.thirstDrive > balanced.thirstDrive, 'Phase 45: osmotic drive must increase thirst');
assert(depleted.homeostaticError > balanced.homeostaticError, 'Phase 45: internal error must increase');
hypothalamus.reset();
assert(hypothalamus.getState().homeostaticError === 0, 'Phase 45: reset must clear homeostatic state');

const circuit = new NeuralCircuit();
circuit.addNeuron('pyramidal', true, 'Pyramidal');
const state = circuit.step(1);
assert(state.olfactory.olfactoryBulbDrive > 0, 'Integrated circuit must expose olfactory state');
assert(state.amygdala.centralAmygdalaOutput >= 0, 'Integrated circuit must expose amygdala state');
assert(state.hypothalamicHomeostasis.homeostaticError >= 0, 'Integrated circuit must expose hypothalamic state');
circuit.reset();
assert(circuit.getOlfactory().getState().olfactoryBulbDrive === 0, 'Integrated reset must clear olfactory state');
assert(circuit.getAmygdala().getState().centralAmygdalaOutput === 0, 'Integrated reset must clear amygdala state');
assert(circuit.getHypothalamicHomeostasis().getState().homeostaticError === 0, 'Integrated reset must clear hypothalamic state');

console.log('Phase 43-45 verification passed.');
