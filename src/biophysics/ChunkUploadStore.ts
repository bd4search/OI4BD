import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const UPLOAD_LIMITS = { fileBytes: 1024 ** 3, chunkBytes: 1024 ** 2, reservedBytes: 4 * 1024 ** 3, files: 16 };
type Upload = { id: string; owner: string; name: string; size: number; offset: number; sha256?: string; jobId?: string };
/** Private, offset-checked disk uploads. Interrupted writes are truncated to the last durable offset. */
export class ChunkUploadStore {
  constructor(private root: string) { fs.mkdirSync(root, { recursive: true }); }
  private location(id: string) {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('Invalid upload ID');
    return path.join(this.root, id);
  }
  private save(row: Upload) {
    const file = this.location(row.id) + '.json';
    fs.writeFileSync(file + '.tmp', JSON.stringify(row), { mode: 0o600, flush: true });
    fs.renameSync(file + '.tmp', file);
  }
  get(owner: string, id: string): Upload {
    const row = JSON.parse(fs.readFileSync(this.location(id) + '.json', 'utf8')) as Upload;
    if (row.owner !== owner) throw new Error('Upload not found');
    return row;
  }
  create(owner: string, name: string, size: number) {
    if (typeof name !== 'string' || !name.trim() || name.length > 240 || !Number.isSafeInteger(size) || size < 1 || size > UPLOAD_LIMITS.fileBytes) throw new Error('Maximum file size is 1 GiB; empty files are not supported.');
    if (!/\.(pdf|png|jpe?g|txt|md|json|csv|tsv|log)$/i.test(name)) throw new Error('Supported: PDF, PNG, JPEG and UTF-8 TXT/MD/JSON/CSV/TSV/LOG. Other formats are not silently decoded as text.');
    const rows = fs.readdirSync(this.root).filter(n => /^[a-f0-9-]{36}\.json$/.test(n)).map(n => JSON.parse(fs.readFileSync(path.join(this.root, n), 'utf8')) as Upload);
    if (rows.length >= UPLOAD_LIMITS.files || rows.reduce((n, row) => n + row.size, 0) + size > UPLOAD_LIMITS.reservedBytes) throw new Error('Upload storage reservation reached; explicit maintenance required.');
    const space = fs.statfsSync(this.root); if (space.bavail * space.bsize < size + 512 * 1024 ** 2) throw new Error('Insufficient free disk for this upload and processing reserve.');
    const row: Upload = { id: crypto.randomUUID(), owner, name, size, offset: 0 };
    fs.writeFileSync(this.location(row.id) + '.bin', Buffer.alloc(0), { mode: 0o600, flag: 'wx', flush: true });
    this.save(row); return row;
  }
  append(owner: string, id: string, offset: number, data: Buffer, expectedHash: string) {
    const row = this.get(owner, id);
    if (row.sha256 || row.jobId || offset !== row.offset || !Buffer.isBuffer(data) || !data.length || data.length > UPLOAD_LIMITS.chunkBytes || offset + data.length > row.size || crypto.createHash('sha256').update(data).digest('hex') !== expectedHash) throw new Error('Chunk offset, size or checksum mismatch; query upload status before retrying.');
    const fd = fs.openSync(this.location(id) + '.bin', 'r+');
    try { fs.ftruncateSync(fd, row.offset); let written = 0; while (written < data.length) written += fs.writeSync(fd, data, written, data.length - written, row.offset + written); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    row.offset += data.length; this.save(row); return row;
  }
  async finalize(owner: string, id: string) {
    const row = this.get(owner, id);
    if (row.offset !== row.size) throw new Error('Upload incomplete');
    if (!row.sha256) {
      const hash = crypto.createHash('sha256');
      for await (const data of fs.createReadStream(this.location(id) + '.bin')) hash.update(data);
      row.sha256 = hash.digest('hex'); this.save(row);
    }
    return { row, sourcePath: this.location(id) + '.bin' };
  }
  linkJob(owner: string, id: string, jobId: string) { const row = this.get(owner, id); row.jobId = jobId; this.save(row); }
}
