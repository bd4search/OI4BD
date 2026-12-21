import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { buildVisualFixture, fixtureText } from '../../../scripts/build-visual-fixture.mjs';
import { readVisualPdf, readVisualImage, safeImageDimensions, combinePageText, usableText, visualCapabilities } from '../LocalVisualInput';

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-visual-'));
const normalize = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
function cer(reference: string, actual: string) {
  const a = [...normalize(reference)], b = [...normalize(actual)];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const current = [i + 1];
    for (let j = 0; j < b.length; j++) current.push(Math.min(previous[j + 1] + 1, current[j] + 1, previous[j] + Number(a[i] !== b[j])));
    previous = current;
  }
  return previous[b.length] / Math.max(1, a.length);
}
function wordErrorRate(reference: string, actual: string) {
  const words = (text: string) => text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').trim().split(/\s+/u);
  const a = words(reference), b = words(actual);
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i++) {
    const current = [i + 1];
    for (let j = 0; j < b.length; j++) current.push(Math.min(previous[j + 1] + 1, current[j] + 1, previous[j] + Number(a[i] !== b[j])));
    previous = current;
  }
  return previous[b.length] / Math.max(1, a.length);
}
try {
  assert(visualCapabilities().ready, 'Provision local models with npm run ocr:install before running visual acceptance.');
  assert.equal(usableText('\uFFFD'.repeat(50)), false);
  assert.equal(combinePageText('', 'Invented uncertain answer', 12).accepted, false);
  assert.equal(combinePageText('Reliable selectable text remains available.', 'uncertain guesses', 12).method, 'text-layer');
  console.log('PASS confidence abstention, bad-character guard and source-text fallback');
  const bytes = buildVisualFixture(path.join(directory, 'fixture'));
  // No network is needed after provisioning; the OCR child also blocks network in its own runtime.
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('Unexpected network access in visual runtime'); };
  let result: Awaited<ReturnType<typeof readVisualPdf>>;
  try {
    result = await readVisualPdf(bytes, path.join(directory, '11111111-1111-4111-8111-111111111111'), undefined,
      (stage, completed, total) => { if (stage === 'reading-pages') console.log(`PAGE ${completed}/${total}`); });
  } finally { globalThis.fetch = originalFetch; }
  assert.equal(result.pages.length, 7); assert.equal(result.report.fullVisualUnderstanding, false);
  assert.equal(result.report.sourceSha256, crypto.createHash('sha256').update(bytes).digest('hex'));
  assert.equal(result.pages[0].method, 'text-layer');
  const scores = ['eng', 'ben', 'ara'].map((code, i) => {
    const page = result.pages[i + 1];
    const errorRate = cer(fixtureText[code].join('\n'), page.text);
    const wordError = wordErrorRate(fixtureText[code].join('\n'), page.text);
    console.log(JSON.stringify({ language: code, confidence: page.confidence, normalizedCharacterErrorRate: errorRate,
      wordErrorRate: wordError, text: page.ocrText, accepted: page.accepted }));
    assert.equal(page.method, 'ocr', `${code} scan was not accepted as OCR`);
    assert(errorRate <= 0.2, `${code} clean-fixture OCR exceeds 20% normalized character error: ${errorRate}`);
    assert(wordError <= 0.25, `${code} clean-fixture word error exceeds 25%: ${wordError}`);
    assert(page.regions.length > 0);
    return { language: code, normalizedCharacterErrorRate: errorRate, wordErrorRate: wordError };
  });
  assert(result.pages[4].text.toUpperCase().includes('SILVER MOON'));
  assert.equal(result.pages[4].method, 'hybrid');
  assert(result.pages[2].scripts.includes('Bengali')); assert(result.pages[3].scripts.includes('Arabic'));
  assert(result.pages[3].regions.some(region => region.direction === 'rtl'));
  const mixed = result.pages[5];
  assert(mixed.text.includes('LANTERNS')); assert(mixed.scripts.includes('Bengali')); assert(mixed.scripts.includes('Arabic'));
  assert.equal(result.pages[6].accepted, false); assert.equal(result.pages[6].text, '');
  assert.equal(result.report.completeTextCoverage, false);
  assert(fs.existsSync(path.join(directory, '11111111-1111-4111-8111-111111111111', 'source.pdf')));
  console.log('PASS local-only text/scanned/hybrid PDF, Bengali/English/Arabic fixture recognition, RTL regions and source provenance');
  const direct = await readVisualImage(fs.readFileSync(path.join(directory, 'fixture', 'ben.png')),
    path.join(directory, '22222222-2222-4222-8222-222222222222'), undefined, () => {});
  assert.equal(direct.report.sourceKind, 'image'); assert(direct.text.includes('বাংলা'));
  assert.throws(() => safeImageDimensions(Buffer.from('<svg></svg>')), /PNG and JPEG/);
  const bomb = Buffer.alloc(24); Buffer.from([137,80,78,71,13,10,26,10]).copy(bomb); bomb.writeUInt32BE(1000000, 16); bomb.writeUInt32BE(1000000, 20);
  assert.throws(() => safeImageDimensions(bomb), /geometry/);
  console.log('PASS direct-image reading, mixed-language page, non-text abstention and image pixel-bomb guard');
  await assert.rejects(readVisualPdf(bytes, path.join(directory, 'missing-model'), ['not_installed'], () => {}), /not provisioned/);
  console.log('PASS unavailable language fails closed without downloading');
  console.log(JSON.stringify({ scope: 'seven synthetic pages plus direct Bengali image; not a real-world all-language benchmark', scores, passed: true }));
} finally {
  if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('oi-visual-')) throw new Error('Unsafe cleanup');
  fs.rmSync(directory, { recursive: true, force: true });
}
