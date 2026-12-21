import { OrganicBrain } from '../OrganicBrain';
import { PersonBrainSessionEngine } from '../PersonBrainSessionEngine';

const template = new OrganicBrain();
const sessions = new PersonBrainSessionEngine(template);

const alice = sessions.get('person-a');
const bob = sessions.get('person-b');

if (alice === bob) throw new Error('Phase 3 failed: person sessions share cognitive container');
if (sessions.getBrain('person-a') === sessions.getBrain('person-b')) {
  throw new Error('Phase 3 failed: Person A and Person B share OrganicBrain instance');
}

if (alice.cortex === bob.cortex) {
  throw new Error('Phase 3 failed: cortical state is shared between people');
}

const aliceBrain = sessions.getBrain('person-a');
const bobBrain = sessions.getBrain('person-b');

aliceBrain.stimulateSensoryNeuron('Sensory_A1', 16);
const aliceState = aliceBrain.step(1);
const bobState = bobBrain.step(1);
aliceBrain.step(1);

if (aliceBrain === bobBrain || aliceBrain.getOscillator() === bobBrain.getOscillator()) {
  throw new Error('Phase 3 failed: biological runtime components are shared');
}

if (aliceBrain.step(1).timeMs === bobState.timeMs) {
  throw new Error('Phase 3 failed: biological clocks are coupled');
}

aliceBrain.triggerDopamineReward(1);
const aliceAfterReward = aliceBrain.step(1);
const bobAfterReward = bobBrain.step(1);

if (aliceAfterReward.neuromodulators.dopamineUm === bobAfterReward.neuromodulators.dopamineUm) {
  throw new Error('Phase 3 failed: neuromodulator state leaked across people');
}

const aliceAgain = sessions.get('person-a');
const bobAgain = sessions.get('person-b');

if (aliceAgain.cognitive !== alice.cognitive || bobAgain.cognitive !== bob.cognitive) {
  throw new Error('Phase 3 failed: person-scoped cognitive engines are not stable');
}

sessions.save();

const third = sessions.get('person-c');
if (third === alice || sessions.getBrain('person-c') === aliceBrain) {
  throw new Error('Phase 3 failed: new people do not receive independent brain instances');
}

console.log('Phase 3 individual OrganicBrain isolation verification: PASS');
