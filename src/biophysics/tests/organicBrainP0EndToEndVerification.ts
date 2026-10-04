import { OrganicBrain } from '../OrganicBrain';

const finite = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
const bounded = (v: number, min = 0, max = 1): boolean =>
  finite(v) && v >= min - 1e-9 && v <= max + 1e-9;

const brain = new OrganicBrain();
brain.setBiologicalAgeDays(9000);

let observedPropagation = false;
let last = brain.step(
  1,
  new Map([
    ['Visual_Afferent', 8],
    ['Somatosensory_Afferent', 4],
    ['Auditory_Afferent', 2],
  ]),
  0.15,
  0.75,
);

for (let i = 0; i < 1200; i++) {
  last = brain.step(
    1,
    new Map([
      ['Visual_Afferent', 8],
      ['Somatosensory_Afferent', 4],
      ['Auditory_Afferent', 2],
    ]),
    i > 400 ? 0.25 : 0.15,
    0.75,
  );

  const s = [
    last.thalamocorticalGating,
    last.thalamusState.sensoryRelay,
    last.thalamusState.thalamicIntegration,
    last.corticalLaminarState.layer4Entry,
    last.corticalLaminarState.laminarIntegration,
    last.brainstemState.ascendingArousalDrive,
    last.distributedConnectomeState.networkIntegration,
    last.distributedConnectomeState.causalClosure,
    last.developmentalPlasticityState.structuralPlasticity,
    last.wholeBrainAtpPercentage,
  ];

  if (s.some((v) => !finite(v))) throw new Error('OrganicBrain P0 end-to-end produced non-finite state');
  if (!bounded(last.thalamocorticalGating)) throw new Error('Thalamocortical gate out of bounds');
  if (!bounded(last.thalamusState.thalamicIntegration)) throw new Error('Thalamus integration out of bounds');
  if (!bounded(last.corticalLaminarState.laminarIntegration)) throw new Error('Laminar integration out of bounds');
  if (!bounded(last.brainstemState.ascendingArousalDrive)) throw new Error('Brainstem arousal out of bounds');
  if (!bounded(last.distributedConnectomeState.causalClosure)) throw new Error('Connectome closure out of bounds');

  if (
    last.brainstemState.ascendingArousalDrive > 0 &&
    last.thalamusState.sensoryRelay > 0 &&
    last.corticalLaminarState.layer4Entry > 0 &&
    last.distributedConnectomeState.networkIntegration > 0
  ) {
    observedPropagation = true;
  }
}

if (!observedPropagation) {
  throw new Error('P0 causal propagation did not reach brainstem → thalamus → cortex → connectome');
}

const preResetTime = last.timeMs;
if (preResetTime <= 0) throw new Error('OrganicBrain did not advance');

brain.reset();
const reset = brain.step(1, new Map(), 0, 0.5);

if (reset.timeMs !== 1) throw new Error('OrganicBrain reset time failed');
if (reset.thalamusState.thalamocorticalGate !== 0) throw new Error('Thalamus reset failed');
if (reset.corticalLaminarState.layer4Entry !== 0) throw new Error('Cortical laminar reset failed');
if (reset.brainstemState.ascendingArousalDrive !== 0) throw new Error('Brainstem reset failed');
if (reset.distributedConnectomeState.causalClosure !== 0) throw new Error('Connectome reset failed');
if (reset.developmentalPlasticityState.stage !== 'adult') {
  throw new Error('OrganicBrain reset unexpectedly changed biological age regime');
}

console.log('OrganicBrain P0 end-to-end verification: GREEN');
