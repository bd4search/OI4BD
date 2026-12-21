import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const digest = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
async function run(input: Record<string, unknown>): Promise<any> {
  const child = fork(fileURLToPath(new URL('../documentWorker.mjs', import.meta.url)), [], {
    execArgv: ['--max-old-space-size=512'], windowsHide: true, serialization: 'advanced',
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  });
  try {
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Text trace worker exceeded 60 second budget')), 60000);
      child.on('error', error => { clearTimeout(timer); reject(error); });
      child.on('exit', (code, signal) => { clearTimeout(timer); reject(new Error(`Worker exited without result: ${code}/${signal}`)); });
      child.on('message', (message: any) => {
        if (message.type === 'result') { clearTimeout(timer); resolve(message); }
        if (message.type === 'failed') { clearTimeout(timer); reject(new Error(message.error)); }
      });
      child.send(input);
    });
  } finally { if (child.exitCode === null) { child.kill(); await new Promise<void>(resolve => child.once('exit', () => resolve())); } }
}

test('large-text batches checkpoint learned cellular state and resume without trace loss or stale seed reuse', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-trace-continuity-'));
  try {
    const sourcePath = path.join(root, 'source.txt'), artifacts = path.join(root, 'artifacts');
    fs.mkdirSync(artifacts);
    const legacyPath = path.join(artifacts, 'learning-1.json');
    fs.writeFileSync(legacyPath, 'legacy-v1-checkpoint-preserved');
    // Text-only test: no image/OCR work and no production person/registry access.
    const first = 'Mitochondria generate ATP for cellular ion transport.\n'.repeat(2100);
    const second = 'Hippocampus supports encoding and retrieval of memories.\n'.repeat(600);
    const text = first + second; fs.writeFileSync(sourcePath, text);
    const seed = { version: 2, concepts: [], hippocampus: {} };
    const input = { sourcePath, sourceSha256: digest(text), title: 'Trace continuity fixture',
      fileType: 'text/plain', artifactDirectory: artifacts, cellular: seed };
    const result = await run(input);
    assert.ok(result.documents.length >= 2);
    const caches = fs.readdirSync(artifacts).filter(name => /^learning-v2-\d+\.json$/.test(name))
      .sort((a, b) => Number(a.match(/(\d+)\.json$/)![1]) - Number(b.match(/(\d+)\.json$/)![1]));
    assert.equal(caches.length, result.documents.length);
    const checkpoints = caches.map(file => JSON.parse(fs.readFileSync(path.join(artifacts, file), 'utf8')));
    assert.notDeepEqual(checkpoints[0].cellular, seed);
    assert.deepEqual(result.cellular, checkpoints.at(-1).cellular);
    assert.ok(result.cellular.concepts.length > 0);
    for (const concept of checkpoints[0].cellular.concepts) {
      const retained = result.cellular.concepts.find((entry: any) => entry.conceptId === concept.conceptId);
      assert.ok(retained, 'First part concept must survive subsequent part imports');
      assert.ok(retained.encodingCount >= concept.encodingCount);
    }
    const mtimes = caches.map(name => fs.statSync(path.join(artifacts, name)).mtimeMs);
    const resumed = await run(input);
    assert.deepEqual(resumed.cellular, result.cellular);
    assert.deepEqual(caches.map(name => fs.statSync(path.join(artifacts, name)).mtimeMs), mtimes);
    assert.equal(fs.readFileSync(legacyPath, 'utf8'), 'legacy-v1-checkpoint-preserved');
    await assert.rejects(() => run({ ...input, cellular: { ...seed, version: 3 } }), /differs from source/);
    const corruptPath = path.join(artifacts, caches[0]);
    checkpoints[0].cellular.version = 999;
    fs.writeFileSync(corruptPath, JSON.stringify(checkpoints[0]));
    await assert.rejects(() => run(input), /integrity mismatch/);
    // No source, final state or real person data is overwritten when integrity validation fails.
    assert.equal(fs.readFileSync(sourcePath, 'utf8'), text);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
