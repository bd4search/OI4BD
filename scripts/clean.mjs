import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const generatedName of ['dist', 'server.js']) {
  const target = path.join(root, generatedName);
  if (path.dirname(target) !== root) throw new Error('Invalid generated output target');
  fs.rmSync(target, { recursive: true, force: true });
}
