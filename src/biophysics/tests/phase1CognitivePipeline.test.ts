import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { BrainMutationScheduler } from '../BrainMutationScheduler';
import { CognitivePipelineEngine } from '../CognitivePipelineEngine';

test('canonical pipeline emits typed cycle metadata and all core stages', () => {
  const services = {
    perception: { observe: () => ({ predictionError: 0.1 }) },
    motivation: { decide: () => ({ activeGoal: 'test-goal' }) },
    actionPlanner: { plan: () => ({ actions: [] }) },
    autonomousLifeLoop: { enqueue: () => ({ id: 'event-1' }) },
    actionExecutor: { execute: () => [{ status: 'executed' }] },
    adaptiveLearning: { learn: () => ({ lastLesson: 'test-lesson', successfulActions: 1, blockedActions: 0 }) },
    selfModel: { reflect: () => ({ confidence: 0.8 }) },
    episodicMemory: { encode: () => ({ memoryId: 'memory-1' }) },
  } as any;
  const tracePath = path.join(process.cwd(), 'data', 'phase1-test-trace.jsonl');
  const pipeline = new CognitivePipelineEngine(services, tracePath);
  const first = pipeline.run({
    kind: 'life_event',
    eventType: 'phase1_test',
    payload: { source: 'local-test' },
    correlationId: 'corr-1',
    idempotencyKey: 'duplicate-1',
  });
  const duplicate = pipeline.run({
    kind: 'life_event',
    eventType: 'phase1_test',
    payload: { source: 'local-test' },
    correlationId: 'corr-1',
    idempotencyKey: 'duplicate-1',
  });

  assert.equal(first.status, 'completed');
  assert.equal(first.failures.length, 0);
  assert.equal(first.cycleId, duplicate.cycleId);
  assert.equal(duplicate.duplicate, true);
  assert.deepEqual(first.trace.map((entry) => entry.stage), [
    'perception', 'motivation', 'planning', 'enqueue',
    'execution', 'learning', 'self-model', 'memory',
  ]);

  if (fs.existsSync(tracePath)) fs.unlinkSync(tracePath);
});

test('shared mutation scheduler never overlaps concurrent cycles', async () => {
  const scheduler = new BrainMutationScheduler();
  let active = 0;
  let maximumActive = 0;
  const order: number[] = [];
  await Promise.all(Array.from({ length: 12 }, (_, index) => scheduler.run(`cycle-${index}`, async () => {
    active += 1;
    maximumActive = Math.max(maximumActive, active);
    await Promise.resolve();
    order.push(index);
    active -= 1;
  })));

  assert.equal(maximumActive, 1);
  assert.deepEqual(order, Array.from({ length: 12 }, (_, index) => index));
});

test('full diagnostics remains a read-only snapshot path', () => {
  const source = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');
  const start = source.indexOf("app.get('/api/brain/full-diagnostics'");
  const end = source.indexOf("// ==========================================", start + 10);
  const diagnostics = source.slice(start, end === -1 ? undefined : end);
  assert.doesNotMatch(diagnostics, /backendBrain\.step\(/);
  assert.match(diagnostics, /backendBrain\.exportState\(\)\.state/);
});