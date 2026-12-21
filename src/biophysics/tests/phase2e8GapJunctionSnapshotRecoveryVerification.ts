import { OrganicBrain } from '../OrganicBrain';

const source = new OrganicBrain();
source.step(1, new Map([
  ['Visual_Afferent', 8],
  ['Somatosensory_Afferent', 4],
]), 0.15, 0.75);
const snapshot = source.exportState();

const restored = new OrganicBrain();
restored.step(1, new Map(), 0, 0);
restored.restoreHydratableSnapshot(snapshot);
const restoredSnapshot = restored.exportState();

if (JSON.stringify(restoredSnapshot.state.gapJunctionState) !== JSON.stringify(snapshot.state.gapJunctionState)) {
  throw new Error('Gap-junction state did not survive snapshot recovery.');
}

const invalid = { ...snapshot.state.gapJunctionState, phaseSynchronyIndex: 1.1 };
let rejected = false;
try {
  restored.hydrateGapJunctionState(invalid);
} catch {
  rejected = true;
}
if (!rejected) throw new Error('Invalid gap-junction state was accepted.');

console.log('Phase 2E-8 gap-junction snapshot recovery verification: GREEN');
