import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { ChunkUploadStore, UPLOAD_LIMITS } from '../ChunkUploadStore';
import { DocumentJobService } from '../DocumentJobService';
import { sha256 } from '../../utils/sha256';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-large-document-'));
const services: DocumentJobService[] = [];
const digest = (data: Uint8Array) => crypto.createHash('sha256').update(data).digest('hex');
const pause = () => new Promise(resolve => setTimeout(resolve, 100));
async function wait(service: DocumentJobService, id: string) {
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) { const job = service.get('alice', id)!; if (job.status !== 'running') return job; await pause(); }
  throw new Error('Large document worker timeout');
}
try {
  for (const bytes of [Buffer.alloc(0), Buffer.from('abc'), Buffer.from('বাংলা العربية'), crypto.randomBytes(1_048_576)]) assert.equal(sha256(bytes), digest(bytes));
  console.log('PASS HTTP-origin SHA-256 fallback matches node:crypto including 1 MiB chunks');
  const storePath = path.join(root, 'uploads'); let store = new ChunkUploadStore(storePath);
  assert.throws(() => store.create('alice', 'video.mp4', 100), /Supported/);
  assert.throws(() => store.create('alice', 'huge.pdf', UPLOAD_LIMITS.fileBytes + 1), /Maximum/);
  const source = path.join(root, 'fixture.pdf'), fd = fs.openSync(source, 'w');
  let size = 0; const offsets = [0];
  const write = (data: string | Buffer) => { const bytes = typeof data === 'string' ? Buffer.from(data) : data; fs.writeSync(fd, bytes); size += bytes.length; };
  const object = (id: number, text: string) => { offsets[id] = size; write(`${id} 0 obj\n${text}\nendobj\n`); };
  write('%PDF-1.4\n'); object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, '<< /Type /Pages /Count 9 /Kids [' + Array.from({ length: 9 }, (_, i) => `${3 + 2*i} 0 R`).join(' ') + '] >>');
  for (let i = 0; i < 9; i++) {
    object(3 + 2*i, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 200] /Resources << /Font << /F1 21 0 R >> >> /Contents ${4 + 2*i} 0 R >>`);
    const text = `BT /F1 22 Tf 25 110 Td (Page ${i+1}: Cobalt lanterns remain inside the northern tower.) Tj ET`;
    object(4 + 2*i, `<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`);
  }
  object(21, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  offsets[22] = size; write(`22 0 obj\n<< /Length ${160 * 1024 ** 2} >>\nstream\n`);
  const padding = Buffer.alloc(1024 ** 2, 32); for (let i = 0; i < 160; i++) write(padding);
  write('\nendstream\nendobj\n'); const xref = size;
  write('xref\n0 23\n0000000000 65535 f \n' + offsets.slice(1).map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<< /Size 23 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`); fs.closeSync(fd);
  let upload = store.create('alice', 'large-test.pdf', size);
  assert.throws(() => store.get('bob', upload.id), /not found/);
  let index = 0;
  for await (const value of fs.createReadStream(source, { highWaterMark: UPLOAD_LIMITS.chunkBytes })) {
    const bytes = value as Buffer;
    if (!index) {
      assert.throws(() => store.append('alice', upload.id, 0, bytes, 'bad'), /checksum/);
      assert.throws(() => store.append('alice', upload.id, 1, bytes, digest(bytes)), /offset/);
    }
    upload = store.append('alice', upload.id, upload.offset, bytes, digest(bytes)); index++;
    if (index === 2) {
      // Simulate bytes written before durable metadata update; next append must truncate the tail.
      fs.appendFileSync(path.join(storePath, upload.id + '.bin'), Buffer.from('uncommitted tail'));
      store = new ChunkUploadStore(storePath); upload = store.get('alice', upload.id);
    }
  }
  const finalized = await store.finalize('alice', upload.id);
  assert.equal(fs.statSync(finalized.sourcePath).size, size); assert(size > 160 * 1024 ** 2);
  assert.equal((await store.finalize('alice', upload.id)).row.sha256, finalized.row.sha256);
  console.log('PASS >160 MiB real PDF chunk transfer, checksums, owner isolation, offset rejection and disk-upload restart');
  const registry = path.join(root, 'document_jobs.json');
  const first = new DocumentJobService(registry, 90_000); services.push(first);
  const input = { title: 'Large PDF fixture', text: '', pdfBase64: '', sourcePath: finalized.sourcePath, sourceSha256: finalized.row.sha256, fileType: 'application/pdf', ocrLanguageCodes: ['eng'] };
  const started = first.start('alice', input, {}, async () => { throw new Error('Must interrupt before commit'); });
  const pagePath = path.join(root, 'visual_documents', started.id, 'page-1.json');
  const learnedPath = path.join(root, 'visual_documents', started.id, 'learning-v2-1.json');
  const deadline = Date.now() + 90_000;
  while (!fs.existsSync(learnedPath) && Date.now() < deadline) { assert.equal(first.get('alice', started.id)!.status, 'running', first.get('alice', started.id)?.error); await new Promise(resolve => setTimeout(resolve, 10)); }
  assert(fs.existsSync(learnedPath)); await first.close();
  const pageMtime = fs.statSync(pagePath).mtimeMs;
  const learnedMtime = fs.statSync(learnedPath).mtimeMs;
  const restarted = new DocumentJobService(registry, 90_000); services.push(restarted);
  assert.equal(restarted.get('alice', started.id)?.status, 'interrupted');
  assert.throws(() => restarted.resume('bob', started.id, {}, async () => {}), /owned/);
  let output: any;
  restarted.resume('alice', started.id, {}, async result => { output = result; });
  const completed = await wait(restarted, started.id);
  assert.equal(completed.status, 'completed', completed.error);
  assert(completed.persisted); assert.equal(fs.statSync(pagePath).mtimeMs, pageMtime);
  assert.equal(fs.statSync(learnedPath).mtimeMs, learnedMtime);
  assert.equal(output.report.visualInput.pages.length, 9); assert.equal(output.documents.length, 2);
  assert(output.documents[1][1].facts.some((f: any) => f.sourcePages.includes(9)));
  assert.equal(output.report.visualInput.sourceSha256, finalized.row.sha256);
  assert.equal(output.report.fullVisualUnderstanding, undefined);
  assert.equal(output.report.visualInput.fullVisualUnderstanding, false);
  if (process.env.OI_LARGE_TEST_PREVIEW) {
    fs.mkdirSync(process.env.OI_LARGE_TEST_PREVIEW, { recursive: true });
    for (const page of [1, 9]) fs.copyFileSync(path.join(root, 'visual_documents', started.id, `page-${page}.png`), path.join(process.env.OI_LARGE_TEST_PREVIEW, `page-${page}.png`));
  }
  console.log('PASS >160 MiB PDF actual parsing/OCR, eight-page batches, interruption/resume without re-OCR of saved page, complete source-page enumeration');
  const textFile = path.join(root, 'facts.txt');
  fs.writeFileSync(textFile, ('Cobalt lanterns remain inside the northern tower.\n\n').repeat(2300));
  const text = fs.readFileSync(textFile);
  const textJob = restarted.start('alice', { ...input, title: 'Large text', sourcePath: textFile, sourceSha256: digest(text), fileType: 'text/plain' }, {}, async result => { assert.equal(result.documents!.length, 2); });
  assert.equal((await wait(restarted, textJob.id)).status, 'completed');
  const race = restarted.start('alice', { ...input, title: 'Resume race', sourcePath: textFile, sourceSha256: digest(text), fileType: 'text/plain' }, {}, async () => { throw new Error('injected failed attempt must not commit'); });
  const oldWorker = (restarted as any).active.worker;
  oldWorker.emit('message', { type: 'failed', error: 'Injected pre-result failure' });
  assert.equal(restarted.get('alice', race.id)?.status, 'failed');
  restarted.resume('alice', race.id, {}, async () => {});
  // A late event from the old process must not fail a new process reusing the job ID.
  oldWorker.emit('exit', 1, null);
  assert.equal(restarted.get('alice', race.id)?.status, 'running');
  assert.equal((await wait(restarted, race.id)).status, 'completed');
  const binary = path.join(root, 'binary.txt'); fs.writeFileSync(binary, Buffer.from([255,0,254]));
  const badJob = restarted.start('alice', { ...input, sourcePath: binary, sourceSha256: digest(fs.readFileSync(binary)), fileType: 'text/plain' }, {}, async () => { throw new Error('must not commit binary'); });
  assert.equal((await wait(restarted, badJob.id)).status, 'failed');
  console.log('PASS bounded UTF-8 text parts and binary-as-text rejection');
  console.log('PASS immediate same-job resume ignores late exit events from the previous process');
} catch (error) {
  process.stderr.write((error instanceof Error ? error.stack : String(error)) + '\n');
  throw error;
} finally {
  await Promise.all(services.map(s => s.close()));
  if (path.dirname(root) !== os.tmpdir() || !path.basename(root).startsWith('oi-large-document-')) throw new Error('Unsafe cleanup');
  fs.rmSync(root, { recursive: true, force: true });
}
