import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const child = path.resolve(
  root,
  'src/biophysics/tests/engramPersistenceRecoveryChild.ts',
);
const sandbox = fs.mkdtempSync(
  path.join(os.tmpdir(), 'nw-engram-recovery-parent-'),
);

const cases = ['missing', 'valid', 'empty', 'corrupt', 'directory'];

try {
  for (const name of cases) {
    const cwd = path.join(sandbox, name);
    fs.mkdirSync(cwd, { recursive: true });

    const result = spawnSync(
      'bun',
      [child],
      {
        cwd: root,
        encoding: 'utf8',
        env: {
          ...process.env,
          NW_RECOVERY_CASE: name,
          NW_RECOVERY_CWD: cwd,
        },
        timeout: 60000,
      },
    );

    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);

    assert.equal(
      result.status,
      0,
      `${name} scenario failed; status=${result.status}, signal=${result.signal}`,
    );

    const expected = {
      missing: 'MISSING_SNAPSHOT_PASS',
      valid: 'VALID_SNAPSHOT_RELOAD_PASS',
      empty: 'EMPTY_SNAPSHOT_FAIL_CLOSED_PASS',
      corrupt: 'CORRUPT_JSON_FAIL_CLOSED_PASS',
      directory: 'UNREADABLE_PATH_FAIL_CLOSED_PASS',
    }[name];

    assert.ok(result.stdout.includes(expected), `${name}: missing ${expected}`);
  }

  console.log('ENGRAM_PERSISTENCE_RECOVERY_VERIFICATION: GREEN');
} finally {
  fs.rmSync(sandbox, { recursive: true, force: true });
}
