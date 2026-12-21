import { OrganicBrain } from '../OrganicBrain';

const assertDeepEqual = (label: string, actual: unknown, expected: unknown): void => {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`Recovery mismatch in ${label}`);
  }
};

const source = new OrganicBrain();
const sourceState = source.step(
  1,
  new Map([
    ['Visual_Afferent', 8],
    ['Somatosensory_Afferent', 4],
    ['Auditory_Afferent', 2],
  ]),
  0.15,
  0.75,
);

const snapshot = source.exportState();

const restored = new OrganicBrain();
// Materialize a fresh runtime state first; hydration itself never advances dynamics.
restored.step(1, new Map(), 0, 0);

restored.hydrateCoreRuntimeState({
  timeMs: snapshot.state.timeMs,
  isSleeping: snapshot.state.isSleeping,
  thalamocorticalGating: snapshot.state.thalamocorticalGating,
});
restored.hydrateCorticalLaminarState(snapshot.state.corticalLaminarState);
restored.hydrateHippocampalEngramState(snapshot.state.hippocampusState);

const restoredSnapshot = restored.exportState();

assertDeepEqual('core runtime', {
  timeMs: restoredSnapshot.state.timeMs,
  isSleeping: restoredSnapshot.state.isSleeping,
  thalamocorticalGating: restoredSnapshot.state.thalamocorticalGating,
}, {
  timeMs: snapshot.state.timeMs,
  isSleeping: snapshot.state.isSleeping,
  thalamocorticalGating: snapshot.state.thalamocorticalGating,
});

assertDeepEqual(
  'cortical laminar state',
  restoredSnapshot.state.corticalLaminarState,
  snapshot.state.corticalLaminarState,
);

assertDeepEqual(
  'hippocampal engram state',
  restoredSnapshot.state.hippocampusState,
  snapshot.state.hippocampusState,
);

if (sourceState.timeMs !== snapshot.state.timeMs) {
  throw new Error('Snapshot time diverged from source state');
}

console.log('Phase 2D-5 persistence/recovery verification: GREEN');
