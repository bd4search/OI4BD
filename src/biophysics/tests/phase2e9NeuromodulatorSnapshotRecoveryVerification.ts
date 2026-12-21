import { OrganicBrain } from '../OrganicBrain';

const source = new OrganicBrain();
source.triggerDopamineReward(0.75);
source.triggerAcetylcholineAttention(0.45);
source.step(1, new Map([['Visual_Afferent', 5]]), 0, 0.7);
const snapshot = source.exportState();
const expected = snapshot.state.neuromodulators;

const restored = new OrganicBrain();
restored.step(1, new Map(), 0, 0);
restored.restoreHydratableSnapshot(snapshot);
const actual = restored.exportState().state.neuromodulators;

for (const field of ['dopamineUm', 'serotoninUm', 'acetylcholineUm', 'norepinephrineUm'] as const) {
  if (actual[field] !== expected[field]) {
    throw new Error(`Neuromodulator ${field} did not survive snapshot recovery.`);
  }
}

const invalid = { ...expected, dopamineUm: Number.NaN };
let rejected = false;
try {
  restored.hydrateNeuromodulatorState(invalid);
} catch {
  rejected = true;
}
if (!rejected) throw new Error('Invalid neuromodulator state was accepted.');

console.log('Phase 2E-9 neuromodulator snapshot recovery verification: GREEN');
