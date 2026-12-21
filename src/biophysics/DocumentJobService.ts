import { fork, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DocumentDetail, DocumentLearningEngine, DocumentLearningReport } from './DocumentLearningEngine';

export interface DocumentJob {
  id: string; owner: string; title: string;
  status: 'running' | 'completed' | 'failed' | 'interrupted';
  stage: string; completed: number; total: number;
  startedAt: string; updatedAt: string; persisted: boolean;
  error?: string; report?: DocumentLearningReport;
  // The IPC result does not contain the worker's cortical topology/membranes.
  commitScope?: 'document-and-abstract-cellular-records-not-worker-biological-state';
}
export interface DocumentWorkerResult {
  documents?: Array<[string, DocumentDetail]>;
  document: [string, DocumentDetail];
  cellular: ReturnType<DocumentLearningEngine['exportCellularLearningState']>;
  report: DocumentLearningReport;
}
export interface DocumentInput { title: string; text: string; pdfBase64: string; imageBase64?: string; fileType: string; ocrLanguageCodes?: string[]; sourcePath?: string; sourceSha256?: string; }
export class DocumentJobService {
  private jobs = new Map<string, DocumentJob>();
  private active: { job: DocumentJob; worker: ChildProcess; timer: ReturnType<typeof setTimeout>; acceptingResult: boolean } | null = null;
  private async terminate(worker: ChildProcess) {
    if (worker.exitCode !== null || worker.signalCode !== null) return;
    await new Promise<void>(resolve => { worker.once('exit', () => resolve()); worker.kill(); });
  }
  constructor(private file: string, private timeoutMs = 300_000) {
    try {
      const rows = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!Array.isArray(rows)) throw new Error('Invalid document job registry');
      for (const row of rows) {
        if (!row || typeof row.id !== 'string' || typeof row.owner !== 'string') continue;
        if (row.status === 'running') Object.assign(row, { status: 'interrupted', stage: 'interrupted', persisted: false,
          error: 'Server restarted before completion. Resume this disk upload to reuse saved page checkpoints; legacy uploads require re-upload.' });
        this.jobs.set(row.id, row);
      }
    } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw new Error('Document job registry unreadable; preserved for recovery.'); }
  }
  private save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify([...this.jobs.values()]), { mode: 0o600, flush: true });
    fs.renameSync(tmp, this.file);
  }
  busy(owner?: string) { return Boolean(this.active && (!owner || this.active.job.owner === owner)); }
  get(owner: string, id: string) { const job = this.jobs.get(id); return job?.owner === owner ? structuredClone(job) : null; }
  list(owner: string) { return [...this.jobs.values()].filter(j => j.owner === owner).map(j => structuredClone(j)); }
  artifact(owner: string, id: string, page: number, extension: 'png' | 'json', ownedByDocument = false) {
    if ((!this.get(owner, id) && !ownedByDocument) || !/^[a-f0-9-]{36}$/.test(id) || !Number.isSafeInteger(page) || page < 1 || page > 2000) return null;
    return path.join(path.dirname(this.file), 'visual_documents', id, `page-${page}.${extension}`);
  }
  resume(owner: string, id: string, cellular: unknown, commit: (result: DocumentWorkerResult) => Promise<void>) {
    const job = this.get(owner, id);
    if (!job || !['interrupted', 'failed'].includes(job.status) || !/^[a-f0-9-]{36}$/.test(id)) throw new Error('No resumable owned job found');
    const input = JSON.parse(fs.readFileSync(path.join(path.dirname(this.file), 'document_inputs', id + '.json'), 'utf8')) as DocumentInput;
    if (!input.sourcePath) throw new Error('Legacy upload cannot resume; upload again.');
    return this.start(owner, input, cellular, commit, id);
  }
  start(owner: string, input: DocumentInput, cellular: unknown,
    commit: (result: DocumentWorkerResult) => Promise<void>, resumeId?: string) {
    if (this.active) throw new Error('Document processor busy; wait for the current job.');
    const artifactRoot = path.join(path.dirname(this.file), 'visual_documents');
    if ((input.pdfBase64 || input.imageBase64 || input.sourcePath) && fs.existsSync(artifactRoot) && !resumeId) {
      const folders = fs.readdirSync(artifactRoot, { withFileTypes: true });
      let used = 0;
      if (folders.length >= 128) throw new Error('Visual source archive reached its job-count budget; explicit maintenance is required.');
      for (const folder of folders) {
        if (folder.isSymbolicLink() || !folder.isDirectory()) throw new Error('Unexpected visual source archive entry');
        for (const file of fs.readdirSync(path.join(artifactRoot, folder.name), { withFileTypes: true })) {
          if (file.isSymbolicLink() || !file.isFile()) throw new Error('Unexpected visual source file');
          used += fs.statSync(path.join(artifactRoot, folder.name, file.name)).size;
        }
      }
      if (used > 6 * 1024 ** 3) throw new Error('Visual archive cannot reserve another 2 GiB safely; explicit maintenance is required.');
    }
    const now = new Date().toISOString();
    const job: DocumentJob = { id: resumeId ?? crypto.randomUUID(), owner, title: input.title, status: 'running', stage: 'queued',
      completed: 0, total: 0, startedAt: now, updatedAt: now, persisted: false };
    if (input.sourcePath) {
      const directory = path.join(path.dirname(this.file), 'document_inputs'); fs.mkdirSync(directory, { recursive: true });
      const target = path.join(directory, job.id + '.json');
      fs.writeFileSync(target + '.tmp', JSON.stringify(input), { mode: 0o600, flush: true }); fs.renameSync(target + '.tmp', target);
    }
    const previousJobs = new Map(this.jobs);
    this.jobs.set(job.id, job);
    // Do not evict recovery handles for unfinished large uploads.
    while (this.jobs.size > 40) {
      const completed = [...this.jobs.values()].find(row => row.status === 'completed');
      if (!completed) break;
      this.jobs.delete(completed.id);
    }
    try { this.save(); } catch (e) { this.jobs = previousJobs; throw e; }
    // Native PDF/canvas faults must not take down the HTTP process.
    const worker = fork(fileURLToPath(new URL('./documentWorker.mjs', import.meta.url)), [], {
      execArgv: ['--max-old-space-size=512'], windowsHide: true, serialization: 'advanced',
      stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    });
    const finish = async (error?: string) => {
      if (this.active?.worker !== worker) return;
      clearTimeout(this.active.timer);
      this.active = null;
      if (error) Object.assign(job, { status: 'failed', stage: 'failed', error, persisted: false });
      job.updatedAt = new Date().toISOString();
      try { this.save(); } catch { console.error('[DOCUMENT_JOB_METADATA_SAVE_FAILED]', job.id); }
      await this.terminate(worker);
    };
    const timer = setTimeout(() => {
      if (!this.active?.acceptingResult) void finish('No processing progress within the time budget; saved page checkpoints can be resumed.');
    }, this.timeoutMs);
    this.active = { job, worker, timer, acceptingResult: false };
    let lastSaved = 0;
    worker.on('message', async (message: any) => {
      if (this.active?.worker !== worker || this.active.acceptingResult) return;
      job.updatedAt = new Date().toISOString();
      if (message.type === 'progress') {
        timer.refresh();
        Object.assign(job, { stage: message.stage, completed: message.completed, total: message.total });
        if (Date.now() - lastSaved > 2000) { try { this.save(); lastSaved = Date.now(); } catch { void finish('Progress could not be saved; check disk space.'); } }
      } else if (message.type === 'failed') {
        await finish(String(message.error).slice(0, 1500));
      } else if (message.type === 'result') {
        this.active.acceptingResult = true; clearTimeout(timer); job.stage = 'persisting';
        try {
          await commit(message);
          Object.assign(job, { status: 'completed', stage: 'completed', persisted: true, report: message.report,
            commitScope: 'document-and-abstract-cellular-records-not-worker-biological-state' });
          await finish();
        } catch { await finish('Learning result could not be saved; prior person memory was retained.'); }
      }
    });
    worker.on('error', error => { void finish(error.message); });
    worker.on('exit', (code, signal) => {
      if (this.active?.worker === worker && !this.active.acceptingResult) void finish(`Document process exited before saving a result (${code ?? signal}).`);
    });
    worker.send({ ...input, cellular, artifactDirectory: path.join(artifactRoot, job.id) }, error => { if (error) void finish('Could not start isolated document process.'); });
    return structuredClone(job);
  }
  async close() {
    if (!this.active) return;
    if (this.active.acceptingResult) {
      while (this.active) await new Promise(resolve => setTimeout(resolve, 10));
      return;
    }
    const { job, worker, timer } = this.active; clearTimeout(timer); this.active = null;
    Object.assign(job, { status: 'interrupted', stage: 'interrupted', error: 'Server stopped; retry upload if it is not in saved documents.' });
    try { this.save(); } finally { await this.terminate(worker); }
  }
}
