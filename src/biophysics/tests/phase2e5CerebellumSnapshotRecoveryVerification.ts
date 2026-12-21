import { OrganicBrain } from '../OrganicBrain';

const source = new OrganicBrain();
source.step(1, new Map([
  ['Visual_Afferent', 8],
  ['Somatosensory_Afferent', 4],
  ['Auditory_Afferent', 2],
]), 0.15, 0.75);
const snapshot = source.exportState();

const restored = new OrganicBrain();
restored.step(1, new Map(), 0, 0);
restored.restoreHydratableSnapshot(snapshot);
const restoredSnapshot = restored.exportState();

if (JSON.stringify(restoredSnapshot.state.cerebellumState) !== JSON.stringify(snapshot.state.cerebellumState)) {
  throw new Error('Cerebellum state did not survive snapshot recovery.');
}

const invalid = structuredClone(snapshot.state.cerebellumState);
invalid.parallelFiberWeights[0] = 2;
let rejected = false;
try {
  restored.hydrateCerebellumState(invalid);
} catch {
  rejected = true;
}
if (!rejected) throw new Error('Invalid cerebellum state was accepted.');

console.log('Phase 2E-5 cerebellum snapshot recovery verification: GREEN');
