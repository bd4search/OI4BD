import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const sandbox = fs.mkdtempSync(
  path.join(os.tmpdir(), 'organic-brain-registry-recovery-'),
);
const previousDataDir = process.env.NW_DATA_DIR;

try {
  process.env.NW_DATA_DIR = path.join(sandbox, 'data');
  fs.mkdirSync(process.env.NW_DATA_DIR, { recursive: true });

  // Import only after the isolated persistence directory is configured.
  const { PersonBrainSessionEngine } = await import('../PersonBrainSessionEngine');
  const registryPath = path.join(
    process.env.NW_DATA_DIR,
    'person_brain_engrams.json',
  );

  // 1. Missing registry must allow a normal first startup.
  assert.equal(fs.existsSync(registryPath), false);
  const first = new PersonBrainSessionEngine();
  assert.deepEqual(first.list(), []);
  first.get('person-a');
  assert.equal(first.savePerson('person-a'), true);
  assert.equal(fs.existsSync(registryPath), true);

  const restarted = new PersonBrainSessionEngine();
  assert.equal(restarted.has('person-a'), true);
  console.log('MISSING_FILE_AND_VALID_RESTART_PASS');

  // 2. Malformed JSON must fail closed and preserve the original bytes.
  const corruptBytes = '{"version":5,"people":';
  fs.writeFileSync(registryPath, corruptBytes, 'utf8');
  assert.throws(() => new PersonBrainSessionEngine(), /invalid JSON/);
  assert.equal(fs.readFileSync(registryPath, 'utf8'), corruptBytes);
  console.log('CORRUPT_JSON_FAIL_CLOSED_PRESERVES_BYTES_PASS');

  // 3. Unsupported schema must not be silently treated as empty memory.
  const schemaBytes = JSON.stringify({ version: 999, people: [] });
  fs.writeFileSync(registryPath, schemaBytes, 'utf8');
  assert.throws(
    () => new PersonBrainSessionEngine(),
    /unsupported version or invalid people list/,
  );
  assert.equal(fs.readFileSync(registryPath, 'utf8'), schemaBytes);
  console.log('UNSUPPORTED_SCHEMA_FAIL_CLOSED_PASS');

  // 4. Invalid records must be rejected before any person is loaded.
  const recordBytes = JSON.stringify({
    version: 5,
    people: [{ cortex: {}, documents: [] }],
  });
  fs.writeFileSync(registryPath, recordBytes, 'utf8');
  assert.throws(() => new PersonBrainSessionEngine(), /invalid person record/);
  assert.equal(fs.readFileSync(registryPath, 'utf8'), recordBytes);
  console.log('INVALID_RECORD_FAIL_CLOSED_PASS');

  // 5. A directory at the registry path simulates an unreadable registry.
  fs.rmSync(registryPath, { force: true });
  fs.mkdirSync(registryPath);
  assert.throws(() => new PersonBrainSessionEngine(), /registry is unreadable/);
  assert.equal(fs.statSync(registryPath).isDirectory(), true);
  console.log('UNREADABLE_REGISTRY_FAIL_CLOSED_PASS');

  console.log('PERSON_SESSION_REGISTRY_RECOVERY_VERIFICATION: GREEN');
} finally {
  if (previousDataDir === undefined) {
    delete process.env.NW_DATA_DIR;
  } else {
    process.env.NW_DATA_DIR = previousDataDir;
  }
  fs.rmSync(sandbox, { recursive: true, force: true });
}
