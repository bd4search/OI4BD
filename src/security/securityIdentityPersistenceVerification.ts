import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const originalCwd = process.cwd();
const sandbox = fs.mkdtempSync(
  path.join(os.tmpdir(), 'oi-security-persist-'),
);
const previousPassword = process.env.OI_FOUNDER_PASSWORD;
const previousUsername = process.env.OI_FOUNDER_USERNAME;
const previousDataDir = process.env.NW_DATA_DIR;

try {
  process.chdir(sandbox);
  process.env.NW_DATA_DIR = path.join(sandbox, 'data');
  process.env.OI_FOUNDER_PASSWORD = 'Temporary-Founder-Password-987!';
  process.env.OI_FOUNDER_USERNAME = 'DevObaydulbc';

  const moduleUrl = pathToFileURL(
    path.resolve(originalCwd, 'src/security/SecurityIdentityEngine.ts'),
  ).href;
  const { SecurityIdentityEngine } = await import(moduleUrl);

  const first = new SecurityIdentityEngine();
  assert.equal(first.listAccounts().length, 1);

  first.createUser(
    'persist_user',
    'Temporary-User-Password-987!',
    'Persistence User',
  );

  const registryFile = path.resolve(
    'data/security_identity_registry.json',
  );
  const parsed = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
  assert.equal(parsed.version, 1);
  assert.equal(parsed.accounts.length, 2);

  const second = new SecurityIdentityEngine();
  assert.equal(second.listAccounts().length, 2);
  assert.ok(
    second.listAccounts().some((account) => account.username === 'persist_user'),
  );

  console.log('FOUNDER_BOOTSTRAP_PERSISTENCE_PASS');
  console.log('USER_ACCOUNT_PERSISTENCE_PASS');
  console.log('VALID_REGISTRY_RELOAD_PASS');
} finally {
  process.chdir(originalCwd);

  if (previousPassword === undefined) {
    delete process.env.OI_FOUNDER_PASSWORD;
  } else {
    process.env.OI_FOUNDER_PASSWORD = previousPassword;
  }

  if (previousUsername === undefined) {
    delete process.env.OI_FOUNDER_USERNAME;
  } else {
    process.env.OI_FOUNDER_USERNAME = previousUsername;
  }
  if (previousDataDir === undefined) {
    delete process.env.NW_DATA_DIR;
  } else {
    process.env.NW_DATA_DIR = previousDataDir;
  }

  fs.rmSync(sandbox, { recursive: true, force: true });
}
