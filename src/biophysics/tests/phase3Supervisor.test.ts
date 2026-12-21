import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { OrganicBrain } from '../OrganicBrain';
import { OrganicBrainSupervisor } from '../OrganicBrainSupervisor';
import { LocalTransactionalPersistence } from '../LocalTransactionalPersistence';

let counter = 0;
function tempDirectory(): string {
  const directory = path.join(
    process.cwd(),
    'data',
    '.phase3-test-' + process.pid + '-' + counter++,
  );
  fs.rmSync(directory, { recursive: true, force: true });
  fs.mkdirSync(directory, { recursive: true });
  return directory;
}

test('automatic recovery restores a local snapshot and is cooldown bounded', () => {
  const directory = tempDirectory();
  try {
    const persistence = new LocalTransactionalPersistence(directory, { forceFallback: true });
    const brain = new OrganicBrain();
    brain.step(0.1);
    persistence.saveSnapshot('organic-brain', brain.exportState());

    const supervisor = new OrganicBrainSupervisor(brain, persistence, {
      failureThreshold: 2,
      cooldownMs: 60_000,
      windowMs: 60_000,
      maxRecoveriesPerWindow: 3,
    });

    assert.equal(supervisor.recordHeartbeatFailure(new Error('first')), false);
    assert.equal(supervisor.recordHeartbeatFailure(new Error('second')), true);

    const recovered = supervisor.recover('automatic-heartbeat-failure');
    assert.equal(recovered.recovered, true);
    assert.equal(recovered.outcome, 'recovered');
    assert.equal(supervisor.getStatus().totalRecoveries, 1);

    const deferred = supervisor.recover('manual');
    assert.equal(deferred.recovered, false);
    assert.equal(deferred.outcome, 'cooldown');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('recovery window limits repeated attempts', () => {
  const directory = tempDirectory();
  try {
    const persistence = new LocalTransactionalPersistence(directory, { forceFallback: true });
    const brain = new OrganicBrain();
    brain.step(0.1);
    persistence.saveSnapshot('organic-brain', brain.exportState());

    const supervisor = new OrganicBrainSupervisor(brain, persistence, {
      cooldownMs: 0,
      windowMs: 60_000,
      maxRecoveriesPerWindow: 1,
    });

    assert.equal(supervisor.recover('manual').recovered, true);
    const limited = supervisor.recover('manual');
    assert.equal(limited.recovered, false);
    assert.equal(limited.outcome, 'rate-limited');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('missing snapshot never mutates live state', () => {
  const directory = tempDirectory();
  try {
    const persistence = new LocalTransactionalPersistence(directory, { forceFallback: true });
    const brain = new OrganicBrain();
    const supervisor = new OrganicBrainSupervisor(brain, persistence);

    const result = supervisor.recover('manual');
    assert.equal(result.recovered, false);
    assert.equal(result.outcome, 'no-snapshot');
    assert.equal(supervisor.getStatus().totalRecoveryAttempts, 1);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});
