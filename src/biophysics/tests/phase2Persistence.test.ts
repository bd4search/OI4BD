import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { LocalTransactionalPersistence } from '../LocalTransactionalPersistence';

let tempCounter = 0;
function tempDirectory(): string {
  const directory = path.join(process.cwd(), 'data', '.phase2-test-' + process.pid + '-' + tempCounter++);
  fs.rmSync(directory, { recursive: true, force: true });
  fs.mkdirSync(directory, { recursive: true });
  return directory;
}
function cleanup(directory: string): void {
  fs.rmSync(directory, { recursive: true, force: true });
}

test('clean restart recovers a snapshot and event sequence', () => {
  const directory = tempDirectory();
  try {
    const first = new LocalTransactionalPersistence(directory, { forceFallback: true });
    first.saveSnapshot('brain', { counter: 7, phase: 'wake' });
    first.recordEvent('cycle-1', 'cognitive-cycle', { cycleId: 'cycle-1' });
    first.close();

    const restarted = new LocalTransactionalPersistence(directory, { forceFallback: true });
    const snapshot = restarted.loadSnapshot<{ counter: number; phase: string }>('brain');
    const status = restarted.getRecoveryStatus();
    assert.deepEqual(snapshot?.payload, { counter: 7, phase: 'wake' });
    assert.equal(status.recovered, true);
    assert.ok(status.replayedEvents >= 2);
  } finally {
    cleanup(directory);
  }
});

test('journal-only recovery reconstructs the latest snapshot', () => {
  const directory = tempDirectory();
  try {
    const first = new LocalTransactionalPersistence(directory, { forceFallback: true });
    first.saveSnapshot('brain', { counter: 11 });
    const snapshotPath = first.getPaths().snapshotPath;
    first.close();
    fs.unlinkSync(snapshotPath);

    const restarted = new LocalTransactionalPersistence(directory, { forceFallback: true });
    assert.deepEqual(restarted.loadSnapshot<{ counter: number }>('brain')?.payload, { counter: 11 });
    assert.equal(restarted.getRecoveryStatus().recovered, true);
  } finally {
    cleanup(directory);
  }
});

test('duplicate event IDs are idempotent and do not advance sequence', () => {
  const directory = tempDirectory();
  try {
    const persistence = new LocalTransactionalPersistence(directory, { forceFallback: true });
    const first = persistence.recordEvent('same-event', 'sensor-input', { value: 1 });
    const duplicate = persistence.recordEvent('same-event', 'sensor-input', { value: 1 });
    assert.equal(first.duplicate, false);
    assert.equal(duplicate.duplicate, true);
    assert.equal(duplicate.sequence, first.sequence);
    assert.equal(persistence.getRecoveryStatus().lastSequence, first.sequence);
  } finally {
    cleanup(directory);
  }
});

test('interrupted snapshot temp file does not replace the last atomic snapshot', () => {
  const directory = tempDirectory();
  try {
    const persistence = new LocalTransactionalPersistence(directory, { forceFallback: true });
    persistence.saveSnapshot('brain', { counter: 3 });
    const snapshotPath = persistence.getPaths().snapshotPath;
    fs.writeFileSync(snapshotPath + '.tmp', '{"schemaVersion":999,"corrupt":true}', 'utf8');
    persistence.close();

    const restarted = new LocalTransactionalPersistence(directory, { forceFallback: true });
    assert.deepEqual(restarted.loadSnapshot<{ counter: number }>('brain')?.payload, { counter: 3 });
  } finally {
    cleanup(directory);
  }
});

test('corrupted final journal line is quarantined while valid events replay', () => {
  const directory = tempDirectory();
  try {
    const first = new LocalTransactionalPersistence(directory, { forceFallback: true });
    first.recordEvent('valid-event', 'life-event', { ok: true });
    const journalPath = first.getPaths().journalPath;
    first.close();
    fs.appendFileSync(journalPath, '{"schemaVersion":1,"sequence":999,"broken":true}\n', 'utf8');

    const restarted = new LocalTransactionalPersistence(directory, { forceFallback: true });
    const status = restarted.getRecoveryStatus();
    assert.ok(status.replayedEvents >= 1);
    assert.equal(status.quarantinedLines, 1);
    assert.equal(fs.readdirSync(directory).some((name) => name.includes('.corrupt.')), true);
  } finally {
    cleanup(directory);
  }
});

test('recovery status exposes schema, backend, sequence and error counters', () => {
  const directory = tempDirectory();
  try {
    const persistence = new LocalTransactionalPersistence(directory, { forceFallback: true });
    const status = persistence.getRecoveryStatus();
    assert.equal(status.schemaVersion, 1);
    assert.equal(status.backend, 'json-journal');
    assert.equal(typeof status.lastRecoveryAt, 'string');
    assert.equal(typeof status.lastSequence, 'number');
    assert.equal(typeof status.quarantinedLines, 'number');
    assert.equal(status.lastError, null);
  } finally {
    cleanup(directory);
  }
});