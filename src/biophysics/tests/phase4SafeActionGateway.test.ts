import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { SafeActionExecutionEngine } from '../SafeActionExecutionEngine';

let counter = 0;
function tempPath(): string {
  const directory = path.join(process.cwd(), 'data', '.phase4-action-test-' + process.pid + '-' + counter++);
  fs.rmSync(directory, { recursive: true, force: true });
  fs.mkdirSync(directory, { recursive: true });
  return path.join(directory, 'action-state.json');
}

function plan(actions: unknown[]) {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    goal: 'test-safe-gateway',
    confidence: 0.8,
    actions,
    status: 'planned',
  } as any;
}

test('safe gateway executes only risk-free actions and retains risky actions for approval', () => {
  const storagePath = tempPath();
  try {
    const engine = new SafeActionExecutionEngine(storagePath);
    const results = engine.execute(plan([
      { id: 'safe-1', kind: 'inspect-memory', description: 'local read', risk: 'none', priority: 1 },
      { id: 'risky-1', kind: 'request-context', description: 'needs approval', risk: 'low', priority: 2 },
    ]));

    assert.equal(results.length, 2);
    assert.equal(results[0].status, 'executed');
    assert.equal(results[1].status, 'awaiting-approval');
    assert.equal(engine.getState().executions, 1);
    assert.equal(engine.getState().journalEntries, 2);
  } finally {
    fs.rmSync(path.dirname(storagePath), { recursive: true, force: true });
  }
});

test('safe gateway rejects malformed, unknown-risk and oversized plans', () => {
  const storagePath = tempPath();
  try {
    const engine = new SafeActionExecutionEngine(storagePath);

    assert.deepEqual(engine.execute(plan([
      { id: '', kind: 'bad', description: 'missing id', risk: 'none', priority: 1 },
    ])), []);
    assert.match(engine.getState().lastError ?? '', /every action needs an id/);

    assert.deepEqual(engine.execute(plan([
      { id: 'unknown-risk', kind: 'bad', description: 'unknown risk', risk: 'remote-write', priority: 1 },
    ])), []);
    assert.match(engine.getState().lastError ?? '', /unknown risk/);

    const oversized = Array.from({ length: 33 }, (_, index) => ({
      id: 'action-' + index,
      kind: 'observe',
      description: 'bounded',
      risk: 'none',
      priority: index,
    }));
    assert.deepEqual(engine.execute(plan(oversized)), []);
    assert.match(engine.getState().lastError ?? '', /maximum 32 actions exceeded/);
  } finally {
    fs.rmSync(path.dirname(storagePath), { recursive: true, force: true });
  }
});
