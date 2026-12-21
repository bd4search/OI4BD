import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { DocumentLearningEngine } from '../DocumentLearningEngine';
import { EngramPersistenceEngine } from '../EngramPersistenceEngine';

const originalCwd = process.cwd();
const sandbox = fs.mkdtempSync(
  path.join(os.tmpdir(), 'organic-engram-recovery-'),
);

function enterCase(name: string): string {
  const dir = path.join(sandbox, name);
  fs.mkdirSync(dir, { recursive: true });
  process.chdir(dir);
  fs.mkdirSync('data', { recursive: true });
  return path.resolve('data', 'organic_engram_snapshot.json');
}

function loadSnapshot(): boolean {
  const brain = new OrganicBrain();
  const cortex = new LinguisticCortex(brain);
  const docs = new DocumentLearningEngine(brain, cortex);
  return EngramPersistenceEngine.loadSnapshot(brain, cortex, docs);
}

try {
  // 1. Missing snapshot is a valid first-start condition.
  const missingPath = enterCase('missing');
  assert.equal(fs.existsSync(missingPath), false);
  assert.equal(loadSnapshot(), false);
  console.log('MISSING_SNAPSHOT_ALLOWS_FIRST_START_PASS');

  // 2. A valid snapshot produced by the real engine must reload.
  const validPath = enterCase('valid');
  const brain = new OrganicBrain();
  const cortex = new LinguisticCortex(brain);
  const docs = new DocumentLearningEngine(brain, cortex);
  assert.equal(
    EngramPersistenceEngine.saveSnapshot(brain, cortex, docs),
    true,
  );
  const validBytes = fs.readFileSync(validPath, 'utf8');
  assert.equal(loadSnapshot(), true);
  assert.equal(fs.readFileSync(validPath, 'utf8'), validBytes);
  console.log('VALID_SNAPSHOT_RELOAD_PRESERVES_BYTES_PASS');

  // 3. Empty snapshot must fail closed and remain untouched.
  const emptyPath = enterCase('empty');
  fs.writeFileSync(emptyPath, '', 'utf8');
  assert.throws(() => loadSnapshot(), /recovery failed|empty/i);
  assert.equal(fs.readFileSync(emptyPath, 'utf8'), '');
  console.log('EMPTY_SNAPSHOT_FAIL_CLOSED_PRESERVES_BYTES_PASS');

  // 4. Corrupt JSON must fail closed and preserve original bytes.
  const corruptPath = enterCase('corrupt');
  const corruptBytes = '{"version":"1.0-biological-engram",';
  fs.writeFileSync(corruptPath, corruptBytes, 'utf8');
  assert.throws(() => loadSnapshot(), /recovery failed/i);
  assert.equal(fs.readFileSync(corruptPath, 'utf8'), corruptBytes);
  console.log('CORRUPT_JSON_FAIL_CLOSED_PRESERVES_BYTES_PASS');

  // 5. A directory at the file path simulates a read failure.
  const unreadablePath = enterCase('unreadable');
  fs.mkdirSync(unreadablePath);
  assert.throws(() => loadSnapshot(), /recovery failed/i);
  assert.equal(fs.statSync(unreadablePath).isDirectory(), true);
  console.log('UNREADABLE_SNAPSHOT_FAIL_CLOSED_PASS');

  console.log('ENGRAM_PERSISTENCE_RECOVERY_VERIFICATION: GREEN');
} finally {
  process.chdir(originalCwd);
  fs.rmSync(sandbox, { recursive: true, force: true });
}
