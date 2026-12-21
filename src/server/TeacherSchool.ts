import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {DatabaseSync} from 'node:sqlite';
import {TeacherLab} from './TeacherLab';import {LOCAL_TEACHER_MODELS} from './LocalTeacherProvider';
export interface SchoolConfig {enabled:boolean;intervalMinutes:number;roundsPerCycle:number;topics:string[];autoApplyReviewed:boolean;}
/** Loopback binding is used by the real laptop controller as well as fixtures. */
export function shouldRunTeacherSchool(env:Record<string,string|undefined>){return env.NW_INTEGRATION_LOOPBACK_ONLY!=='1'||env.NW_LOCAL_CONTROLLER==='1'||env.NW_TEST_TEACHER_SCHOOL==='1';}
interface State extends SchoolConfig {retryTopic?:string;retryTeacher?:string;activeCurriculumRepair?:boolean;cursor:number;nextAt:number;notBefore:number;activeRun:string|null;lastError:string|null;failures:number;cycles:number;}
const text=(x:unknown):x is string=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=300&&!/[\x00-\x1f]/u.test(x);
export function validateSchoolConfig(input:unknown):SchoolConfig{
 const x=input as SchoolConfig;
 if(!x||Object.keys(x).sort().join()!=='autoApplyReviewed,enabled,intervalMinutes,roundsPerCycle,topics'||typeof x.enabled!=='boolean'||typeof x.autoApplyReviewed!=='boolean'||
  !Number.isInteger(x.intervalMinutes)||x.intervalMinutes<0||x.intervalMinutes>1440||!Number.isInteger(x.roundsPerCycle)||x.roundsPerCycle<1||x.roundsPerCycle>3||
  !Array.isArray(x.topics)||x.topics.length<1||x.topics.length>20||x.topics.some(t=>!text(t))||new Set(x.topics).size!==x.topics.length)throw new Error('INVALID_SCHOOL_CONFIG');
 return structuredClone(x);
}
export const CONTINUOUS_TOPICS=[
 "Language: vocabulary, word meanings, synonyms and clear everyday sentences.",
 "Basic integer arithmetic: addition, subtraction and multiplication.",
 "Physics: motion, force, energy, electricity, light and sound.",
 "Chemistry: matter, atoms, molecules and everyday chemical changes.",
 "Biology: cells, plants, animals, ecology and evolution.",
 "Human anatomy and physiology: introductory factual mechanisms, not medical advice.",
 "Earth science: rocks, weather, oceans and the water cycle.",
 "Astronomy: planets, stars, gravity and the solar system.",
 "Computing: algorithms, data, programming and computer networks.",
 "Logic: premises, conclusions, counterexamples and valid inference.",
 "Geography: continents, landscapes and general geographic concepts.",
 "History: well-established historical events; avoid disputed dates or invented sources.",
 "Music and art: rhythm, pitch, instruments, shapes and colour.",
 "Everyday technology: mechanical tools, bicycles and household devices.",
 "Scientific reasoning: measurement, evidence, uncertainty and experimental controls."
];
const defaults:SchoolConfig={enabled:false,intervalMinutes:0,roundsPerCycle:1,autoApplyReviewed:true,
 topics:[...CONTINUOUS_TOPICS]};
/** Wall-clock teaching service, not a simulated biological learning mechanism.
 * Its own durable queue resumes scheduling, never replays an uncertain commit. */
export class TeacherSchool {
 private db:DatabaseSync;private closed=false;private timer?:ReturnType<typeof setInterval>;private work?:Promise<void>;
 private readonly token=crypto.randomUUID();private readonly fresh:boolean;private interactions=new Set<symbol>();private lastInteractive=-Infinity;private preemption?:Promise<unknown>;
 constructor(private file:string,private lab:TeacherLab,private owner:string,private now:()=>number=Date.now,private diskReady:()=>boolean=()=>{
  const v=fs.statfsSync(path.dirname(file),{bigint:true});return v.bavail*v.bsize>=2n*1024n**3n;
 },private studentReady:()=>{ready:boolean;reason:string}|Promise<{ready:boolean;reason:string}>=()=>({ready:true,reason:''}),private assessment?:(cycle:number)=>Promise<void>){
  if(!path.isAbsolute(file)||!text(owner))throw new Error('INVALID_SCHOOL_OWNER_OR_PATH');
  fs.mkdirSync(path.dirname(file),{recursive:true});this.db=new DatabaseSync(file);
  this.db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000;');
  const version=(this.db.prepare('PRAGMA user_version').get() as any).user_version;
  if(version!==0&&version!==1){this.db.close();throw new Error('UNSUPPORTED_SCHOOL_DB');}
  this.db.exec(`CREATE TABLE IF NOT EXISTS writer(id INTEGER PRIMARY KEY CHECK(id=1),pid INTEGER,token TEXT);
   CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY CHECK(id=1),owner TEXT,state TEXT);
   CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,owner TEXT,topic TEXT,status TEXT,run_id TEXT,attempts INTEGER,created INTEGER);
   CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY,applied INTEGER);
   PRAGMA user_version=1;`);
  const existing=this.db.prepare('SELECT * FROM settings WHERE id=1').get() as any;this.fresh=!existing;
  try{this.transaction(()=>{
   const old=this.db.prepare('SELECT pid FROM writer WHERE id=1').get() as any;
   if(old){let alive=true;try{process.kill(old.pid,0);}catch(e){if((e as NodeJS.ErrnoException).code==='ESRCH')alive=false;}if(alive)throw new Error('SCHOOL_WRITER_ALREADY_ACTIVE');}
   if(existing&&existing.owner!==owner)throw new Error('SCHOOL_OWNER_MISMATCH');
   this.db.prepare('INSERT OR REPLACE INTO writer VALUES(1,?,?)').run(process.pid,this.token);
   const s:State=existing?JSON.parse(existing.state):{...defaults,cursor:0,nextAt:this.now()+30000,notBefore:this.now()+30000,activeRun:null,lastError:null,failures:0,cycles:0};
   this.validateState(s);
   if(s.activeRun&&this.lab.runState(s.activeRun)?.uncertain){s.enabled=false;s.lastError='APPLICATION_UNCERTAIN';}
   this.db.prepare("UPDATE jobs SET status='interrupted' WHERE status='running'").run();
   s.activeRun=null;s.notBefore=Math.max(s.notBefore,this.now()+30000);this.save(s);
  });}catch(e){this.db.close();throw e;}
 }
 private transaction<T>(f:()=>T):T{this.db.exec('BEGIN IMMEDIATE');try{const r=f();this.db.exec('COMMIT');return r;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 private validateState(s:State){if(s.retryTeacher!==undefined&&!(LOCAL_TEACHER_MODELS as readonly string[]).includes(s.retryTeacher)||s.retryTopic!==undefined&&!text(s.retryTopic)||s.activeCurriculumRepair!==undefined&&typeof s.activeCurriculumRepair!=='boolean')throw new Error('INVALID_RETRY_STATE');validateSchoolConfig({enabled:s.enabled,intervalMinutes:s.intervalMinutes,roundsPerCycle:s.roundsPerCycle,topics:s.topics,autoApplyReviewed:s.autoApplyReviewed});
  if(![s.cursor,s.failures,s.cycles].every(n=>Number.isSafeInteger(n)&&n>=0)||![s.nextAt,s.notBefore].every(n=>Number.isFinite(n)&&n>=0)||s.activeRun!==null&&typeof s.activeRun!=='string'||s.lastError!==null&&typeof s.lastError!=='string')throw new Error('INVALID_SCHOOL_STATE');}
 private load():State{const r=this.db.prepare('SELECT state FROM settings WHERE id=1').get() as any;const s=JSON.parse(r.state);this.validateState(s);return s;}
 private save(s:State){this.validateState(s);this.db.prepare('INSERT OR REPLACE INTO settings VALUES(1,?,?)').run(this.owner,JSON.stringify(s));}
 private assertOwner(owner:string){if(this.closed)throw new Error('SCHOOL_CLOSED');if(owner!==this.owner)throw new Error('SCHOOL_NOT_OWNED');}
 status(){const s=this.load();return {continuous:s.intervalMinutes===0,teacherRotation:true,schema:'oi.teacher-school.v1',...s,localOnly:true,quietSeconds:30,activeInteractions:this.interactions.size,minimumFreeGiB:2,
  independentTruthVerification:false,languageWeightsTrained:false,
  jobs:this.db.prepare('SELECT * FROM jobs ORDER BY created DESC,rowid DESC LIMIT 50').all().map((j:any)=>({...j,assessment:j.run_id?this.lab.runState(j.run_id):null}))};}
 enableInitialDefaults(){if(this.fresh){const s=this.load();if(this.lab.hasSchoolHistory()){s.enabled=false;s.lastError='SCHOOL_STATE_MISSING_REVIEW_REQUIRED';this.save(s);return;}
  s.enabled=true;this.save(s);this.lab.schoolEvent('school-initialized',{...defaults,enabled:true,authority:'user-requested-autonomous-teachers',independentTruthVerification:false});}}
 /** Explicit administrator deployment request, applied once. Later UI pauses survive restart. */
 enableContinuousRequest(requestId:string){
  if(!['continuous-teaching-20261031','continuous-teaching-20261101'].includes(requestId))throw new Error('INVALID_CONTINUOUS_REQUEST');
  if(this.db.prepare('SELECT id FROM requests WHERE id=?').get(requestId))return false;
  const s=this.load();
  if(s.activeRun||this.lab.activeRunId())throw new Error('TEACHER_BUSY');
  if(s.lastError==='APPLICATION_UNCERTAIN'||s.lastError==='RECALL_NOT_CONFIRMED'&&!this.lab.legacySchoolConflictOnly(this.owner))return false;
  this.transaction(()=>{s.enabled=true;s.intervalMinutes=0;s.roundsPerCycle=1;s.autoApplyReviewed=true;
   s.topics=[...CONTINUOUS_TOPICS];s.cursor=0;s.nextAt=this.now();s.notBefore=this.now()+30000;s.lastError=null;
   this.save(s);this.db.prepare('INSERT INTO requests VALUES(?,?)').run(requestId,this.now());});
  this.lab.schoolEvent('school-continuous-request-applied',{requestId,topics:s.topics,intervalMinutes:0,enabled:true,authority:'explicit-user-deployment-request'});
  return true;
 }
 async configure(owner:string,input:unknown){this.assertOwner(owner);const c=validateSchoolConfig(input),s=this.load();const was=s.enabled,revoked=s.autoApplyReviewed&&!c.autoApplyReviewed;
  Object.assign(s,c);s.cursor%=c.topics.length;if(c.enabled&&!was){s.nextAt=this.now();s.notBefore=this.now();}this.save(s);
  this.lab.schoolEvent('school-configured',{...c,independentTruthVerification:false});
  if((!c.enabled||revoked)&&s.activeRun&&this.lab.activeRunId()===s.activeRun){await this.lab.stop();this.settle();}
  return this.status();
 }
 enqueue(owner:string,input:unknown){this.assertOwner(owner);const v=input as {topic:string};
  if(!v||Object.keys(v).join()!=='topic'||!text(v.topic))throw new Error('INVALID_SCHOOL_TOPIC');
  if((this.db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE status IN ('queued','running')").get() as any).n>=20)throw new Error('SCHOOL_QUEUE_FULL');
  const id=crypto.randomUUID();this.db.prepare("INSERT INTO jobs VALUES(?,?,?,'queued',NULL,0,?)").run(id,owner,v.topic,this.now());
  this.lab.schoolEvent('school-topic-queued',{jobId:id,topic:v.topic});return {id,status:'queued',paused:!this.load().enabled};
 }
 async submitTopic(owner:string,input:unknown){
  this.assertOwner(owner);const s=this.load();
  if(s.lastError==='APPLICATION_UNCERTAIN'||s.lastError==='RECALL_NOT_CONFIRMED'&&!this.lab.legacySchoolConflictOnly(owner))throw new Error('SCHOOL_REVIEW_REQUIRED');
  const queued=this.enqueue(owner,input);
  await this.configure(owner,{enabled:true,intervalMinutes:0,roundsPerCycle:1,autoApplyReviewed:true,topics:s.topics});
  return {...queued,paused:false,automaticTeaching:true};
 }
 private settle(){const s=this.load();if(!s.activeRun)return;const run=this.lab.runState(s.activeRun);if(!run||['running','stopping'].includes(run.status))return;
  const job=this.db.prepare('SELECT * FROM jobs WHERE run_id=? AND status=?').get(s.activeRun,'running') as any;
  const uncertain=run.uncertain>0;const deferred=!uncertain&&s.lastError==='INTERACTIVE_PREEMPTED'&&run.status==='stopped';
  const noUsefulProposal=run.proposed===0||run.topicRejected>0&&run.applied===0||run.deferred>0&&run.applied===0;
  const retryProposal=!!job&&!uncertain&&run.status==='completed'&&noUsefulProposal&&job.attempts<2;
  const retryCurriculum=!job&&!s.activeCurriculumRepair&&!uncertain&&run.status==='completed'&&noUsefulProposal;
  this.transaction(()=>{
   const finished=run.status!=='completed'?'interrupted':run.proposed===0?'no-valid-lesson':run.applied===0?(run.awaitingEvidence>0?'awaiting-evidence':run.withheld>0?'withheld':'not-applied'):'completed';
   if(job)this.db.prepare('UPDATE jobs SET status=? WHERE id=?').run(retryProposal||deferred&&job.attempts<3?'queued':finished,job.id);
   if(!job&&s.activeCurriculumRepair&&run.status==='completed'){delete s.retryTopic;delete s.retryTeacher;}
   if(retryCurriculum){s.retryTopic=this.lab.runTopic(s.activeRun!);s.retryTeacher=LOCAL_TEACHER_MODELS.find(m=>m!==this.lab.runTeacher(s.activeRun!));}
   s.activeCurriculumRepair=false;
   if(uncertain){s.enabled=false;s.lastError='APPLICATION_UNCERTAIN';}
   else if(run.applied>run.readbackConfirmed+run.conflicts){s.enabled=false;s.lastError='RECALL_NOT_CONFIRMED';}
   else if(!deferred)s.lastError=run.status==='completed'?(run.awaitingEvidence>0?'EVIDENCE_REQUIRED':s.autoApplyReviewed&&run.newlyArchived===0?'NO_NEW_LESSON':null):'RUN_INTERRUPTED';
   s.activeRun=null;s.cycles++;s.nextAt=this.now()+Math.max(1000,s.intervalMinutes*60000);s.notBefore=deferred?this.now()+30000:retryProposal||retryCurriculum?this.now()+1000:this.now();this.save(s);
  });
  this.lab.schoolEvent('school-cycle-finished',{runStatus:run.status,jobId:job?.id??null,deferred,uncertain,retryProposal,retryCurriculum,assessment:run,assessmentScope:'same-key-retention-not-unseen-reasoning',automaticUncertainRetry:false});
 }
 beginInteraction(){
  if(this.closed)return ()=>{};
  const token=Symbol();this.interactions.add(token);try{this.interactive();}catch(error){this.interactions.delete(token);throw error;}let released=false;
  return ()=>{if(released)return;released=true;this.interactions.delete(token);this.lastInteractive=this.now();};
 }
 private interactionBlocked(){return this.interactions.size>0||this.now()-this.lastInteractive<30000;}
 interactive(){if(this.closed)return;this.lastInteractive=this.now();const s=this.load();
  if(!this.preemption&&s.activeRun&&this.lab.activeRunId()===s.activeRun){s.lastError='INTERACTIVE_PREEMPTED';this.save(s);
   this.preemption=this.lab.stop().then(()=>this.settle()).catch(()=>{if(!this.closed){const next=this.load();next.lastError='PREEMPTION_NOT_CONFIRMED';this.save(next);}}).finally(()=>{this.preemption=undefined;});
  }
 }
 tick():Promise<void>{if(this.closed)return Promise.resolve();if(this.work)return this.work;
  const work=this.doTick().catch(()=>{if(!this.closed){try{this.defer(this.load(),'SCHOOL_TICK_NOT_CONFIRMED',this.now()+60000);}catch{console.error('[TEACHER_SCHOOL_STATE_NOT_CONFIRMED]');}}}).finally(()=>{if(this.work===work)this.work=undefined;});this.work=work;return work;
 }
 private async doTick(){
  this.settle();let s=this.load();const now=this.now();
  if(this.closed||!s.enabled||s.activeRun||this.lab.activeRunId()||this.preemption||now<s.notBefore||this.interactionBlocked())return;
  const job=this.db.prepare("SELECT * FROM jobs WHERE status='queued' ORDER BY created,rowid LIMIT 1").get() as any;
  if(!job&&!s.retryTopic&&now<s.nextAt)return;
  let readiness:{ready:boolean;reason:string};
  try{readiness=await this.studentReady();}catch{if(!this.closed)this.defer(this.load(),'STUDENT_READINESS_NOT_CONFIRMED',now+30000);return;}
  if(this.closed)return;s=this.load();if(!s.enabled||this.interactionBlocked())return;
  if(!readiness.ready){this.defer(this.load(),readiness.reason,now+30000);return;}
  // Low disk pauses before journal rewrites; no history is discarded to make room.
  if(!this.diskReady()){this.defer(this.load(),'LOW_DISK_SPACE',now+3600000);return;}
  try{this.lab.maintainJournal();}catch{this.defer(this.load(),'LOG_ARCHIVE_NOT_CONFIRMED',now+3600000);return;}
  if(this.assessment){try{await this.assessment(s.cycles);}catch{this.lab.schoolEvent('learning-assessment-unavailable',{scope:'no-pass-claimed',trainingMutation:false});}
   if(this.closed)return;s=this.load();if(!s.enabled||this.interactionBlocked())return;}
  if(this.lab.eventCount()>=99900||!this.diskReady()){
   this.defer(this.load(),this.lab.eventCount()>=99900?'LOG_CAPACITY':'LOW_DISK_SPACE',now+3600000);return;
  }
  try{
   const repairing=!job&&!!s.retryTopic;
   const topic=job?.topic??s.retryTopic??s.topics[s.cursor%s.topics.length];
   const alternate=job?.attempts>0&&job.run_id?LOCAL_TEACHER_MODELS.find(m=>m!==this.lab.runTeacher(job.run_id)):repairing?s.retryTeacher:undefined;
   const models=alternate?[alternate,...LOCAL_TEACHER_MODELS.filter(m=>m!==alternate)]:s.cycles%2?[...LOCAL_TEACHER_MODELS].reverse():[...LOCAL_TEACHER_MODELS];
   const result=await this.lab.start(this.owner,{topic,models,rounds:s.roundsPerCycle,autoArithmetic:true},{autoReviewed:s.autoApplyReviewed});
   const current=this.load();
   if(this.closed||!current.enabled||s.autoApplyReviewed&&!current.autoApplyReviewed||this.interactionBlocked()){
    await this.lab.stop();if(!this.closed)this.defer(current,this.interactionBlocked()?'INTERACTIVE_PREEMPTED':'POLICY_CHANGED',this.now()+30000);return;
   }
   this.transaction(()=>{current.activeRun=result.id;current.activeCurriculumRepair=repairing;current.failures=0;current.lastError=null;
    if(job)this.db.prepare("UPDATE jobs SET status='running',run_id=?,attempts=attempts+1 WHERE id=?").run(result.id,job.id);else if(!repairing)current.cursor=(current.cursor+1)%current.topics.length;
    this.save(current);});
   this.lab.schoolEvent('school-cycle-started',{runId:result.id,jobId:job?.id??null,topic,mode:job?'user-topic':repairing?'curriculum-repair':'curriculum',teacher:models[0],reviewer:models[1],autoApplyReviewed:s.autoApplyReviewed,independentTruthVerification:false});
   this.settle();
  }catch{if(!this.closed){const current=this.load();current.failures=Math.min(6,current.failures+1);this.defer(current,'LOCAL_TEACHER_NOT_READY_OR_BUSY',this.now()+Math.min(3600000,60000*2**current.failures));}}
 }
 private defer(s:State,reason:string,until:number){const changed=s.lastError!==reason;s.lastError=reason;s.notBefore=until;this.save(s);if(changed)this.lab.schoolEvent('school-deferred',{reason,nextAttemptAt:until});}
 start(){if(this.closed||this.timer)return;this.timer=setInterval(()=>{void this.tick().catch(()=>{/* No overlapping or unbounded retries. Durable state remains inspectable. */});},1000);this.timer.unref();}
 async close(){if(this.closed)return;this.closed=true;if(this.timer)clearInterval(this.timer);await Promise.allSettled([this.work,this.preemption]);
  const s=this.load();if(s.activeRun&&this.lab.activeRunId()===s.activeRun){await this.lab.stop();this.settle();}
  this.db.prepare('DELETE FROM writer WHERE token=?').run(this.token);this.db.close();
 }
}
