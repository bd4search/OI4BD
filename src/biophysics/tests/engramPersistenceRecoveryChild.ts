import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const mode = process.env.NW_RECOVERY_CASE;
const sandbox = process.env.NW_RECOVERY_CWD;

assert.ok(mode, 'NW_RECOVERY_CASE is required');
assert.ok(sandbox, 'NW_RECOVERY_CWD is required');

fs.mkdirSync(sandbox, { recursive: true });
process.chdir(sandbox);

// Configure persistence isolation before importing any engine module.
process.env.NW_DATA_DIR = path.resolve(sandbox, 'data');

const snapshotPath = path.join(
  process.env.NW_DATA_DIR,
  'organic_engram_snapshot.json',
);

fs.mkdirSync(path.dirname(snapshotPath), { recursive: true });

// Import only after entering the isolated sandbox.
// EngramPersistenceEngine static paths are initialized during import.
const { OrganicBrain } = await import('../OrganicBrain');
const { LinguisticCortex } = await import('../LinguisticCortex');
const { DocumentLearningEngine } = await import('../DocumentLearningEngine');
const { EngramPersistenceEngine } = await import('../EngramPersistenceEngine');

function load(): boolean {
  const brain = new OrganicBrain();
  const cortex = new LinguisticCortex(brain);
  const docs = new DocumentLearningEngine(brain, cortex);
  return EngramPersistenceEngine.loadSnapshot(brain, cortex, docs);
}

if (mode === 'missing') {
  assert.equal(fs.existsSync(snapshotPath), false);
  assert.equal(load(), false);
  console.log('MISSING_SNAPSHOT_PASS');
} else if (mode === 'valid') {
  const brain = new OrganicBrain();
  const cortex = new LinguisticCortex(brain);
  const docs = new DocumentLearningEngine(brain, cortex);

  assert.equal(EngramPersistenceEngine.saveSnapshot(brain, cortex, docs), true);
  const original = fs.readFileSync(snapshotPath, 'utf8');

  assert.equal(load(), true);
  assert.equal(fs.readFileSync(snapshotPath, 'utf8'), original);
  console.log('VALID_SNAPSHOT_RELOAD_PASS');
} else if (mode === 'empty') {
  fs.writeFileSync(snapshotPath, '', 'utf8');
  assert.throws(() => load(), /recovery failed|empty/i);
  assert.equal(fs.readFileSync(snapshotPath, 'utf8'), '');
  console.log('EMPTY_SNAPSHOT_FAIL_CLOSED_PASS');
} else if (mode === 'corrupt') {
  const original = '{"version":"1.0-biological-engram",';
  fs.writeFileSync(snapshotPath, original, 'utf8');

  assert.throws(() => load(), /recovery failed/i);
  assert.equal(fs.readFileSync(snapshotPath, 'utf8'), original);
  console.log('CORRUPT_JSON_FAIL_CLOSED_PASS');
} else if (mode === 'directory') {
  fs.mkdirSync(snapshotPath);
  assert.throws(() => load(), /recovery failed/i);
  assert.equal(fs.statSync(snapshotPath).isDirectory(), true);
  console.log('UNREADABLE_PATH_FAIL_CLOSED_PASS');
} else {
  throw new Error(`Unknown test case: ${mode}`);
}
