import {localTeacherEvidence} from '../server/TeacherEvidence';
import {parseMemoryCommand} from '../utils/explicitMemoryCommand';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { StringDecoder } from 'node:string_decoder';

export interface MemoryProvenance {
  sourceType: string; sourceId: string; sourceFingerprint?: string; capturedAt: string;
}
export interface MemoryEncodeInput {
  signalType: string; payload?: unknown; goal: string; lesson: string; outcome: string;
  sourceId?: string; sourceType?: string; sourceFingerprint?: string;
  provenance?: MemoryProvenance; confidence?: number;
  correctionOf?: string; supersedesId?: string;
}
export interface MemoryEpisode {
  id: string; sourceId: string; signalType: string; concepts: string[];
  goal: string; lesson: string; outcome: string; createdAt: string;
  confidence: number; provenance: MemoryProvenance;
  content?: string; rootId?: string; revision?: number;
  correctionOf?: string; supersedesId?: string; supersededBy?: string;
}
export interface MemoryState {
  version: 1; episodes: MemoryEpisode[]; semanticCounts: Record<string, number>;
  associations: Record<string, Record<string, number>>; lastRecall: MemoryEpisode[];
  lastError: string | null;
}
interface ArchiveEntry {
  version: 1; kind: 'episode'; archivedAt: string; episode: MemoryEpisode;
}
interface Candidate { episode: MemoryEpisode; score: number; }
const ACTIVE_LIMIT = 256;
const MAX_RECALL = 32;
const MAX_CONTENT_BYTES = 64 * 1024;
const MAX_LINE_CHARS = 256 * 1024;
const TOKEN_PATTERN = /[\p{L}\p{M}\p{N}_-]+/gu;
const clean = (value: unknown, limit = 500): string => String(value ?? '').trim().slice(0, limit);
const clamp = (value: number): number => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
const root = (episode: MemoryEpisode): string => episode.rootId ?? episode.id;
const revision = (episode: MemoryEpisode): number => episode.revision ?? 0;
const boundedLimit = (n: number, fallback = 6): number =>
  Number.isFinite(n) ? Math.max(1, Math.min(MAX_RECALL, Math.floor(n))) : fallback;
function tokens(value: string): string[] {
  return Array.from(new Set(value.normalize('NFC').toLowerCase().match(TOKEN_PATTERN) ?? []));
}
function newer(a: MemoryEpisode, b: MemoryEpisode): boolean {
  return revision(a) > revision(b) ||
    (revision(a) === revision(b) && a.createdAt >= b.createdAt);
}

/**
 * One synchronous writer per store (the server's mutation scheduler).
 * The append-only archive is authoritative; JSON is a rebuildable active cache.
 * Retrieval keeps at most 32 candidates in RAM and makes two sequential scans.
 */
export class EpisodicSemanticMemoryEngine {
  private readonly archivePath: string;
  private state: MemoryState;
  constructor(private readonly storagePath: string,private readonly options:{readOnly?:boolean}={}) {
    this.archivePath = storagePath + '.archive.jsonl';
    this.state = this.load();
    // Migrate the pre-archive cache without removing or replacing any old file.
    for (const episode of this.options.readOnly?[]:this.state.episodes) {
      if (!this.findArchivedEpisode(episode.id)) this.appendArchive(episode);
    }
    // Rebuild the bounded cache, including writes committed before a crash.
    this.scanArchive((entry) => {
      const episode = entry.episode;
      const index = this.state.episodes.findIndex((item) => item.id === episode.id);
      if (index < 0) {
        this.state.episodes.push(episode);
        if (this.state.episodes.length > ACTIVE_LIMIT) this.state.episodes.shift();
      }
    });
    this.rebuildSemanticIndexes();
    this.persistSafely();
  }

  encode(input: MemoryEncodeInput): MemoryEpisode {
    if(this.options.readOnly)throw new Error('Legacy episodic memory is read-only in shared preview');
    const serialized = typeof input.payload === 'string'
      ? input.payload : JSON.stringify(input.payload ?? null);
    if (Buffer.byteLength(serialized, 'utf8') > MAX_CONTENT_BYTES) {
      throw new Error('Memory payload exceeds 64 KiB; split it into smaller episodes');
    }
    let previous: MemoryEpisode | undefined;
    const targetId = input.supersedesId ?? input.correctionOf;
    if (targetId) {
      const requested = this.findEpisode(targetId);
      if (!requested) throw new Error('Cannot supersede unknown memory episode: ' + targetId);
      previous = this.latestInLineage(root(requested));
    }
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const sourceId = clean(input.sourceId || input.provenance?.sourceId || id, 240);
    const episode: MemoryEpisode = {
      id, sourceId, signalType: clean(input.signalType, 160),
      content: serialized,
      concepts: tokens([serialized, input.signalType, input.goal, input.lesson, input.outcome].join(' ')).slice(0, 48),
      goal: clean(input.goal), lesson: clean(input.lesson), outcome: clean(input.outcome),
      createdAt: now, confidence: clamp(input.confidence ?? 0.5),
      provenance: {
        sourceType: clean(input.provenance?.sourceType ?? input.sourceType ?? input.signalType, 120),
        sourceId: clean(input.provenance?.sourceId ?? sourceId, 240),
        sourceFingerprint: input.provenance?.sourceFingerprint ?? input.sourceFingerprint,
        capturedAt: input.provenance?.capturedAt ?? now,
      },
      rootId: previous ? root(previous) : id,
      revision: previous ? revision(previous) + 1 : 0,
      correctionOf: previous ? clean(input.correctionOf ?? targetId, 240) : undefined,
      supersedesId: previous?.id,
    };
    // This is the commit point. Failures leave the active state unchanged.
    try { this.appendArchive(episode); }
    catch (error) {
      this.state.lastError = this.errorText(error);
      throw error;
    }
    this.state.episodes.push(episode);
    this.state.episodes = this.state.episodes.slice(-ACTIVE_LIMIT);
    this.rebuildSemanticIndexes();
    this.state.lastError = null;
    // A committed archive write must not be reported as rolled back if only the cache failed.
    this.persistSafely();
    return this.clone(episode);
  }

  correctEpisode(previousId: string, correction: MemoryEncodeInput): MemoryEpisode {
    return this.encode({ ...correction, correctionOf: previousId, supersedesId: previousId,
      sourceType: correction.sourceType ?? 'memory-correction' });
  }

  recall(cue: string, limit = 6): MemoryEpisode[] {
    const count = boundedLimit(limit);
    const query = new Set(tokens(clean(cue, 2000)));
    const candidates: Candidate[] = [];
    const consider = (episode: MemoryEpisode): void => {
      let matched = 0;
      for (const token of query) if (episode.concepts.includes(token)) matched++;
      if (!matched) return;
      const score = matched + episode.confidence * 0.25;
      const existing = candidates.find((item) => root(item.episode) === root(episode));
      if (existing) existing.score = Math.max(existing.score, score);
      else candidates.push({ episode, score });
      candidates.sort((a, b) => b.score - a.score ||
        b.episode.createdAt.localeCompare(a.episode.createdAt));
      if (candidates.length > count) candidates.length = count;
    };
    if (query.size) {
      this.scanArchive((entry) => consider(entry.episode));
      // Resolve each selected lineage to its latest revision, even if its wording changed.
      // Original text remains in the archive and in history(), but is not returned as current.
      this.scanArchive((entry) => {
        const candidate = candidates.find((item) => root(item.episode) === root(entry.episode));
        if (candidate && newer(entry.episode, candidate.episode)) candidate.episode = entry.episode;
      });
    }
    this.state.lastRecall = candidates.filter(({episode})=>{if(episode.provenance.sourceType==='ai-teacher-quarantined')return false;if(!['ai-teacher-model-reviewed','ai-teacher-source-backed'].includes(episode.provenance.sourceType))return true;try{const p=JSON.parse(episode.content??'{}'),c=parseMemoryCommand(p.message??'');return c?.kind==='learn'&&localTeacherEvidence.verify({key:c.key,value:c.value}).verified;}catch{return false;}}).map((item) => this.clone(item.episode));
    return this.clone(this.state.lastRecall);
  }

  history(id: string, limit = MAX_RECALL): MemoryEpisode[] {
    const requested = this.findEpisode(id);
    if (!requested) return [];
    const result: MemoryEpisode[] = [];
    this.scanArchive((entry) => {
      if (root(entry.episode) !== root(requested)) return;
      if (result.some((item) => item.id === entry.episode.id)) return;
      result.push(entry.episode);
      result.sort((a, b) => revision(b) - revision(a) || b.createdAt.localeCompare(a.createdAt));
      if (result.length > boundedLimit(limit, MAX_RECALL)) result.length = boundedLimit(limit, MAX_RECALL);
    });
    return this.clone(result);
  }

  getArchivePath(): string { return this.archivePath; }
  getState(): MemoryState { return this.clone(this.state); }

  private findEpisode(id: string): MemoryEpisode | undefined {
    return this.state.episodes.find((episode) => episode.id === id) ?? this.findArchivedEpisode(id);
  }
  private findArchivedEpisode(id: string): MemoryEpisode | undefined {
    let found: MemoryEpisode | undefined;
    this.scanArchive((entry) => { if (entry.episode.id === id) found = entry.episode; });
    return found;
  }
  private latestInLineage(rootId: string): MemoryEpisode | undefined {
    let latest: MemoryEpisode | undefined;
    this.scanArchive((entry) => {
      if (root(entry.episode) === rootId && (!latest || newer(entry.episode, latest))) latest = entry.episode;
    });
    return latest;
  }

  private appendArchive(episode: MemoryEpisode): void {
    if(this.options.readOnly)throw new Error('Legacy episodic archive is read-only');
    fs.mkdirSync(path.dirname(this.archivePath), { recursive: true });
    const before = fs.existsSync(this.archivePath) ? fs.statSync(this.archivePath).size : 0;
    let prefix = '';
    if (before) {
      const fd = fs.openSync(this.archivePath, 'r');
      try {
        const last = Buffer.alloc(1);
        fs.readSync(fd, last, 0, 1, before - 1);
        if (last[0] !== 10) prefix = '\n';
      } finally { fs.closeSync(fd); }
    }
    const entry: ArchiveEntry = { version: 1, kind: 'episode', archivedAt: new Date().toISOString(), episode };
    try {
      fs.appendFileSync(this.archivePath, prefix + JSON.stringify(entry) + '\n',
        { encoding: 'utf8', mode: 0o600, flush: true });
    } catch (error) {
      // Undo only bytes from this failed append; keep every pre-existing byte.
      if (fs.existsSync(this.archivePath)) {
        const fd = fs.openSync(this.archivePath, 'r+');
        try { fs.ftruncateSync(fd, before); fs.fsyncSync(fd); }
        finally { fs.closeSync(fd); }
      }
      throw error;
    }
  }

  private scanArchive(visitor: (entry: ArchiveEntry) => void): void {
    if (!fs.existsSync(this.archivePath)) return;
    const fd = fs.openSync(this.archivePath, 'r');
    const buffer = Buffer.alloc(64 * 1024);
    const decoder = new StringDecoder('utf8');
    let carry = '';
    let oversized = false;
    const accept = (line: string): void => {
      if (!line.trim()) return;
      let entry: ArchiveEntry;
      try {
        entry = JSON.parse(line) as ArchiveEntry;
        if (entry?.version !== 1 || entry.kind !== 'episode' || typeof entry.episode?.id !== 'string') {
          this.state.lastError = 'Invalid archive record skipped';
          return;
        }
        entry = { ...entry, episode: this.hydrate(entry.episode) };
      } catch {
        this.state.lastError = 'Malformed archive record skipped';
        return;
      }
      // Do not disguise a callback/programming error as malformed archive data.
      visitor(entry);
    };
    const consume = (text: string): void => {
      for (const part of text.split(/(?<=\n)/)) {
        const endsLine = part.endsWith('\n');
        if (!oversized) {
          carry += part;
          if (carry.length > MAX_LINE_CHARS) {
            oversized = true; carry = '';
            this.state.lastError = 'Oversized archive record skipped';
          }
        }
        if (endsLine) {
          if (!oversized) accept(carry);
          carry = ''; oversized = false;
        }
      }
    };
    try {
      let size: number;
      while ((size = fs.readSync(fd, buffer, 0, buffer.length, null)) > 0) {
        consume(decoder.write(buffer.subarray(0, size)));
      }
      consume(decoder.end());
      if (carry && !oversized) accept(carry);
    } finally { fs.closeSync(fd); }
  }

  private load(): MemoryState {
    const empty: MemoryState = { version: 1, episodes: [], semanticCounts: {},
      associations: {}, lastRecall: [], lastError: null };
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8'));
      if (!Array.isArray(parsed.episodes)) throw new Error('Invalid memory snapshot');
      empty.episodes = parsed.episodes.slice(-ACTIVE_LIMIT).map((item: Partial<MemoryEpisode>) => this.hydrate(item));
      empty.lastError = typeof parsed.lastError === 'string' ? parsed.lastError : null;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') empty.lastError = 'Snapshot recovery: ' + this.errorText(error);
    }
    return empty;
  }

  private hydrate(input: Partial<MemoryEpisode>): MemoryEpisode {
    if (!input || typeof input.id !== 'string' || !input.id) throw new Error('Invalid episode ID');
    const id = clean(input.id, 240);
    const sourceId = clean(input.sourceId ?? id, 240);
    const createdAt = typeof input.createdAt === 'string' ? input.createdAt : new Date(0).toISOString();
    const content = typeof input.content === 'string' ? input.content.slice(0, MAX_CONTENT_BYTES) : undefined;
    return {
      id, sourceId, signalType: clean(input.signalType ?? 'unknown', 160),
      concepts: Array.isArray(input.concepts) ? input.concepts.slice(0, 48).map((x) => clean(x, 120)) : [],
      content, rootId: clean(input.rootId ?? id, 240),
      revision: Number.isSafeInteger(input.revision) && Number(input.revision) >= 0 ? input.revision : 0,
      goal: clean(input.goal), lesson: clean(input.lesson), outcome: clean(input.outcome), createdAt,
      confidence: clamp(input.confidence ?? 0.5),
      provenance: input.provenance ?? { sourceType: clean(input.signalType), sourceId, capturedAt: createdAt },
      correctionOf: input.correctionOf, supersedesId: input.supersedesId,
    };
  }

  private rebuildSemanticIndexes(): void {
    const counts: Record<string, number> = Object.create(null);
    const associations: Record<string, Record<string, number>> = Object.create(null);
    for (const episode of this.state.episodes) {
      for (const concept of episode.concepts) {
        counts[concept] = (counts[concept] ?? 0) + 1;
        associations[concept] ??= Object.create(null);
        for (const related of episode.concepts) if (related !== concept) {
          associations[concept][related] = (associations[concept][related] ?? 0) + 1;
        }
      }
    }
    this.state.semanticCounts = counts;
    this.state.associations = associations;
  }
  private persistSafely(): void {
    if(this.options.readOnly)return;
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temporary = this.storagePath + '.tmp';
      fs.writeFileSync(temporary, JSON.stringify(this.state, null, 2), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(temporary, this.storagePath);
    } catch (error) { this.state.lastError = 'Snapshot cache write failed; archive retained: ' + this.errorText(error); }
  }
  private errorText(error: unknown): string { return error instanceof Error ? error.message : String(error); }
  private clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }
}
