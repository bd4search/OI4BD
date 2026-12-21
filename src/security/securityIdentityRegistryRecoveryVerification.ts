import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const testFile = fileURLToPath(import.meta.url);
const caseName = process.env.SECURITY_RECOVERY_CASE;

if (!caseName) {
  const sandbox = fs.mkdtempSync(
    path.join(os.tmpdir(), 'organic-brain-security-recovery-'),
  );

  try {
    const cases = [
      'missing',
      'corrupt',
      'unsupported-schema',
      'invalid-record',
      'unreadable',
    ];

    for (const name of cases) {
      const dir = path.join(sandbox, name);
      fs.mkdirSync(path.join(dir, 'data'), { recursive: true });
      if (name === 'unreadable') {
        fs.rmSync(path.join(dir, 'data'), { recursive: true, force: true });
        fs.mkdirSync(path.join(dir, 'data'));
        fs.mkdirSync(path.join(dir, 'data', 'security_identity_registry.json'));
      } else if (name === 'corrupt') {
        fs.writeFileSync(
          path.join(dir, 'data', 'security_identity_registry.json'),
          '{"version":1,"accounts":',
        );
      } else if (name === 'unsupported-schema') {
        fs.writeFileSync(
          path.join(dir, 'data', 'security_identity_registry.json'),
          JSON.stringify({ version: 99, accounts: [] }),
        );
      } else if (name === 'invalid-record') {
        fs.writeFileSync(
          path.join(dir, 'data', 'security_identity_registry.json'),
          JSON.stringify({
            version: 1,
            accounts: [{ id: 'user:bad', username: 'bad', role: 'admin' }],
          }),
        );
      }

      const result = spawnSync(
        process.execPath,
        ['run', testFile],
        {
          cwd: dir,
          encoding: 'utf8',
          env: {
            ...process.env,
            SECURITY_RECOVERY_CASE: name,
            NW_DATA_DIR: path.join(dir, 'data'),
          },
        },
      );

      process.stdout.write(result.stdout || '');
      process.stderr.write(result.stderr || '');
      assert.equal(result.status, 0, `${name} case failed`);
    }

    console.log('SECURITY_IDENTITY_REGISTRY_RECOVERY_VERIFICATION: GREEN');
  } finally {
    fs.rmSync(sandbox, { recursive: true, force: true });
  }
} else {
  const { SecurityIdentityEngine } = await import('./SecurityIdentityEngine');

  switch (caseName) {
    case 'missing': {
      const engine = new SecurityIdentityEngine();
      assert.deepEqual(engine.listAccounts(), []);
      assert.equal(
        fs.existsSync(path.resolve('data', 'security_identity_registry.json')),
        false,
      );
      console.log('MISSING_REGISTRY_STARTUP_PASS');
      break;
    }
    case 'corrupt': {
      const file = path.resolve('data', 'security_identity_registry.json');
      const before = fs.readFileSync(file, 'utf8');
      assert.throws(() => new SecurityIdentityEngine(), /invalid JSON/i);
      assert.equal(fs.readFileSync(file, 'utf8'), before);
      console.log('CORRUPT_REGISTRY_FAIL_CLOSED_PRESERVES_BYTES_PASS');
      break;
    }
    case 'unsupported-schema': {
      assert.throws(() => new SecurityIdentityEngine(), /unsupported schema/i);
      console.log('UNSUPPORTED_SCHEMA_FAIL_CLOSED_PASS');
      break;
    }
    case 'invalid-record': {
      assert.throws(() => new SecurityIdentityEngine(), /invalid account record/i);
      console.log('INVALID_ACCOUNT_FAIL_CLOSED_PASS');
      break;
    }
    case 'unreadable': {
      assert.throws(() => new SecurityIdentityEngine(), /unreadable/i);
      console.log('UNREADABLE_REGISTRY_FAIL_CLOSED_PASS');
      break;
    }
    default:
      throw new Error(`Unknown SECURITY_RECOVERY_CASE: ${caseName}`);
  }
}
