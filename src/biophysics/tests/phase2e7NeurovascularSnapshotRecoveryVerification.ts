import { OrganicBrain } from '../OrganicBrain';

const source = new OrganicBrain();
source.step(1, new Map([
  ['Visual_Afferent', 8],
  ['Somatosensory_Afferent', 4],
]), 0.15, 0.75);
source.step(1, new Map([['Visual_Afferent', 5]]), 0, 0.6);
const snapshot = source.exportState();

const restored = new OrganicBrain();
restored.step(1, new Map(), 0, 0);
restored.restoreHydratableSnapshot(snapshot);
const restoredSnapshot = restored.exportState();

if (JSON.stringify(restoredSnapshot.state.neurovascularState) !== JSON.stringify(snapshot.state.neurovascularState)) {
  throw new Error('Neurovascular state did not survive snapshot recovery.');
}

const invalid = {
  ...snapshot.state.neurovascularState,
  tightJunctionIntegrityPercentage: 101,
};
let rejected = false;
try {
  restored.hydrateNeurovascularState(invalid);
} catch {
  rejected = true;
}
if (!rejected) throw new Error('Invalid neurovascular state was accepted.');

console.log('Phase 2E-7 neurovascular snapshot recovery verification: GREEN');
