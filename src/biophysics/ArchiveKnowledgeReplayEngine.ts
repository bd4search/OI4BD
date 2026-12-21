import {localTeacherEvidence,type TeacherEvidencePolicy} from '../server/TeacherEvidence';
import fs from 'node:fs';
import path from 'node:path';
import type { MemoryEpisode } from './EpisodicSemanticMemoryEngine';
import {parseMemoryCommand} from '../utils/explicitMemoryCommand';
export {parseMemoryCommand} from '../utils/explicitMemoryCommand';

// Deterministic extraction, NOT general language understanding or biological learning.
const BYTE_BUDGET = 1024 * 1024;
const RECORD_BUDGET = 32;
const ROOT_LIMIT = 2048;
const normalize = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase();
interface Trace {
  rootId: string; episodeId: string; revision: number; owner: string;
  sourceId: string; sourceType: string; createdAt: string;
  key?: string; value?: string; sourceUrl?:string; referenceId?:string;
}
interface Checkpoint {
  version: 1; archiveIdentity: string; offset: number; discarding: boolean;
  roots: Trace[]; rejected: number; evicted: number;
}

export class ArchiveKnowledgeReplayEngine {
  private state: Checkpoint;
  private teacherView?:{owner:string;checkpoint:Checkpoint;facts:ReadonlyArray<Readonly<{key:string;value:string}>>};
  private recovery: string | null = null;
  constructor(private archivePath: string, private checkpointPath: string,private teacherEvidence:TeacherEvidencePolicy=localTeacherEvidence) {
    this.state = this.empty();
    try {
      if (fs.statSync(checkpointPath).size > 16 * 1024 * 1024) throw new Error('Oversized replay checkpoint');
      const s = JSON.parse(fs.readFileSync(checkpointPath, 'utf8')) as Checkpoint;
      if (s.version !== 1 || !Number.isSafeInteger(s.offset) || s.offset < 0 ||
          typeof s.archiveIdentity !== 'string' || typeof s.discarding !== 'boolean' ||
          !Number.isSafeInteger(s.rejected) || !Number.isSafeInteger(s.evicted) ||
          !Array.isArray(s.roots) || s.roots.length > ROOT_LIMIT ||
          s.roots.some(r => !r || typeof r.rootId !== 'string' || typeof r.episodeId !== 'string' ||
            typeof r.owner !== 'string' || typeof r.sourceId !== 'string' ||
            typeof r.sourceType !== 'string' || typeof r.createdAt !== 'string' ||
            !Number.isSafeInteger(r.revision) || r.revision < 0 ||
            (r.key !== undefined && (typeof r.key !== 'string' || r.key.length > 160)) ||
            (r.value !== undefined && (typeof r.value !== 'string' || r.value.length > 1000)))) {
        throw new Error('Invalid replay checkpoint');
      }
      this.state = s;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') this.recovery = 'Invalid derived checkpoint; rebuilding from original archive';
    }
  }
  private empty(): Checkpoint {
    return { version: 1, archiveIdentity: '', offset: 0, discarding: false, roots: [], rejected: 0, evicted: 0 };
  }
  private archiveInfo() {
    try { const s = fs.statSync(this.archivePath); return { size: s.size, identity: `${s.dev}:${s.ino}` }; }
    catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { size: 0, identity: '' }; throw e; }
  }
  // One call reads <=1 MiB and considers <=32 complete records. Single scheduled writer.
  replay() {
    const info = this.archiveInfo();
    const next: Checkpoint = info.identity !== this.state.archiveIdentity || info.size < this.state.offset
      ? this.empty() : structuredClone(this.state);
    next.archiveIdentity = info.identity;
    const buffer = Buffer.alloc(Math.min(BYTE_BUDGET, info.size - next.offset));
    let bytes = 0;
    if (buffer.length) {
      const fd = fs.openSync(this.archivePath, 'r');
      try { bytes = fs.readSync(fd, buffer, 0, buffer.length, next.offset); }
      finally { fs.closeSync(fd); }
    }
    let consumed = 0, records = 0, learned = 0;
    while (consumed < bytes && records < RECORD_BUDGET) {
      const end = buffer.indexOf(10, consumed);
      if (end < 0 || end >= bytes) {
        // Never decode a partial UTF-8 record. Huge malformed lines are skipped in bounded chunks.
        if (bytes - consumed >= BYTE_BUDGET || next.discarding) {
          if (!next.discarding) next.rejected++;
          next.discarding = true; consumed = bytes;
        }
        break;
      }
      const line = buffer.subarray(consumed, end).toString('utf8');
      consumed = end + 1; records++;
      if (next.discarding) { next.discarding = false; continue; }
      try {
        const entry = JSON.parse(line);
        if (entry?.version !== 1 || entry.kind !== 'episode') throw new Error('Invalid entry');
        const e = entry.episode as MemoryEpisode;
        if (!e || typeof e.id !== 'string' || e.id.length > 240 || typeof e.sourceId !== 'string' || e.sourceId.length > 240 ||
            typeof e.createdAt !== 'string' || e.createdAt.length > 80 ||
            typeof e.provenance?.sourceType !== 'string' || e.provenance.sourceType.length > 160) throw new Error('Invalid episode');
        const rootId = e.rootId ?? e.id, revision = e.revision ?? 0;
        if (typeof rootId !== 'string' || rootId.length > 240 || !Number.isSafeInteger(revision) || revision < 0) throw new Error('Invalid lineage');
        const index = next.roots.findIndex(r => r.rootId === rootId);
        let payload: { accountId?: unknown; message?: unknown } = {};
        try { payload = JSON.parse(e.content ?? '{}') ?? {}; } catch { /* a non-fact revision withdraws its prior claim */ }
        const owner = typeof payload.accountId === 'string' ? payload.accountId : index >= 0 ? next.roots[index].owner : undefined;
        if (!owner || owner.length > 240) continue;
        // Ownership cannot change through correction, and duplicate replay never increases evidence.
        if (index >= 0 && (next.roots[index].owner !== owner || next.roots[index].revision >= revision)) continue;
        const command = typeof payload.message === 'string' ? parseMemoryCommand(payload.message) : null;
        const trace: Trace = { rootId, episodeId: e.id, revision, owner,
          sourceId: e.sourceId, sourceType: e.provenance.sourceType, createdAt: e.createdAt };
        if (command?.kind === 'learn') { trace.key = command.key; trace.value = command.value; learned++; }
        // A revision without a fact is a tombstone: it invalidates the old claim.
        if (index >= 0) next.roots.splice(index, 1);
        next.roots.push(trace);
        if (next.roots.length > ROOT_LIMIT) { next.roots.shift(); next.evicted++; }
      } catch { next.rejected++; }
    }
    next.offset += consumed;
    fs.mkdirSync(path.dirname(this.checkpointPath), { recursive: true });
    const temporary = this.checkpointPath + '.tmp';
    fs.writeFileSync(temporary, JSON.stringify(next), { encoding: 'utf8', mode: 0o600, flush: true });
    fs.renameSync(temporary, this.checkpointPath);
    // Publish cursor and knowledge together only after durable checkpoint success.
    this.state = next;
    return { records, bytesRead: bytes, bytesCommitted: consumed, learned,
      caughtUp: next.offset === info.size, recovery: this.recovery };
  }
  recall(owner: string, key: string) {
    const info = this.archiveInfo();
    if (info.identity !== this.state.archiveIdentity || info.size !== this.state.offset) {
      return { status: 'pending' as const, value: null, evidence: [] as Omit<Trace, 'owner'>[] };
    }
    const normalizedKey=normalize(key);
    const matches = this.state.roots.filter(r => r.owner===owner&&r.key===normalizedKey&&r.value!==undefined&&
      (!['ai-teacher-model-reviewed','ai-teacher-source-backed'].includes(r.sourceType)||this.teacherEvidence.verify({key:r.key!,value:r.value}).verified));
    const values = new Set(matches.map(r => r.value));
    return { status: values.size > 1 ? 'conflict' as const : values.size === 1 ? 'known' as const : 'unknown' as const,
      value: values.size === 1 ? matches[0].value! : null,
      evidence: matches.slice(-8).map(({owner:_owner,...e})=>{const proof=e.key!==undefined&&e.value!==undefined?this.teacherEvidence.verify({key:e.key,value:e.value}):null;return {...e,sourceUrl:proof?.verified?proof.sourceUrl:undefined,referenceId:proof?.verified?proof.referenceId:undefined};}) };
  }
  status(owner: string) {
    const info = this.archiveInfo();
    return { scope: 'explicit-key-value-software-learning',
      caughtUp: info.identity === this.state.archiveIdentity && info.size === this.state.offset,
      retainedFacts: this.state.roots.filter(r => r.owner === owner && r.key !== undefined).length,
      retainedRoots: this.state.roots.length,
      byteBudget: BYTE_BUDGET, recordBudget: RECORD_BUDGET, rootLimit: ROOT_LIMIT,
      rejectedRecords: this.state.rejected, evictedRoots: this.state.evicted, recovery: this.recovery };
  }
  /** Read-only, bounded, owner-scoped view. Conflicts and withdrawn facts are
   * excluded, and a lagging index is never presented as a complete snapshot. */
  teacherFacts(owner:string,limit=64,offset=0){
    if(!Number.isInteger(limit)||limit<1||limit>64||!Number.isSafeInteger(offset)||offset<0||offset>ROOT_LIMIT)throw new Error('INVALID_TEACHER_FACT_LIMIT');
    if(!this.status(owner).caughtUp)return {status:'pending' as const,facts:[] as Array<{key:string;value:string}>,totalFacts:0,nextOffset:null as number|null};
    if(this.teacherView?.owner!==owner||this.teacherView.checkpoint!==this.state){
      const values=new Map<string,Set<string>>(),teacherKeys=new Set<string>();
      for(const r of this.state.roots){
        if(r.owner!==owner||!r.key||r.value===undefined)continue;
        if(['ai-teacher-model-reviewed','ai-teacher-source-backed'].includes(r.sourceType)&&!this.teacherEvidence.verify({key:r.key,value:r.value}).verified)continue;
        let group=values.get(r.key);if(!group){group=new Set();values.set(r.key,group);}group.add(r.value);
        if(['ai-teacher-reviewed','ai-teacher-model-reviewed','ai-teacher-source-backed'].includes(r.sourceType))teacherKeys.add(r.key);
      }
      // Resolve each key once. Cached pages are invalidated by replay/owner,
      // while the selected answer still gets a fresh recall before publication.
      const facts=[...teacherKeys].reverse().flatMap(key=>{const group=values.get(key)!;return group.size===1?[Object.freeze({key,value:[...group][0]})]:[];});
      this.teacherView={owner,checkpoint:this.state,facts:Object.freeze(facts)};
    }
    const facts=this.teacherView.facts;
    return {status:'ready' as const,facts:facts.slice(offset,offset+limit),totalFacts:facts.length,nextOffset:offset+limit<facts.length?offset+limit:null};
  }
}
