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

if (JSON.stringify(restoredSnapshot.state.thalamusState) !== JSON.stringify(snapshot.state.thalamusState)) {
  throw new Error('Thalamic state did not survive snapshot recovery.');
}

const invalid = structuredClone(snapshot.state.thalamusState);
invalid.nuclei = {};
let rejected = false;
try {
  restored.hydrateThalamusState(invalid);
} catch {
  rejected = true;
}
if (!rejected) throw new Error('Invalid thalamic state was accepted.');

console.log('Phase 2E-3 thalamic snapshot recovery verification: GREEN');
