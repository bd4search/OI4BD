import { OrganicBrain } from '../OrganicBrain';

const assertDeepEqual = (label: string, actual: unknown, expected: unknown): void => {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`Snapshot recovery mismatch in ${label}`);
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
// Materialize a state before hydration; restoreHydratableSnapshot never advances dynamics.
restored.step(1, new Map(), 0, 0);
restored.restoreHydratableSnapshot(snapshot);

const restoredSnapshot = restored.exportState();

assertDeepEqual(
  'core runtime',
  {
    timeMs: restoredSnapshot.state.timeMs,
    isSleeping: restoredSnapshot.state.isSleeping,
    thalamocorticalGating: restoredSnapshot.state.thalamocorticalGating,
  },
  {
    timeMs: snapshot.state.timeMs,
    isSleeping: snapshot.state.isSleeping,
    thalamocorticalGating: snapshot.state.thalamocorticalGating,
  },
);

assertDeepEqual(
  'hippocampal engram state',
  restoredSnapshot.state.hippocampusState,
  snapshot.state.hippocampusState,
);

assertDeepEqual(
  'cortical laminar state',
  restoredSnapshot.state.corticalLaminarState,
  snapshot.state.corticalLaminarState,
);

if (sourceState.timeMs !== snapshot.state.timeMs) {
  throw new Error('Snapshot time diverged from source state');
}

let invalidSnapshotRejected = false;
try {
  restored.restoreHydratableSnapshot({} as never);
} catch {
  invalidSnapshotRejected = true;
}

if (!invalidSnapshotRejected) {
  throw new Error('Invalid OrganicBrain snapshot was accepted');
}

console.log('Phase 2E-2 snapshot recovery coordinator verification: GREEN');
