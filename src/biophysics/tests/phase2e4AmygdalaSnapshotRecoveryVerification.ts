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

if (JSON.stringify(restoredSnapshot.state.amygdalaState) !== JSON.stringify(snapshot.state.amygdalaState)) {
  throw new Error('Amygdala state did not survive snapshot recovery.');
}

const invalid = { ...snapshot.state.amygdalaState, fearLevel: 2 };
let rejected = false;
try {
  restored.hydrateAmygdalaState(invalid);
} catch {
  rejected = true;
}
if (!rejected) throw new Error('Invalid amygdala state was accepted.');

console.log('Phase 2E-4 amygdala snapshot recovery verification: GREEN');
