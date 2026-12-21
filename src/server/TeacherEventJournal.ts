import {DatabaseSync} from 'node:sqlite';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';

type Row={seq:number;run_id:string;at:number;kind:string;payload:string};
const sha=(bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex');
/** Lossless cold segments live in the SAME SQLite transaction/backup as the ledger.
 * Disk-low pauses still apply. Compression is not deletion of audit history. */
export class TeacherEventJournal {
 constructor(private db:DatabaseSync){db.exec(`CREATE TABLE IF NOT EXISTS teacher_event_segments(
  first_seq INTEGER PRIMARY KEY,last_seq INTEGER NOT NULL,n INTEGER NOT NULL,sha TEXT NOT NULL,body BLOB NOT NULL);`);}
 private decode(segment:any):Row[]{
  const raw=gunzipSync(segment.body,{maxOutputLength:16*1024*1024});
  if(sha(raw)!==segment.sha)throw Error('TEACHER_JOURNAL_INTEGRITY');
  const rows=JSON.parse(raw.toString('utf8')) as Row[];
  if(!Array.isArray(rows)||rows.length!==segment.n||rows[0]?.seq!==segment.first_seq||rows.at(-1)?.seq!==segment.last_seq||
   rows.some((r,i)=>!Number.isSafeInteger(r.seq)||r.seq<=0||i>0&&r.seq<=rows[i-1].seq||typeof r.run_id!=='string'||typeof r.at!=='number'||!Number.isFinite(r.at)||typeof r.kind!=='string'||typeof r.payload!=='string'))throw Error('TEACHER_JOURNAL_INTEGRITY');
  return rows;
 }
 stats(){const hot=(this.db.prepare('SELECT COUNT(*) n,MAX(seq) last FROM events').get() as any);
  const cold=this.db.prepare('SELECT COALESCE(SUM(n),0) n,COALESCE(SUM(length(body)),0) bytes,MAX(last_seq) last,COUNT(*) segments FROM teacher_event_segments').get() as any;
  return {hotEvents:hot.n as number,archivedEvents:cold.n as number,totalEvents:hot.n+cold.n,lastSequence:Math.max(hot.last??0,cold.last??0),compressedBytes:cold.bytes,segments:cold.segments,historyPreserved:true};}
 rows(after:number,limit=200):Row[]{
  if(!Number.isSafeInteger(after)||after<0||!Number.isSafeInteger(limit)||limit<1||limit>1000)throw Error('INVALID_TEACHER_CURSOR');
  const result:Row[]=[];let cursor=after;
  // Node 22's experimental SQLite iterator can outlive its finalized statement
  // under GC. Keyset .get() leaves no native cursor alive across decompression.
  for(;;){const s=this.db.prepare('SELECT * FROM teacher_event_segments WHERE last_seq>? ORDER BY first_seq LIMIT 1').get(cursor) as any;if(!s)break;
   for(const r of this.decode(s))if(r.seq>after){result.push(r);if(result.length===limit)return result;}
   cursor=s.last_seq;
  }
  return result.concat(this.db.prepare('SELECT * FROM events WHERE seq>? ORDER BY seq LIMIT ?').all(after,limit-result.length) as unknown as Row[]);
 }
 latest(limit=200){let rows:Row[]=[];
  const hot=this.db.prepare('SELECT * FROM events ORDER BY seq DESC LIMIT ?').all(limit) as unknown as Row[];
  rows=hot.reverse();if(rows.length===limit)return rows;
  let before=Number.MAX_SAFE_INTEGER;
  for(;;){const s=this.db.prepare('SELECT * FROM teacher_event_segments WHERE first_seq<? ORDER BY first_seq DESC LIMIT 1').get(before) as any;if(!s)break;
   rows=[...this.decode(s),...rows].slice(-limit);if(rows.length===limit)break;before=s.first_seq;
  }return rows;
 }
 compact(threshold=5000,keep=2000){
  if(!Number.isSafeInteger(threshold)||!Number.isSafeInteger(keep)||keep<0||threshold<=keep)throw Error('INVALID_JOURNAL_BUDGET');
  const hot=this.stats().hotEvents;if(hot<threshold)return {segmentsAdded:0,...this.stats()};
  // Caller must be idle. Each batch is crash-atomic; earlier batches remain valid.
  let segmentsAdded=0,remaining=hot-keep;
  while(remaining>0){
   this.db.exec('BEGIN IMMEDIATE');try{
    const rows=this.db.prepare('SELECT * FROM events ORDER BY seq LIMIT ?').all(Math.min(1000,remaining)) as unknown as Row[];
    if(!rows.length){this.db.exec('COMMIT');break;}
    const raw=Buffer.from(JSON.stringify(rows)),body=gzipSync(raw),segment={first_seq:rows[0].seq,last_seq:rows.at(-1)!.seq,n:rows.length,sha:sha(raw),body};
    this.decode(segment); // Verify before replacing hot rows.
    this.db.prepare('INSERT INTO teacher_event_segments VALUES(?,?,?,?,?)').run(segment.first_seq,segment.last_seq,segment.n,segment.sha,body);
    // Read the bytes actually stored, not merely the pre-insert buffer.
    this.decode(this.db.prepare('SELECT * FROM teacher_event_segments WHERE first_seq=?').get(segment.first_seq));
    this.db.prepare('DELETE FROM events WHERE seq BETWEEN ? AND ?').run(segment.first_seq,segment.last_seq);
    this.db.exec('COMMIT');remaining-=rows.length;segmentsAdded++;
   }catch(e){this.db.exec('ROLLBACK');throw e;}
  }return {segmentsAdded,...this.stats()};
 }
}
