import { OrganicBrain } from '../OrganicBrain';

const source = new OrganicBrain();
source.step(1, new Map([
  ['Visual_Afferent', 8],
  ['Somatosensory_Afferent', 4],
  ['Auditory_Afferent', 2],
]), 0.15, 0.75);
// Keep the full 1500 ms trajectory, respecting the controller's <=100 ms frame budget.
for(let i=0;i<15;i++)source.step(100, new Map(), 0, 0);
const snapshot = source.exportState();
if(snapshot.state.timeMs!==1501)throw new Error('Hypothalamus fixture lost elapsed simulation time.');

const restored = new OrganicBrain();
restored.step(1, new Map(), 0, 0);
restored.restoreHydratableSnapshot(snapshot);
const restoredSnapshot = restored.exportState();

if (JSON.stringify(restoredSnapshot.state.hypothalamusState) !== JSON.stringify(snapshot.state.hypothalamusState)) {
  throw new Error('Hypothalamus state did not survive snapshot recovery.');
}

const invalid = { ...snapshot.state.hypothalamusState, circadianPhaseHours: 24 };
let rejected = false;
try {
  restored.hydrateHypothalamusState(invalid);
} catch {
  rejected = true;
}
if (!rejected) throw new Error('Invalid hypothalamus state was accepted.');

console.log('Phase 2E-6 hypothalamus snapshot recovery verification: GREEN');
