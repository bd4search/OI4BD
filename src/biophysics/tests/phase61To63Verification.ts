import { GustatoryProcessingEngine } from '../GustatoryProcessingEngine';
import { VestibularProcessingEngine } from '../VestibularProcessingEngine';
import { NociceptiveProcessingEngine } from '../NociceptiveProcessingEngine';
import { NeuralCircuit61to63 } from '../NeuralCircuit61to63';

const assert = (value: boolean, message: string): void => {
  if (!value) throw new Error(message);
};

const gustatory = new GustatoryProcessingEngine();
const g0 = gustatory.getState();
const g1 = gustatory.step({
  dtMs: 20,
  sweet: 1,
  salty: 0.2,
  sour: 0.1,
  bitter: 0,
  umami: 0.8,
  trigeminalChemosensory: 0,
  attentionGain: 1,
  prediction: 0,
  satiety: 0,
});
assert(g1.tasteIntensity > g0.tasteIntensity, 'Phase 61: taste input must increase taste intensity');
assert(g1.insularTasteDrive > 0, 'Phase 61: gustatory relay must reach insular state');
gustatory.reset();
assert(gustatory.getState().tasteIntensity === 0, 'Phase 61: reset failed');

const vestibular = new VestibularProcessingEngine();
const v0 = vestibular.getState();
const v1 = vestibular.step({
  dtMs: 20,
  yaw: 1,
  pitch: 0.3,
  roll: 0.2,
  linearAcceleration: 0.4,
  gravityReference: 0.5,
  visualMotion: 0.2,
  proprioception: 0.4,
  attentionGain: 1,
  prediction: 0.5,
});
assert(v1.angularVelocity > v0.angularVelocity, 'Phase 62: angular motion must increase vestibular angular velocity');
assert(v1.vestibularCerebellarDrive > 0, 'Phase 62: vestibular state must drive cerebellar integration');
vestibular.reset();
assert(vestibular.getState().angularVelocity === 0, 'Phase 62: reset failed');

const nociceptive = new NociceptiveProcessingEngine();
const n0 = nociceptive.getState();
const n1 = nociceptive.step({
  dtMs: 20,
  thermal: 0.8,
  mechanical: 0.7,
  chemical: 0.5,
  tissueThreat: 0.8,
  attentionGain: 1,
  amygdalaSalience: 0.7,
  descendingInhibition: 0.1,
  prediction: 0,
});
assert(n1.painIntensity > n0.painIntensity, 'Phase 63: nociceptive input must increase pain intensity');
assert(n1.protectiveMotorDrive > 0, 'Phase 63: nociceptive state must produce protective motor drive');
nociceptive.reset();
assert(nociceptive.getState().painIntensity === 0, 'Phase 63: reset failed');

const circuit = new NeuralCircuit61to63();
const integrated = circuit.step(10, new Map(), {
  gustatory: { sweet: 1, umami: 0.8 },
  vestibular: { yaw: 0.7, pitch: 0.2, roll: 0.1 },
  nociceptive: { thermal: 0.7, mechanical: 0.5, tissueThreat: 0.6 },
});
assert(integrated.gustatory.insularTasteDrive > 0, 'Integrated Phase 61 state missing');
assert(integrated.vestibular.vestibularCerebellarDrive > 0, 'Integrated Phase 62 state missing');
assert(integrated.nociceptive.corticalPainSalience > 0, 'Integrated Phase 63 state missing');

circuit.reset();
const resetState = circuit.step(1);
assert(resetState.gustatory.tasteIntensity < 0.01, 'Integrated Phase 61 reset failed');
assert(resetState.vestibular.angularVelocity < 0.01, 'Integrated Phase 62 reset failed');
assert(resetState.nociceptive.painIntensity < 0.01, 'Integrated Phase 63 reset failed');

console.log('Phase 61-63 verification passed.');
