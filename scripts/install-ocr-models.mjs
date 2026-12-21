// Explicit one-time provisioning only. Production OCR never invokes this script.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directory = path.join(root, '.ocr-assets');
const revision = '87416418657359cb625c412a48b6e1d6d41c29bd';
const repository = 'tesseract-ocr/tessdata_fast';
const requested = process.argv.slice(2);
const codes = requested.length ? requested : ['eng', 'ben', 'ara'];
if (codes.some(code => !/^[a-z][a-z0-9_]{1,20}$/.test(code))) throw new Error('Use official language codes such as eng, ben, ara or fra.');
fs.mkdirSync(directory, { recursive: true });
const response = await fetch(`https://api.github.com/repos/${repository}/git/trees/${revision}`, { signal: AbortSignal.timeout(30_000) });
if (!response.ok) throw new Error('Cannot retrieve pinned upstream language catalogue');
const tree = (await response.json()).tree;
const entries = new Map(tree.filter(entry => /^[a-z][a-z0-9_]+\.traineddata$/.test(entry.path)).map(entry => [entry.path.slice(0, -12), entry]));
const manifestPath = path.join(directory, 'manifest.json');
let manifest = { version: 1, repository, revision, models: {}, availableCodes: [...entries.keys()].sort() };
if (fs.existsSync(manifestPath)) {
  const previous = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (previous.revision !== revision) throw new Error('Model revision differs; do not overwrite existing assets.');
  manifest.models = previous.models;
}
for (const code of codes) {
  const entry = entries.get(code);
  if (!entry) throw new Error(`Language ${code} is not in the pinned official catalogue`);
  const target = path.join(directory, code + '.traineddata');
  const downloaded = await fetch(`https://raw.githubusercontent.com/${repository}/${revision}/${code}.traineddata`, { signal: AbortSignal.timeout(90_000) });
  if (!downloaded.ok) throw new Error(`Model ${code}: HTTP ${downloaded.status}`);
  const bytes = Buffer.from(await downloaded.arrayBuffer());
  if (bytes.length > 40 * 1024 * 1024 || bytes.length !== entry.size) throw new Error('Unexpected model size');
  const gitHash = crypto.createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
  if (gitHash !== entry.sha) throw new Error(`Model integrity mismatch: ${code}`);
  const temporary = target + '.tmp'; fs.writeFileSync(temporary, bytes, { mode: 0o600, flush: true }); fs.renameSync(temporary, target);
  manifest.models[code] = { sha256: crypto.createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length, gitBlob: gitHash };
  console.log(`Installed local OCR model ${code}: ${bytes.length} bytes; pinned upstream blob verified`);
}
const temporary = manifestPath + '.tmp';
fs.writeFileSync(temporary, JSON.stringify(manifest, null, 2), { mode: 0o600, flush: true }); fs.renameSync(temporary, manifestPath);
console.log(`Local models: ${Object.keys(manifest.models).join(', ')}. Catalogue: ${manifest.availableCodes.length} codes; catalogue is NOT a claim of tested language accuracy.`);
