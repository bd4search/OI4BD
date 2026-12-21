import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DocumentJobService, type DocumentJob } from '../DocumentJobService';
import { animationDelta } from '../../utils/animationDelta';

const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-doc-jobs-'));
const services: DocumentJobService[] = [];
const input = { title: 'Local document test', text: Array.from({length: 40}, (_, i) => `Record ${i}: The cobalt lighthouse stores green lanterns safely in the northern tower. Each identifier belongs to a distinct observation.`).join('\n\n'), pdfBase64: '', fileType: 'text/plain' };
async function terminal(service: DocumentJobService, id: string) {
  const start = Date.now();
  let job: DocumentJob;
  do {
    job = service.get('alice', id)!;
    if (job.status !== 'running') return job;
    await new Promise(resolve => setTimeout(resolve, 25));
  } while (Date.now() - start < 50_000);
  throw new Error('Test document job timed out');
}
function service(name: string, timeout = 45_000) {
  const s = new DocumentJobService(path.join(directory, name + '.json'), timeout); services.push(s); return s;
}
try {
  assert.equal(animationDelta(null, 100, 1), 0);
  assert.equal(animationDelta(101, 100, 1), 0);
  assert.equal(animationDelta(10, NaN, 1), 0);
  assert.equal(animationDelta(10, 20, NaN), 0);
  assert.equal(animationDelta(10, 1010, 2), 100);
  console.log('PASS RAF first-frame, backward/invalid clock and pause-gap controls');
  const s = service('success'); let committed = false;
  let savedResult: any;
  const job = s.start('alice', input, {}, async result => {
    assert(result.document[1].factCount >= 40);
    assert.equal(result.document[1].factCount, result.report.totalParagraphs);
    assert(result.report.materializedAssemblies! <= 8);
    assert(result.report.neuralSimulationSamples! <= 17);
    committed = true;
    savedResult = result;
  });
  assert.equal(s.get('bob', job.id), null);
  assert.deepEqual(s.list('bob'), []);
  assert.throws(() => s.start('alice', input, {}, async () => {}), /busy/);
  const done = await terminal(s, job.id);
  assert.equal(done.status, 'completed', done.error); assert(done.persisted); assert(committed);
  assert.equal(done.commitScope, 'document-and-abstract-cellular-records-not-worker-biological-state');
  assert(done.completed > 0); assert.equal(done.completed, done.total);
  assert.equal(new DocumentJobService(path.join(directory, 'success.json')).get('alice', job.id)?.persisted, true);
  console.log('PASS actual worker, source result, bounded sampling, progress, privacy, duplicate prevention and restart job status');
  process.env.NW_DATA_DIR = path.join(directory, 'person-data');
  const { PersonBrainSessionEngine } = await import('../PersonBrainSessionEngine');
  const people = new PersonBrainSessionEngine(); people.get('alice');
  people.commitDocument('alice', savedResult.document, savedResult.cellular);
  const originalPerson = people.get('alice');
  const registry = path.join(process.env.NW_DATA_DIR, 'person_brain_engrams.json');
  fs.renameSync(registry, registry + '.original'); fs.mkdirSync(registry);
  assert.throws(() => people.commitDocument('alice', ['should-not-appear', { ...savedResult.document[1], title: 'should-not-appear' }], savedResult.cellular));
  assert.equal(people.get('alice'), originalPerson);
  assert(!people.get('alice').docs.getDetailedDocuments().some(d => d.title === 'should-not-appear'));
  assert.throws(() => people.commitDocuments('alice', [
    ['part-one', { ...savedResult.document[1], title: 'part-one' }],
    ['part-two', { ...savedResult.document[1], title: 'part-two' }],
  ], savedResult.cellular));
  assert.equal(people.get('alice'), originalPerson);
  assert(!people.get('alice').docs.getDetailedDocuments().some(d => d.title === 'part-one' || d.title === 'part-two'));
  fs.rmdirSync(registry); fs.renameSync(registry + '.original', registry);
  console.log('PASS actual person-registry write failure rolls back staged document without losing old memory');
  const failed = service('commit-failed');
  const f = failed.start('alice', input, {}, async () => { throw new Error('simulated disk failure'); });
  const bad = await terminal(failed, f.id); assert.equal(bad.status, 'failed'); assert.equal(bad.persisted, false);
  console.log('PASS commit failure cannot report learning as durably completed');
  const timed = service('timeout', 1);
  const t = timed.start('alice', input, {}, async () => { throw new Error('must not commit'); });
  assert.equal((await terminal(timed, t.id)).status, 'failed');
  console.log('PASS bounded worker timeout without committing partial data');
  const invalid = service('invalid-pdf');
  const p = invalid.start('alice', { ...input, text: '', pdfBase64: Buffer.from('not a PDF').toString('base64'), fileType: 'application/pdf' }, {}, async () => { throw new Error('must not commit'); });
  assert.equal((await terminal(invalid, p.id)).status, 'failed');
  console.log('PASS malformed PDF returns explicit failure instead of indefinite loading');
  const interrupted = service('interrupted');
  const i = interrupted.start('alice', input, {}, async () => { throw new Error('must not commit'); });
  await interrupted.close(); assert.equal(interrupted.get('alice', i.id)?.status, 'interrupted');
  console.log('PASS graceful shutdown interrupts isolated work without losing prior memory');
  const crashed = service('process-crash');
  const killed = crashed.start('alice', input, {}, async () => { throw new Error('must not commit killed work'); });
  (crashed as any).active.worker.kill();
  assert.equal((await terminal(crashed, killed.id)).status, 'failed');
  const recovered = crashed.start('alice', input, {}, async () => {});
  assert.equal((await terminal(crashed, recovered.id)).status, 'completed');
  console.log('PASS abrupt child-process failure is contained and subsequent document processing recovers');
} catch (error) {
  process.stderr.write((error instanceof Error ? error.stack : String(error)) + '\n');
  throw error;
} finally {
  await Promise.all(services.map(s => s.close()));
  if (path.dirname(directory) !== os.tmpdir() || !path.basename(directory).startsWith('oi-doc-jobs-')) throw new Error('Unsafe cleanup');
  fs.rmSync(directory, { recursive: true, force: true });
}
