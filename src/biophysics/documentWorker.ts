import { OrganicBrain } from './OrganicBrain';
import { LinguisticCortex } from './LinguisticCortex';
import { DocumentLearningEngine } from './DocumentLearningEngine';
import type { readVisualPdf } from './LocalVisualInput';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { DocumentWorkerResult } from './DocumentJobService';
import type { VisualReport } from './LocalVisualInput';

const post = (message: unknown) => { process.send?.(message); };
process.on('disconnect', () => process.exit(1));

async function runLarge(input: any) {
  const { sourcePath, sourceSha256, title, fileType, artifactDirectory, ocrLanguageCodes, cellular } = input;
  const hash = crypto.createHash('sha256');
  for await (const bytes of fs.createReadStream(sourcePath)) hash.update(bytes);
  if (hash.digest('hex') !== sourceSha256) throw new Error('Uploaded source integrity mismatch');
  fs.mkdirSync(artifactDirectory, { recursive: true });
  const header = Buffer.alloc(1024); const fd = fs.openSync(sourcePath, 'r');
  try { fs.readSync(fd, header, 0, header.length, 0); } finally { fs.closeSync(fd); }
  const pdf = fileType === 'application/pdf', image = fileType.startsWith('image/');
  if (pdf && !header.includes(Buffer.from('%PDF-'))) throw new Error('File extension says PDF but PDF signature is missing.');
  const documents: NonNullable<DocumentWorkerResult['documents']> = [];
  const reports: DocumentWorkerResult['report'][] = [];
  let visual: VisualReport | undefined;
  let batchNumber = 0, totalCharacters = 0, totalFacts = 0;
  let currentCellular = cellular ?? {};
  const atomic = (file: string, value: unknown) => {
    fs.writeFileSync(file + '.tmp', JSON.stringify(value), { mode: 0o600, flush: true }); fs.renameSync(file + '.tmp', file);
  };
  const encode = async (text: string, source?: Awaited<ReturnType<typeof readVisualPdf>>) => {
    batchNumber++;
    if (text.trim().length < 15) return;
    totalCharacters += text.length;
    if (totalCharacters > 20_000_000) throw new Error('20 million extracted-character job budget reached; source and page checkpoints retained, not silently truncated.');
    // Versioned checkpoints preserve old per-part caches without pretending they contain learned traces.
    const cache = path.join(artifactDirectory, `learning-v2-${batchNumber}.json`);
    const inputCellularSha256 = crypto.createHash('sha256').update(JSON.stringify(currentCellular)).digest('hex');
    const key = crypto.createHash('sha256').update(JSON.stringify({ sourceSha256, text, codes: ocrLanguageCodes, revision: source?.report.modelRevision, inputCellularSha256, pipeline: 2 })).digest('hex');
    let staged: { key: string; document: DocumentWorkerResult['document']; report: DocumentWorkerResult['report']; cellular: DocumentWorkerResult['cellular']; payloadSha256: string };
    const payloadHash = (value: { document: unknown; report: unknown; cellular: unknown }) => crypto.createHash('sha256').update(JSON.stringify({ document: value.document, report: value.report, cellular: value.cellular })).digest('hex');
    if (fs.existsSync(cache)) {
      staged = JSON.parse(fs.readFileSync(cache, 'utf8'));
      if (staged.key !== key) throw new Error('Learning checkpoint differs from source; refusing stale learning.');
      if (payloadHash(staged) !== staged.payloadSha256) throw new Error('Learning checkpoint integrity mismatch; no corrupt facts committed.');
    } else {
      // Fresh bounded simulation per part, carrying the PREVIOUS part's learned trace state.
      const brain = new OrganicBrain(); const docs = new DocumentLearningEngine(brain, new LinguisticCortex(brain));
      docs.importCellularLearningState(currentCellular);
      const partTitle = `${title} [${sourceSha256.slice(0, 8)} part ${batchNumber}]`;
      const report = await docs.learnDocument(partTitle, text, fileType,
        (completed, total) => post({ type: 'progress', stage: 'encoding', completed, total }), source);
      const payload = { document: docs.exportEngramState()[0], report, cellular: docs.exportCellularLearningState() };
      staged = { key, ...payload, payloadSha256: payloadHash(payload) };
      atomic(cache, staged);
    }
    currentCellular = staged.cellular;
    totalFacts += staged.report.newConceptsLearned;
    if (totalFacts > 50_000) throw new Error('50,000 selected-fact job budget reached; original and checkpoints retained. Nothing silently omitted.');
    documents.push(staged.document); reports.push(staged.report);
    post({ type: 'progress', stage: 'staging-parts', completed: batchNumber, total: 0 });
  };
  if (pdf) {
    const { readVisualPdf } = await import('./LocalVisualInput');
    let first = 1, total = 1;
    while (first <= total) {
      const source = await readVisualPdf(fs.readFileSync(sourcePath), artifactDirectory, ocrLanguageCodes,
        (stage, completed, count) => post({ type: 'progress', stage, completed, total: count }), undefined,
        { first, count: 8, sourcePath, sourceSha256 });
      total = source.report.pageCount;
      if (!visual) visual = { ...source.report, pages: [] };
      visual.pages.push(...source.report.pages);
      visual.allPagesHaveAcceptedText = visual.allPagesHaveAcceptedText && source.report.allPagesHaveAcceptedText;
      await encode(source.text, source);
      first += 8;
    }
  } else if (image) {
    if (fs.statSync(sourcePath).size > 64 * 1024 ** 2) throw new Error('Direct image encoded-size limit is 64 MiB; image pixel safety limits also apply.');
    const { readVisualImage } = await import('./LocalVisualInput');
    const source = await readVisualImage(fs.readFileSync(sourcePath), artifactDirectory, ocrLanguageCodes,
      (stage, completed, total) => post({ type: 'progress', stage, completed, total }));
    visual = source.report; await encode(source.text, source);
  } else {
    const decoder = new TextDecoder('utf-8', { fatal: true }); let pending = '';
    for await (const data of fs.createReadStream(sourcePath, { highWaterMark: 64 * 1024 })) {
      pending += decoder.decode(data, { stream: true });
      if (pending.includes('\0')) throw new Error('Binary content is not accepted as UTF-8 text.');
      while (pending.length > 100_000) {
        const boundary = Math.max(pending.lastIndexOf('\n', 100_000), pending.lastIndexOf(' ', 100_000));
        const cut = boundary > 50_000 ? boundary + 1 : 100_000;
        await encode(pending.slice(0, cut)); pending = pending.slice(cut);
      }
    }
    pending += decoder.decode(); await encode(pending);
  }
  if (!documents.length || !totalFacts) throw new Error('No sufficiently reliable readable text; source is retained but not claimed as understood.');
  if (visual) atomic(path.join(artifactDirectory, 'manifest.json'), visual);
  const report = { ...reports[0], documentTitle: title, totalCharacters,
    totalParagraphs: reports.reduce((n, r) => n + r.totalParagraphs, 0), newConceptsLearned: totalFacts,
    synapticConnectionsUpdated: reports.reduce((n, r) => n + r.synapticConnectionsUpdated, 0),
    atpConsumedUnits: reports.reduce((n, r) => n + r.atpConsumedUnits, 0),
    processingScope: 'bounded-parts-selected-textual-facts-not-full-human-learning',
    neuralSimulationSamples: reports.reduce((n, r) => n + (r.neuralSimulationSamples ?? 0), 0),
    materializedAssemblies: reports.reduce((n, r) => n + (r.materializedAssemblies ?? 0), 0),
    learnedHighlights: reports.flatMap(r => r.learnedHighlights).slice(0, 8), ...(visual ? { visualInput: visual } : {}) };
  // Logical facts and final bounded cellular traces are committed together by the parent.
  post({ type: 'result', document: documents[0], documents, report, cellular: currentCellular });
}

async function run(workerData: any) {
  if (workerData.sourcePath) return runLarge(workerData);
  const { title, text, pdfBase64, imageBase64, fileType, cellular, artifactDirectory, ocrLanguageCodes } = workerData;
  let extracted = text;
  let visualSource: Awaited<ReturnType<typeof readVisualPdf>> | undefined;
  post({ type: 'progress', stage: 'extracting', completed: 0, total: 0 });
  if (pdfBase64) {
    const { readVisualPdf } = await import('./LocalVisualInput');
    visualSource = await readVisualPdf(Buffer.from(pdfBase64, 'base64'), artifactDirectory, ocrLanguageCodes,
      (stage, completed, total) => post({ type: 'progress', stage, completed, total }));
    extracted = visualSource.text;
  } else if (imageBase64) {
    const { readVisualImage } = await import('./LocalVisualInput');
    visualSource = await readVisualImage(Buffer.from(imageBase64, 'base64'), artifactDirectory, ocrLanguageCodes,
      (stage, completed, total) => post({ type: 'progress', stage, completed, total }));
    extracted = visualSource.text;
  }
  if (typeof extracted !== 'string' || extracted.trim().length < 15) {
    throw new Error('No sufficiently reliable readable text (minimum 15 characters). Inspect source pages; low-confidence OCR is not learned. Encrypted PDFs must be unlocked.');
  }
  if (extracted.length > 2_000_000) throw new Error('Extracted text exceeds 2 million characters; split the document.');
  const brain = new OrganicBrain();
  const docs = new DocumentLearningEngine(brain, new LinguisticCortex(brain));
  docs.importCellularLearningState(cellular);
  let lastSent = 0;
  const report = await docs.learnDocument(title, extracted, fileType, (completed, total) => {
    if (completed === 0 || completed === total || Date.now() - lastSent > 200) {
      post({ type: 'progress', stage: 'encoding', completed, total });
      lastSent = Date.now();
    }
  }, visualSource);
  if (!report.newConceptsLearned) throw new Error('No usable textual facts were found; nothing was committed.');
  post({ type: 'result', report, document: docs.exportEngramState()[0], cellular: docs.exportCellularLearningState() });
}
process.once('message', message => {
  run(message).catch(error => post({ type: 'failed', error: error instanceof Error ? error.message : 'Document worker failed' }));
});
