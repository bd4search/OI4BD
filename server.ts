import {reconcileTeacherMemory} from './src/server/reconcileTeacherMemory';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Organic Brain Full-Stack Server
 * ব্যাকএন্ডে স্বাবলম্বী জৈবিক মস্তিষ্ক ইঞ্জিন (Autonomous Persistent Brain Service)
 */

import express from 'express';
import {drainHttpServer} from './src/server/drainHttpServer';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';
import path from 'path';
import { fileURLToPath } from 'url';
import { DATA_DIRECTORY } from './src/utils/dataDirectory';
import { OrganicBrain } from './src/biophysics/OrganicBrain';
import { LinguisticCortex } from './src/biophysics/LinguisticCortex';
import { DocumentLearningEngine } from './src/biophysics/DocumentLearningEngine';
import { EngramPersistenceEngine } from './src/biophysics/EngramPersistenceEngine';
import { SecurityIdentityEngine, type SecurityRole } from './src/security/SecurityIdentityEngine';
import { BrainRelationshipEngine } from './src/biophysics/BrainRelationshipEngine';
import { PersonBrainSessionEngine } from './src/biophysics/PersonBrainSessionEngine';
import { AutonomousLifeLoop } from './src/biophysics/AutonomousLifeLoop';
import { CognitiveCycleEngine } from './src/biophysics/CognitiveCycleEngine';
import { PredictivePerceptionEngine } from './src/biophysics/PredictivePerceptionEngine';
import { MotivationGoalEngine } from './src/biophysics/MotivationGoalEngine';
import { ActionPlanningEngine } from './src/biophysics/ActionPlanningEngine';
import { SafeActionExecutionEngine } from './src/biophysics/SafeActionExecutionEngine';
import { AdaptiveLearningEngine } from './src/biophysics/AdaptiveLearningEngine';
import { SelfModelEngine } from './src/biophysics/SelfModelEngine';
import { EpisodicSemanticMemoryEngine } from './src/biophysics/EpisodicSemanticMemoryEngine';
import { ArchiveKnowledgeReplayEngine, parseMemoryCommand } from './src/biophysics/ArchiveKnowledgeReplayEngine';
import { CognitivePipelineEngine } from './src/biophysics/CognitivePipelineEngine';
import { CognitiveWorkspaceEngine } from './src/biophysics/CognitiveWorkspaceEngine';
import { BrainMutationScheduler } from './src/biophysics/BrainMutationScheduler';
import { LocalTransactionalPersistence } from './src/biophysics/LocalTransactionalPersistence';
import { OrganicBrainSupervisor } from './src/biophysics/OrganicBrainSupervisor';
import { DocumentJobService } from './src/biophysics/DocumentJobService';
import { ChunkUploadStore, UPLOAD_LIMITS } from './src/biophysics/ChunkUploadStore';
import { visualCapabilities } from './src/biophysics/LocalVisualInput';
import { chatTestTrace, runtimeTestSnapshot } from './src/biophysics/ChatDiagnostics';
import {finalAnswerMechanism} from './src/biophysics/MechanismEvidence';
import { documentEvidenceScore } from './src/biophysics/DocumentRelevance';
import {AUDIO_LIMITS,type AudioLabel} from './src/biophysics/LocalAudioPerception';
import {runAlignedEar} from './src/biophysics/runAlignedEar';
import {SharedBrainPersistence} from './src/biophysics/SharedBrainPersistence';
import {openSharedBrainPreview} from './src/biophysics/openSharedBrainPreview';
import {sharedBrainPreviewRouter} from './src/server/SharedBrainPreviewRouter';
import {LocalTeacherProvider} from './src/server/LocalTeacherProvider';
import {TeacherLab} from './src/server/TeacherLab';
import {TeacherSchool,shouldRunTeacherSchool} from './src/server/TeacherSchool';
import {teacherLabRouter} from './src/server/TeacherLabRouter';
import {storeTeacherLesson} from './src/server/storeTeacherLesson';
import {LocalTeacherRecall,maySearchTeacherMemory} from './src/server/LocalTeacherRecall';
import {TeacherLearningAssessment} from './src/server/TeacherLearningAssessment';
import {LocalUtteranceTeacher} from './src/server/LocalUtteranceTeacher';
import {spawn} from 'node:child_process';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const sharedPreviewRequested=process.env.NW_SHARED_BRAIN_PREVIEW==='1';
if(sharedPreviewRequested&&(process.env.NW_INTEGRATION_LOOPBACK_ONLY!=='1'||!process.env.NW_DATA_DIR||!path.isAbsolute(process.env.NW_DATA_DIR)))
  throw new Error('Shared preview requires explicit isolated data and loopback-only transport; it is not a production release mode');

const app = express();
app.use((_req,res,next)=>{if(shuttingDown){res.setHeader("Connection","close");res.status(503).json({error:"Server is saving state for restart"});return;}next();});
app.use((req,res,next)=>{
  if(sharedPreviewRequested&&req.path.startsWith('/api/integration/'))return res.status(503).json({error:'External integration is unavailable in shared preview.'});next();
});
if (process.env.NODE_ENV === 'production') {
  app.disable('x-powered-by');
  app.use((_req,res,next)=>{res.setHeader('Strict-Transport-Security','max-age=31536000; includeSubDomains');next();});
}
const PORT = Number(process.env.PORT) || 3000;


// NewWorld read-only integration boundary. Disabled unless a shared secret is configured.
const nwIntegrationEpoch = crypto.randomBytes(32).toString('hex');
const nwIntegrationNonces = new Map<string, number>();
const nwIntegrationPath = '/api/integration/v1/knowledge-query';

app.get('/api/integration/v1/challenge', (_req, res) => {
  if (!process.env.NEWWORLD_ORGANIC_BRAIN_HMAC_KEY ||
      Buffer.byteLength(process.env.NEWWORLD_ORGANIC_BRAIN_HMAC_KEY, 'utf8') < 32) {
    return res.status(503).json({ error: 'Integration is not configured' });
  }
  res.set('Cache-Control', 'no-store');
  res.json({ epoch: nwIntegrationEpoch, timestamp: Date.now() });
});

app.post(
  nwIntegrationPath,
  express.json({ limit: '16kb', strict: true, type: 'application/json' }),
  (req, res) => {
    const secret = process.env.NEWWORLD_ORGANIC_BRAIN_HMAC_KEY;
    if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
      return res.status(503).json({ error: 'Integration is not configured' });
    }

    const timestampText = req.header('x-nw-timestamp') || '';
    const nonce = req.header('x-nw-nonce') || '';
    const epoch = req.header('x-nw-epoch') || '';
    const suppliedSignature = req.header('x-nw-signature') || '';

    if (!/^[0-9]{13}$/.test(timestampText) ||
        Math.abs(Date.now() - Number(timestampText)) > 30_000 ||
        !/^[A-Za-z0-9_-]{16,128}$/.test(nonce) ||
        epoch !== nwIntegrationEpoch ||
        !/^[a-f0-9]{64}$/.test(suppliedSignature)) {
      return res.status(401).json({ error: 'Invalid integration authentication' });
    }

    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        Object.keys(body).length !== 1 ||
        typeof body.query !== 'string' ||
        body.query.trim().length === 0 ||
        body.query.length > 4000 ||
        Buffer.byteLength(JSON.stringify(body), 'utf8') > 16 * 1024) {
      return res.status(400).json({ error: 'Invalid query request' });
    }

    const now = Date.now();
    for (const [key, expiresAt] of nwIntegrationNonces) {
      if (expiresAt <= now) nwIntegrationNonces.delete(key);
    }
    if (nwIntegrationNonces.size >= 10_000) {
      return res.status(503).json({ error: 'Integration replay cache is full' });
    }

    const signedText = [
      epoch, timestampText, nonce, 'POST', nwIntegrationPath,
      JSON.stringify(body),
    ].join('\n');
    const expected = crypto.createHmac('sha256', secret)
      .update(signedText, 'utf8').digest();
    const supplied = Buffer.from(suppliedSignature, 'hex');

    if (supplied.length !== expected.length ||
        !crypto.timingSafeEqual(supplied, expected)) {
      return res.status(401).json({ error: 'Invalid integration authentication' });
    }

    const replayKey = `${epoch}:${nonce}`;
    if (nwIntegrationNonces.has(replayKey)) {
      return res.status(401).json({ error: 'Request replay rejected' });
    }
    nwIntegrationNonces.set(replayKey, now + 60_000);

    const account = (req as any).account;
    if (account) {
      return res.status(500).json({ error: 'Unexpected integration account context' });
    }

    // Bind this integration credential to one explicitly configured memory owner.
    // Never let a remote client select another person's memory.
    const configuredOwner = process.env.NEWWORLD_ORGANIC_BRAIN_MEMORY_OWNER_ID;
    if (!configuredOwner || !/^[A-Za-z0-9:_-]{1,128}$/.test(configuredOwner)) {
      return res.status(503).json({ error: 'Integration memory owner is not configured' });
    }

    // get(id) creates a new person when the ID is unknown, so check first.
    if (!personSessions.has(configuredOwner)) {
      return res.status(404).json({ error: 'Configured memory owner does not exist' });
    }

    const person = personSessions.get(configuredOwner);
    const recall = person.docs.reconstructKnowledge(body.query, 6);
    const snippet = recall?.reconstructedText || person.docs.searchKnowledge(body.query);

    res.set('Cache-Control', 'no-store');
    const hasSnippet = typeof snippet === 'string' && snippet.trim().length > 0;
    return res.json({
      success: true,
      query: body.query,
      recalledSnippet: hasSnippet ? snippet : null,
      biologicalRecall: recall ? {
        conceptIds: recall.conceptIds,
        activations: recall.activations,
        pathway: recall.pathway,
        authority: 'distributed-engram-reconstruction',
      } : null,
      recallAuthority: recall ? 'biological' : 'lexical-fallback',
    });
  },
);


app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

const isSecureRequest=(req:express.Request):boolean=>Boolean((req as any).secure||(req.socket as any).encrypted||(process.env.TRUST_PROXY==='1'&&String(req.headers['x-forwarded-proto']||'').split(',')[0].trim().toLowerCase()==='https'));
const sessionCookieName=(req:express.Request):string=>isSecureRequest(req)?'__Host-oi_session':'oi_session';
const sessionCookieAttributes=(req:express.Request):string=>isSecureRequest(req)?'; Secure; HttpOnly; SameSite=Strict; Path=/':'; HttpOnly; SameSite=Strict; Path=/';
const cookieValue=(req:express.Request,name:string):string|undefined=>{const raw=req.headers.cookie||'';for(const part of raw.split(';')){const [k,...v]=part.trim().split('=');if(k===name)return decodeURIComponent(v.join('='));}return undefined;};
const setSessionCookie=(req:express.Request,res:express.Response,token:string)=>res.setHeader('Set-Cookie',`${sessionCookieName(req)}=${encodeURIComponent(token)}; Max-Age=28800${sessionCookieAttributes(req)}`);
const clearSessionCookie=(req:express.Request,res:express.Response)=>res.setHeader('Set-Cookie',`${sessionCookieName(req)}=; Max-Age=0${sessionCookieAttributes(req)}`);
const currentAccount=(req:express.Request)=>security.authenticate(cookieValue(req,sessionCookieName(req)));
const requireAuth=(req:express.Request,res:express.Response,next:express.NextFunction)=>{const account=currentAccount(req);if(!account)return res.status(401).json({error:'Authentication required'});(req as any).account=account;next();};
const requireFounder=(req:express.Request,res:express.Response,next:express.NextFunction)=>{const account=(req as any).account||currentAccount(req);if(!account||account.role!=='founder')return res.status(403).json({error:'Founder authorization required'});(req as any).account=account;next();};

// ==========================================
// ০. নিরাপদ পরিচয়, সম্পর্ক ও Founder authorization
// ==========================================
app.get('/api/auth/me',(req,res)=>res.json({authenticated:Boolean(currentAccount(req)),account:currentAccount(req)}));
app.post('/api/auth/create',(req,res)=>{try{const {username,password,displayName}=req.body||{};const account=security.createUser(String(username||''),String(password||''),String(displayName||''));const login=security.login(String(username),String(password));setSessionCookie(req,res,login.token);res.status(201).json({success:true,account});}catch(err:any){res.status(400).json({success:false,error:err.message||'Account creation failed'});}});
app.post('/api/auth/login',(req,res)=>{try{const {username,password}=req.body||{};const login=security.login(String(username||''),String(password||''));setSessionCookie(req,res,login.token);res.json({success:true,account:login.account});}catch(err:any){res.status(401).json({success:false,error:err.message||'Login failed'});}});
app.post('/api/auth/logout',(req,res)=>{security.logout(cookieValue(req,sessionCookieName(req)));clearSessionCookie(req,res);res.json({success:true});});
app.get('/api/admin/accounts',requireFounder,(_req,res)=>res.json({success:true,accounts:security.listAccounts()}));
app.post('/api/admin/accounts/:id/disable',requireFounder,(req,res)=>{try{res.json({success:true,account:security.setDisabled(req.params.id,true)});}catch(err:any){res.status(400).json({success:false,error:err.message});}});
app.post('/api/admin/accounts/:id/enable',requireFounder,(req,res)=>{try{res.json({success:true,account:security.setDisabled(req.params.id,false)});}catch(err:any){res.status(400).json({success:false,error:err.message});}});

// সব Brain API এখন authentication boundary-এর ভেতরে।
app.use('/api/brain/chat', (_req,res,next)=>{
  res.locals.testRequestId = crypto.randomUUID();
  res.setHeader('X-OI-Request-ID', res.locals.testRequestId);
  const started = performance.now();
  res.once('finish', () => console.info('[OI_CHAT_REQUEST]', JSON.stringify({
    requestId: res.locals.testRequestId, httpStatus: res.statusCode, durationMs: performance.now() - started,
  })));
  next();
});
app.use('/api/brain',requireAuth);


// ব্যাকএন্ডে লাইভ জীবন্ত অর্গানিক মস্তিষ্ক ইনস্ট্যান্স (Persistent Backend Organic Brain)
const backendBrain = new OrganicBrain();
const linguisticCortex = new LinguisticCortex(backendBrain);
const documentLearningEngine = new DocumentLearningEngine(backendBrain, linguisticCortex);
const security = new SecurityIdentityEngine();
const relationships = new BrainRelationshipEngine();
const personSessions = new PersonBrainSessionEngine(backendBrain);
let sharedPreview:SharedBrainPersistence|undefined;

const localPersistence = new LocalTransactionalPersistence(DATA_DIRECTORY);

const brainSupervisor = new OrganicBrainSupervisor(backendBrain, localPersistence, {
  failureThreshold: 3,
  cooldownMs: 10_000,
  windowMs: 60_000,
  maxRecoveriesPerWindow: 3,
});

const cognitiveCycle = new CognitiveCycleEngine(
  path.join(DATA_DIRECTORY, 'cognitive_cycle_state.json'),
);

const perception = new PredictivePerceptionEngine(
  path.join(DATA_DIRECTORY, 'perception_state.json'),
);

const motivation = new MotivationGoalEngine(
  path.join(DATA_DIRECTORY, 'motivation_state.json'),
);

const actionPlanner = new ActionPlanningEngine(
  path.join(DATA_DIRECTORY, 'action_plan_state.json'),
);

const actionExecutor = new SafeActionExecutionEngine(
  path.join(DATA_DIRECTORY, 'action_execution_state.json'),
  path.join(DATA_DIRECTORY, 'action_execution_state.json.journal.jsonl'),
  localPersistence,
);

const adaptiveLearning = new AdaptiveLearningEngine(
  path.join(DATA_DIRECTORY, 'adaptive_learning_state.json'),
);

const selfModel = new SelfModelEngine(
  path.join(DATA_DIRECTORY, 'self_model_state.json'),
);

const episodicMemory = new EpisodicSemanticMemoryEngine(
  path.join(DATA_DIRECTORY, 'episodic_semantic_memory.json'),
  {readOnly:sharedPreviewRequested},
);
const archiveKnowledge = new ArchiveKnowledgeReplayEngine(
  episodicMemory.getArchivePath(), path.join(DATA_DIRECTORY, 'archive_knowledge_replay.json'),
);
const documentJobs = new DocumentJobService(path.join(DATA_DIRECTORY, 'document_jobs.json'));
const documentUploads = new ChunkUploadStore(path.join(DATA_DIRECTORY, 'document_uploads'));
app.use('/api/brain', (req, res, next) => {
  const owner = (req as any).account?.id;
  if (owner && documentJobs.busy(owner) && req.method !== 'GET' &&
      !req.path.startsWith('/document-jobs') && !req.path.startsWith('/document-uploads') && req.path !== '/learn-document') {
    return res.status(423).json({ error: 'Your document is processing. Wait for it to finish before changing this person memory.' });
  }
  next();
});

const cognitiveWorkspace = new CognitiveWorkspaceEngine(
  path.join(DATA_DIRECTORY, 'cognitive_workspace_state.json'),
);

let semanticInquiryCursor=0;
const autonomousLifeLoop = new AutonomousLifeLoop({
  storagePath: path.join(DATA_DIRECTORY, 'autonomous_life_state.json'),
  tickMs: 1000,
  onIntent: (intent) => {
    const hour = new Date().getHours();
    const phase = hour >= 1 && hour < 6 ? 'sleep' :
      hour >= 9 && hour < 18 ? 'focus' :
      hour >= 22 || hour < 1 ? 'rest' : 'wake';
    cognitiveCycle.cycle({
      phase,
      eventCount: intent.reason.includes('event queue') ? 1 : 0,
      intentKind: intent.kind,
    });
    // Per-person bounded local inquiry. No network, notifications or cross-owner search.
    void brainMutationScheduler.run('semantic-inquiry', () => {
      const owners=personSessions.list();if(!owners.length)return;
      const batch=Array.from({length:Math.min(8,owners.length)},(_,i)=>owners[(semanticInquiryCursor+i)%owners.length]);
      semanticInquiryCursor=(semanticInquiryCursor+batch.length)%owners.length;
      for(const id of batch){
        if(documentJobs.busy(id))continue;
        const person=personSessions.get(id),before=person.cognitive.exportState();
        if(!person.cognitive.advanceSemanticInquiry())continue;
        try{personSessions.savePerson(id);}
        catch(error){person.cognitive.importState(before);throw error;}
      }
    }, 'semantic-inquiry').catch(()=>console.error('[SEMANTIC_INQUIRY_SAVE_FAILED]'));
    if (intent.kind !== 'consolidate') return;
    try {
      archiveKnowledge.replay();
      if (documentJobs.busy(founderId)) return;
      const founderSession = personSessions.get(founderId);
      founderSession.docs.advanceSystemsConsolidationRuntime(60_000, true);
      personSessions.savePerson(founderId);
    } catch (err) {
      console.error('[AUTONOMOUS_LIFE_CONSOLIDATION_FAILED]', err);
    }
  },
});

const brainMutationScheduler = new BrainMutationScheduler();
const cognitivePipeline = new CognitivePipelineEngine(
  { autonomousLifeLoop, perception, motivation, actionPlanner, actionExecutor, adaptiveLearning, selfModel, episodicMemory, workspace: cognitiveWorkspace },
  path.join(DATA_DIRECTORY, 'cognitive_pipeline_trace.jsonl'),
  localPersistence,
);

// ১. স্থায়ী বায়োলজিক্যাল এংগ্রাম স্ন্যাপশট থেকে পুরনো founder/runtime state পুনরুদ্ধার
const engramLoaded = EngramPersistenceEngine.loadSnapshot(
  backendBrain,
  linguisticCortex,
  documentLearningEngine
);
if (engramLoaded) {
  console.log('✓ [EngramPersistenceEngine] স্থায়ী সেলুলার এংগ্রাম থেকে স্মৃতি সফলভাবে রিস্টোর হয়েছে।');
} else {
  console.log('ℹ [EngramPersistenceEngine] নতুন এংগ্রাম ইনিশিয়ালাইজেশন হচ্ছে।');
}

// Legacy global snapshot থেকে founder-এর person-scoped brain-এ একবারই migration.
// এরপর live user memory আর global linguisticCortex/documentLearningEngine-এ লেখা হয় না।
let localBrainRecoveryRestored = false;
try {
  const persistedBrain = localPersistence.loadSnapshot('organic-brain');
  const brainSnapshot = persistedBrain?.payload as ReturnType<OrganicBrain['exportState']> | undefined;
  if (brainSnapshot) {
    backendBrain.restoreHydratableSnapshot(brainSnapshot);
    localBrainRecoveryRestored = true;
    console.info('[LOCAL_PERSISTENCE_RECOVERED] OrganicBrain snapshot restored.');
  }
} catch (error) {
  console.error('[LOCAL_PERSISTENCE_RECOVERY_FAILED]', error);
}
const verifiedFounders=security.listAccounts().filter(a=>a.role==='founder'&&!a.disabled);
if(sharedPreviewRequested&&verifiedFounders.length!==1)throw new Error('Shared preview requires exactly one authenticated founder');
const founderId = verifiedFounders.length===1?verifiedFounders[0].id:'founder:devobaydulbc';
if (!personSessions.has(founderId)) {
  if(sharedPreviewRequested)throw new Error('Shared preview needs an existing staged primary; no automatic founder migration');
  const founderSession = personSessions.get(founderId);
  founderSession.cortex.importEngramState(linguisticCortex.exportEngramState());
  founderSession.docs.importEngramState(documentLearningEngine.exportEngramState());
  if (!personSessions.savePerson(founderId)) {
    throw new Error('Legacy founder engram migration was not persisted.');
  }
  console.log('✓ [PersonBrainSessionEngine] legacy founder engram person-scoped memory-তে migrate হয়েছে।');
}

// Restore biological traces only when the founder's persisted cellular state is empty.
const founderCellularSession = personSessions.get(founderId);
const cellularRecovery = sharedPreviewRequested?{rebuilt:false,concepts:0}:founderCellularSession.docs.rebuildCellularTracesFromFactsIfEmpty();
if(sharedPreviewRequested){
  if(!process.env.NW_SHARED_BRAIN_STAGE)throw new Error('Explicit verified offline shared stage required');
  sharedPreview=await openSharedBrainPreview({stageFile:process.env.NW_SHARED_BRAIN_STAGE,dataDirectory:DATA_DIRECTORY,
    founderAccountId:founderId,authenticatedAccountIds:security.listAccounts().filter(a=>!a.disabled).map(a=>a.id),primary:founderCellularSession});
  app.use('/api/brain',sharedBrainPreviewRouter(sharedPreview,documentJobs));
}else autonomousLifeLoop.start();
// Teacher inputs never receive existing private chats, names, audio or weights.
// The founder explicitly selects curriculum and approves ordinary facts.
const teacherRecall=new LocalTeacherRecall();
const utteranceTeacher=new LocalUtteranceTeacher();
const teacherLab=sharedPreviewRequested?null:new TeacherLab(path.join(DATA_DIRECTORY,'teacher_lab.sqlite'),new LocalTeacherProvider(),
 async(owner,lesson,provenance)=>{
  if(owner!==founderId)throw new Error('Teacher target must be the existing founder brain');
  const result=await brainMutationScheduler.run('teacher-reviewed-memory',()=>{
   if(documentJobs.busy(owner))throw new Error('Founder document work is active');
   return storeTeacherLesson(episodicMemory,archiveKnowledge,owner,lesson,provenance);
  });
  if(!result)throw new Error('Teacher memory mutation was not scheduled');return result;
 });
if(teacherLab)await brainMutationScheduler.run('teacher-evidence-reconciliation',()=>teacherLab.reconcileEvidence(founderId,input=>reconcileTeacherMemory(episodicMemory,archiveKnowledge,input)));
const teacherAssessment=teacherLab?new TeacherLearningAssessment(teacherLab,archiveKnowledge,founderId):null;
const teacherSchool=teacherLab?new TeacherSchool(path.join(DATA_DIRECTORY,'teacher_school.sqlite'),teacherLab,founderId,Date.now,undefined,async()=>{
 let memory=archiveKnowledge.status(founderId);
 if(documentJobs.busy(founderId))return {ready:false,reason:'STUDENT_BUSY'};
 if(!memory.caughtUp){await brainMutationScheduler.run('teacher-school-replay',()=>archiveKnowledge.replay());memory=archiveKnowledge.status(founderId);}
 if(!memory.caughtUp)return {ready:false,reason:'STUDENT_REPLAY_PENDING'};
 return memory.retainedRoots+4>=memory.rootLimit?{ready:false,reason:'STUDENT_INDEX_CAPACITY'}:{ready:true,reason:''};
},cycle=>teacherAssessment!.tick(cycle)):null;
if(teacherSchool&&shouldRunTeacherSchool(process.env)){
 teacherSchool.enableInitialDefaults();
 if(['continuous-teaching-20261031','continuous-teaching-20261101'].includes(process.env.NW_CONTINUOUS_TEACHERS_REQUEST??''))teacherSchool.enableContinuousRequest(process.env.NW_CONTINUOUS_TEACHERS_REQUEST);
 teacherSchool.start();
}
if(teacherLab)app.use('/api/brain/teachers',teacherLabRouter(teacherLab,teacherSchool??undefined));
app.use('/api/brain',(req,res,next)=>{
 if(teacherSchool&&req.method==='POST'&&!req.path.startsWith('/teachers')&&currentAccount(req)){
  try{const release=teacherSchool.beginInteraction();res.once('finish',release);res.once('close',release);}catch{console.error('[TEACHER_SCHOOL_INTERACTION_NOT_CONFIRMED]');}
  teacherAssessment?.interrupt();
 }
 next();
});
if(teacherLab&&(process.env.NW_INTEGRATION_LOOPBACK_ONLY!=='1'||process.env.NW_LOCAL_CONTROLLER==='1')&&
 fs.existsSync(path.resolve(__dirname,'../../../.local-runtime/teachers/ollama-v0.40.11/ollama.exe'))){
 const localTeacherRuntime=spawn(process.execPath,[path.join(__dirname,'scripts/start-local-teachers.mjs')],{windowsHide:true,stdio:'ignore'});
 localTeacherRuntime.on('error',()=>console.error('[LOCAL_TEACHER_STARTUP_NOT_CONFIRMED]'));localTeacherRuntime.unref();
}
let sharedIdleBusy=false;
const sharedIdleTimer=sharedPreview?setInterval(()=>{
  if(sharedIdleBusy)return;sharedIdleBusy=true;
  void sharedPreview!.advanceInquiry().catch(()=>console.error('[SHARED_IDLE_OPERATION_NOT_CONFIRMED]')).finally(()=>{sharedIdleBusy=false;});
},1000):undefined;

if (cellularRecovery.rebuilt) {
  if (!personSessions.savePerson(founderId)) {
    throw new Error('Cellular trace migration was not persisted.');
  }
  console.log(
    '[CELLULAR_TRACE_MIGRATION_VERIFICATION] rebuilt=' +
    cellularRecovery.concepts + ' persisted=true'
  );
}

// ব্যাকএন্ডে ২৪/৭ অবিরাম স্বয়ংক্রিয় জৈব জীবনচক্র লুপ (Autonomous Biological Heartbeat)
// কোনো ব্রাউজার কানেক্টেড না থাকলেও সার্ভারে মস্তিষ্ক নিজে থেকেই জীবন্ত থাকে!
const heartbeatStartedAt = Date.now();
let heartbeatConsecutiveFailures = 0;
let heartbeatSuccessfulSteps = 0;
let heartbeatTotalFailures = 0;
let heartbeatLastSuccessAt: string | null = null;
let heartbeatLastFailureAt: string | null = null;
let heartbeatLastDurationMs: number | null = null;
let heartbeatMaxDurationMs = 0;
let lastLocalBrainSnapshotAt = 0;

const heartbeatTimer = setInterval(() => {
  if(sharedPreviewRequested)return;
  void brainMutationScheduler.run('heartbeat', () => {
    const stepStartedAt = performance.now();
    try {
      backendBrain.step(0.1);
      const now = Date.now();
      if (now - lastLocalBrainSnapshotAt >= 5000) {
        try {
          localPersistence.saveSnapshot('organic-brain', backendBrain.exportState());
          lastLocalBrainSnapshotAt = now;
        } catch (error) {
          console.warn('[LOCAL_PERSISTENCE_SNAPSHOT_FAILED]', error);
        }
      }
      cognitivePipeline.runHeartbeat();
      heartbeatSuccessfulSteps += 1;
      heartbeatLastSuccessAt = new Date().toISOString();
      brainSupervisor.recordHeartbeatSuccess();

      if (heartbeatConsecutiveFailures > 0) {
        console.info(
          `[ORGANIC_BRAIN_HEARTBEAT_RECOVERED] consecutiveFailures=${heartbeatConsecutiveFailures}`,
        );
        heartbeatConsecutiveFailures = 0;
      }
    } catch (err) {
      heartbeatTotalFailures += 1;
      heartbeatConsecutiveFailures += 1;
      heartbeatLastFailureAt = new Date().toISOString();

      // Log the first failure only; avoid flooding logs every 50 ms.
      if (heartbeatConsecutiveFailures === 1) {
        console.error(
          '[ORGANIC_BRAIN_HEARTBEAT_FAILED] Brain lifecycle step failed.',
          err,
        );
      }
      if (brainSupervisor.recordHeartbeatFailure(err)) {
        const recovery = brainSupervisor.recover('automatic-heartbeat-failure');
        if (recovery.recovered) {
          heartbeatConsecutiveFailures = 0;
          console.info('[ORGANIC_BRAIN_SUPERVISOR_RECOVERED]', recovery.message);
        }
      }
    } finally {
      heartbeatLastDurationMs = performance.now() - stepStartedAt;
      heartbeatMaxDurationMs = Math.max(
        heartbeatMaxDurationMs,
        heartbeatLastDurationMs,
      );
    }
  }, 'heartbeat');
}, 50);

app.get('/api/brain/recovery-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    success: true,
    recovery: localPersistence.getRecoveryStatus(),
    brainSnapshotRestored: localBrainRecoveryRestored,
    execution: actionExecutor.getState(),
  });
});
app.get('/api/brain/supervisor-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    success: true,
    supervisor: brainSupervisor.getStatus(),
    heartbeat: {
      successfulSteps: heartbeatSuccessfulSteps,
      totalFailures: heartbeatTotalFailures,
      consecutiveFailures: heartbeatConsecutiveFailures,
      lastSuccessAt: heartbeatLastSuccessAt,
      lastFailureAt: heartbeatLastFailureAt,
    },
    recovery: localPersistence.getRecoveryStatus(),
    execution: actionExecutor.getState(),
  });
});

app.post('/api/brain/supervisor/recover', requireFounder, async (_req, res) => {
  const result = await brainMutationScheduler.run(
    'supervisor-manual-recovery',
    () => brainSupervisor.recover('manual'),
    'supervisor-recovery',
  );
  if (!result) {
    return res.status(503).json({
      success: false,
      error: 'Supervisor recovery could not be scheduled.',
    });
  }
  res.status(result.recovered ? 200 : 409).json({
    success: result.recovered,
    result,
    supervisor: brainSupervisor.getStatus(),
  });
});

// Read-only operational metrics: this route must never advance Brain state.
app.get('/api/brain/heartbeat-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    status: 'observed',
    heartbeatStartedAt: new Date(heartbeatStartedAt).toISOString(),
    uptimeMs: Date.now() - heartbeatStartedAt,
    successfulSteps: heartbeatSuccessfulSteps,
    totalFailures: heartbeatTotalFailures,
    consecutiveFailures: heartbeatConsecutiveFailures,
    lastSuccessAt: heartbeatLastSuccessAt,
    lastFailureAt: heartbeatLastFailureAt,
    lastDurationMs: heartbeatLastDurationMs,
    maxDurationMs: heartbeatMaxDurationMs,
  });
});

// Person-scoped engram persistence এখন PersonBrainSessionEngine-এর মাধ্যমে হয়.
// Shared global linguisticCortex/documentLearningEngine-এ আর periodic memory write করা হয় না.

// ==========================================
// ১. ব্যাকএন্ড ব্রেন লাইভ স্টেট এপিআই
// ==========================================
app.get('/api/brain/memory-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, memory: episodicMemory.getState() });
});

app.get('/api/brain/memory-recall', requireFounder, (req, res) => {
  const cue = typeof req.query.cue === 'string' ? req.query.cue : '';
  res.json({ success: true, cue, memories: episodicMemory.recall(cue) });
});

// Account identity comes only from authentication, never from a supplied owner field.
app.get('/api/brain/knowledge/status', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, ...archiveKnowledge.status((req as any).account.id) });
});
app.post('/api/brain/knowledge/replay', requireAuth, async (req, res) => {
  try {
    await brainMutationScheduler.run('knowledge-replay', () => archiveKnowledge.replay());
    res.json({ success: true, ...archiveKnowledge.status((req as any).account.id) });
  } catch { res.status(500).json({ error: 'Replay checkpoint could not be persisted; retry is safe.' }); }
});
app.get('/api/brain/knowledge/recall', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (typeof req.query.key !== 'string' || !req.query.key.trim() || req.query.key.length > 160) {
    return res.status(400).json({ error: 'A key of 1–160 characters is required.' });
  }
  res.json({ success: true, ...archiveKnowledge.recall((req as any).account.id, req.query.key) });
});
app.post('/api/brain/knowledge/correct', requireAuth, async (req, res) => {
  const owner = (req as any).account.id;
  const command = typeof req.body?.message === 'string' ? parseMemoryCommand(req.body.message) : null;
  if (typeof req.body?.episodeId !== 'string' || req.body.episodeId.length > 240 || command?.kind !== 'learn') {
    return res.status(400).json({ error: 'episodeId and remember: key = value are required.' });
  }
  try {
    const result = await brainMutationScheduler.run('knowledge-correction', () => {
      const latest = episodicMemory.history(req.body.episodeId, 1)[0];
      let originalOwner: unknown;
      try { originalOwner = JSON.parse(latest?.content ?? '{}').accountId; } catch { /* fail closed */ }
      if (originalOwner !== owner) return null;
      const episode = episodicMemory.correctEpisode(latest.id, {
        signalType: 'knowledge-correction', sourceType: 'authenticated-correction',
        payload: { accountId: owner, message: req.body.message }, goal: 'correct-knowledge',
        lesson: 'User-supplied assertion; not independently verified', outcome: 'recorded',
      });
      return { episodeId: episode.id, archiveCommitted: true };
    });
    if (!result) return res.status(404).json({ error: 'Owned memory not found.' });
    // A replay failure must not misreport an already committed correction as a failed write.
    let replayPending = false;
    try { archiveKnowledge.replay(); } catch { replayPending = true; }
    res.json({ success: true, ...result, replayPending });
  } catch { res.status(500).json({ error: 'Correction could not be committed.' }); }
});

app.get('/api/brain/self-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, self: selfModel.getState() });
});

app.get('/api/brain/learning-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, learning: adaptiveLearning.getState() });
});

app.get('/api/brain/action-execution-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, execution: actionExecutor.getState() });
});

app.get('/api/brain/action-plan-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, planner: actionPlanner.getState() });
});

app.get('/api/brain/motivation-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, motivation: motivation.getState() });
});

app.get('/api/brain/perception-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, perception: perception.getState() });
});

app.get('/api/brain/cognition-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, cognition: cognitiveCycle.getState() });
});

app.get('/api/brain/life-status', requireFounder, (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, life: autonomousLifeLoop.getState() });
});

app.post('/api/brain/life-event', requireAuth, async (req, res) => {
  const type = typeof req.body?.type === 'string' ? req.body.type : '';
  if (!type.trim()) {
    return res.status(400).json({ success: false, error: 'Event type is required.' });
  }
  const account = (req as any).account as { id: string };
  const payload = req.body?.payload;
  const correlationId = req.header('x-correlation-id') || undefined;
  const idempotencyKey = req.header('x-idempotency-key') || undefined;
  try {
    const result = await brainMutationScheduler.run('life-event', () => cognitivePipeline.run({
      kind: 'life_event',
      eventType: type,
      payload,
      accountId: account.id,
      correlationId,
      idempotencyKey,
      source: 'api.life-event',
    }));
    if (!result) return res.status(503).json({ success: false, error: 'Cognitive cycle could not be scheduled.' });
    return res.status(202).json({ success: true, ...result });
  } catch (error) {
    console.error('[COGNITIVE_LIFE_EVENT_FAILED]', error);
    return res.status(500).json({ success: false, error: 'Cognitive cycle failed.' });
  }
});

app.get('/api/brain/state', requireFounder, (_req, res) => {
  let state;
  try {
    state = backendBrain.exportState().state;
  } catch (error) {
    return res.status(503).json({
      status: 'warming-up',
      error: error instanceof Error ? error.message : 'Brain state is not ready.',
    });
  }
  res.json({
    status: 'online',
    isSleeping: state.isSleeping,
    timeMs: state.timeMs,
    wholeBrainAtpPercentage: state.wholeBrainAtpPercentage,
    thalamocorticalGating: state.thalamocorticalGating,
    cortexVoltages: state.cortexState.neuronVoltages,
    hippocampusRecall: state.hippocampusState.lastRecallAccuracy,
    amygdala: state.amygdalaState,
    basalGanglia: state.basalGangliaState,
    cerebellum: state.cerebellumState,
    hypothalamus: state.hypothalamusState,
    neurovascular: state.neurovascularState,
    gapJunction: state.gapJunctionState,
    neuromodulators: state.neuromodulators,
    glymphaticWaste: state.glymphatic.wasteLevelUnits,
  });
});

// ==========================================
// ২. ব্যাকএন্ড সেন্সরি উদ্দীপনা
// ==========================================
app.post('/api/brain/stimulate', requireFounder, async (req, res) => {
  const { neuronId = 'Sensory_A1', currentNa = 15.0 } = req.body;
  const scheduled = await brainMutationScheduler.run('stimulate', () => backendBrain.stimulateSensoryNeuron(neuronId, Number(currentNa)));
  res.json({
    success: true,
    message: `Backend brain: Stimulated ${neuronId} with ${currentNa} nA current.`,
  });
});

// ==========================================
// ৩. ব্যাকএন্ড হুমকি ও অ্যামিগডালা ফিয়ার ট্রিগার
// ==========================================
app.post('/api/brain/threat', requireFounder, async (req, res) => {
  const { intensity = 1.0 } = req.body;
  const state = await brainMutationScheduler.run('threat', () => backendBrain.step(0.1, new Map([['Sensory_A1', 18.0]]), -Number(intensity)));
  if (!state) return res.status(503).json({ success: false, error: 'Brain mutation could not be scheduled.' });
  res.json({
    success: true,
    amygdala: state.amygdalaState,
  });
});

// ==========================================
// ৪. ব্যাকএন্ড ঘুম ও জাগরণ সাইকেল
// ==========================================
app.post('/api/brain/sleep', requireFounder, async (req, res) => {
  const { isSleeping } = req.body;
  const scheduled = await brainMutationScheduler.run('sleep', () => backendBrain.setSleepState(Boolean(isSleeping)));
  res.json({
    success: true,
    isSleeping: Boolean(isSleeping),
  });
});

app.post('/api/brain/memory/consolidate', requireAuth, (req, res) => {
  try {
    const account = (req as any).account as {id:string};
    const person = personSessions.get(account.id);
    const dtMs = Number(req.body?.dtMs ?? 1000);
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      return res.status(400).json({
        success: false,
        error: 'dtMs must be finite and non-negative',
      });
    }
    const sleeping = Boolean(req.body?.sleeping);
    const state = person.docs.advanceSystemsConsolidationRuntime(dtMs, sleeping);
    const archiveReplay = archiveKnowledge.replay();
    if (!personSessions.savePerson(account.id)) {
      console.error('Memory consolidation persistence failed: person session was not saved.');
      return res.status(500).json({
        success: false,
        error: 'Memory consolidation could not be persisted.',
      });
    }
    res.json({
      success: true,
      memoryOwner: account.id,
      mode: sleeping ? 'sleep-replay' : 'wake-maintenance',
      consolidation: state,
      archiveReplay: { caughtUp: archiveReplay.caughtUp, ...archiveKnowledge.status(account.id) },
    });
  } catch (err:any) {
    console.error('Memory consolidation failed:', err);
    res.status(500).json({
      success: false,
      error: 'Memory consolidation or persistence failed.',
    });
  }
});

// ==========================================
// ৫. ব্যাকএন্ড ডোপামিন / অ্যাসিটাইলকোলিন ট্রিগার
// ==========================================
app.post('/api/brain/neuromodulator', requireFounder, async (req, res) => {
  const { type = 'dopamine', amount = 1.0 } = req.body;
  const scheduled = await brainMutationScheduler.run('neuromodulator', () => {
    if (type === 'dopamine') {
      backendBrain.triggerDopamineReward(Number(amount));
    } else if (type === 'acetylcholine') {
      backendBrain.triggerAcetylcholineAttention(Number(amount));
    }
  });
  res.json({ success: true, type, amount });
});

// ==========================================
// ৬. ব্যাকএন্ড স্মৃতি এনকোডিং ও রিকল টেস্ট
// ==========================================
app.post('/api/brain/memory/recall', requireFounder, (req, res) => {
  const { partialCue = [1, 0, 0, 0, 1, 0, 0, 0] } = req.body;
  const recallResult = backendBrain.getHippocampus().recallMemory(partialCue);
  res.json({
    success: true,
    recallResult,
  });
});

// ==========================================
// ৭. ব্যাকএন্ড ব্রেন রিসেট
// ==========================================
app.post('/api/brain/reset', requireFounder, async (_req, res) => {
  const scheduled = await brainMutationScheduler.run('reset', () => backendBrain.reset());
  res.json({
    success: true,
    message: 'Backend Organic Brain reset to physiological baseline.',
  });
});

// ==========================================
// ৮. ব্যাকএন্ড টেক্সট মেসেজ ও অর্গানিক ব্রেন ল্যাঙ্গুয়েজ চ্যাট
// ==========================================
function processCognitiveInput(
  type: string,
  payload: unknown,
  accountId?: string,
  correlationId?: string,
  idempotencyKey?: string,
) {
  return cognitivePipeline.run({
    kind: 'conversation_input',
    eventType: type,
    payload,
    accountId,
    correlationId,
    idempotencyKey,
    source: 'api.chat',
  });
}
app.post('/api/brain/chat', async (req, res) => {
  const diagnosticStartedAt = performance.now();
  const { message = '' } = req.body;
  const account=(req as any).account as {id:string;role:SecurityRole;displayName:string};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message text is required.' });
  }
  const inquiryId=req.body.inquiryId;
  if(inquiryId!==undefined&&(typeof inquiryId!=='string'||!/^inquiry-[1-9]\d{0,14}$/u.test(inquiryId)))return res.status(400).json({error:'Invalid inquiry reply target.'});
  const relationship = relationships.observe(account.id,message,account.role);
  if (account.role!=='founder' && relationship.disclosure<0.12 && relationship.threat>0.55) {
    const safetyReply = 'আমি এই মুহূর্তে আপনার সঙ্গে সীমিতভাবে কথা বলছি। সংবেদনশীল বা ব্যক্তিগত তথ্য আমি শেয়ার করব না।';
    const mechanismEvidence=finalAnswerMechanism(undefined,'relationship-safety');
    return res.json({success:true,response:{userInput:message,brainReply:safetyReply,mechanismEvidence,emotionalTone:'সতর্ক/ভীত (Amygdala Alert)',activatedBrainState:{...personSessions.getBrain(account.id).getCurrentDialogueState(),recalledConcept:'relationship-safety'},testDiagnostics:chatTestTrace({requestId:res.locals.testRequestId,durationMs:performance.now()-diagnosticStartedAt,inputCharacters:message.length,replyCharacters:safetyReply.length,responsePath:'relationship-safety',mechanism:mechanismEvidence,personMemorySaved:false})}});
  }
  const person = personSessions.get(account.id);
  // The authenticated account, not a client-supplied brainId/speakerId/source,
  // determines provenance. The runtime remains the existing compatibility owner.
  const learningSource=personSessions.learningSource(account.id,crypto.randomUUID(),'chat-text');
  const languageAssistEnabled=process.env.NW_INTEGRATION_LOOPBACK_ONLY!=='1'||process.env.NW_TEST_LOCAL_LANGUAGE_ASSIST==='1';
  const languageAnalysis=languageAssistEnabled&&!parseMemoryCommand(message)&&person.cognitive.needsLanguageAnalysis(message,inquiryId,learningSource)?await utteranceTeacher.analyse(message,person.cognitive.languageContext()):undefined;
  const dialogResponse = person.cognitive.processIncomingMessage(message,inquiryId,learningSource,languageAnalysis);
  const conversationPath = dialogResponse.activatedBrainState.recalledConcept.startsWith('conversation:')
    ? dialogResponse.activatedBrainState.recalledConcept.slice('conversation:'.length) : null;
  const rawRecall = conversationPath ? null : person.docs.reconstructKnowledge(message, 4);
  const biologicalRecall = rawRecall && documentEvidenceScore(message, rawRecall.reconstructedText) > 0 ? rawRecall : null;
  let articulatedResponse = biologicalRecall
    ? {
        ...dialogResponse,
        brainReply: biologicalRecall.reconstructedText,
        activatedBrainState: {
          ...dialogResponse.activatedBrainState,
          recalledConcept: 'B3 distributed engram reconstruction: ' + biologicalRecall.conceptIds.join(', '),
        },
      }
    : dialogResponse;
  const cognition = await brainMutationScheduler.run('chat', () => processCognitiveInput(
    'conversation_input',
    {
      accountId: account.id,
      message,
      relationship: {
        familiarity: relationship.familiarity,
        trust: relationship.trust,
        threat: relationship.threat,
        disclosure: relationship.disclosure,
      },
    },
    account.id,
    req.header('x-correlation-id') || undefined,
    req.header('x-idempotency-key') || undefined,
  ));
  if (!cognition) return res.status(503).json({ success: false, error: 'Cognitive cycle could not be scheduled.' });
  const memoryCommand = parseMemoryCommand(message);
  let knowledgeRecall: ReturnType<ArchiveKnowledgeReplayEngine['recall']> | null = null;
  let knowledgeReplayError = false;
  let teacherMemorySearch:Awaited<ReturnType<LocalTeacherRecall['search']>>['summary']|null=null;
  try { await brainMutationScheduler.run('chat-replay', () => archiveKnowledge.replay()); }
  catch { knowledgeReplayError = true; }
  if (memoryCommand?.kind === 'recall') {
    knowledgeRecall = archiveKnowledge.recall(account.id, memoryCommand.key);
    const reply = knowledgeReplayError ? 'স্মৃতি replay সংরক্ষণ হয়নি; আবার চেষ্টা করুন।'
      : knowledgeRecall.status === 'known' ? knowledgeRecall.value!+(knowledgeRecall.evidence.some(e=>['ai-teacher-reviewed','ai-teacher-model-reviewed','ai-teacher-source-backed'].includes(e.sourceType))?'\n\nউৎস: local AI teacher-এর প্রস্তাব ও review থেকে রাখা স্মৃতি; মানুষ প্রতিটি পাঠ review করেছেন বা তথ্য স্বাধীনভাবে যাচাইকৃত—এমন ধরে নেবেন না।':'')+(knowledgeRecall.evidence.find(e=>e.sourceUrl)?.sourceUrl?'\nস্থানীয় রেফারেন্সের উৎস: '+knowledgeRecall.evidence.find(e=>e.sourceUrl)!.sourceUrl:'')
      : knowledgeRecall.status === 'conflict' ? 'এই বিষয়ে পরস্পরবিরোধী স্মৃতি আছে। উৎস দেখে সংশোধন প্রয়োজন।'
      : knowledgeRecall.status === 'pending' ? 'স্মৃতির replay এখনো বাকি আছে; আবার চেষ্টা করুন।'
      : 'এই নামে সংরক্ষিত তথ্য পাইনি।';
    articulatedResponse = { ...articulatedResponse, brainReply: reply };
  } else if (memoryCommand?.kind === 'learn') {
    articulatedResponse = { ...articulatedResponse, brainReply: cognition.failures.some(f => f.stage === 'memory')
      ? 'তথ্যটি আর্কাইভে সংরক্ষণ হয়নি। আবার চেষ্টা করুন।'
      : `তথ্যটি উৎসসহ সংরক্ষিত হয়েছে: ${memoryCommand.key}। এটি আপনার দেওয়া তথ্য, স্বাধীনভাবে যাচাইকৃত সত্য নয়।` };
  } else if(!knowledgeReplayError&&!biologicalRecall&&maySearchTeacherMemory(dialogResponse.activatedBrainState.recalledConcept)){
    const retrieved=await teacherRecall.search(archiveKnowledge,account.id,message,()=>person.cognitive.learnedMemoryCues(message));
    teacherMemorySearch=retrieved.summary;
    if(retrieved.recall){
      knowledgeRecall=retrieved.recall;
      const sourceUrl=retrieved.recall.evidence.find(e=>e.sourceUrl)?.sourceUrl;
      articulatedResponse={...articulatedResponse,brainReply:retrieved.recall.value+'\n\nউৎস: local AI teacher-এর পাঠের স্মৃতি। প্রতিটি পাঠ মানুষ review করেছেন বা স্বাধীনভাবে যাচাইকৃত—এমন ধরে নেবেন না।'+(sourceUrl?'\nস্থানীয় রেফারেন্সের উৎস: '+sourceUrl:'')};
    } else {
      const pending=['busy','pending','unavailable','changed'].includes(retrieved.summary.status);
      const brainReply=pending
        ? 'স্মৃতি খোঁজা এইবার শেষ করতে পারিনি। একটু পরে আবার চেষ্টা করুন।'
        : 'এই প্রশ্নের সঙ্গে নির্ভরযোগ্যভাবে মেলে এমন কোনো সংরক্ষিত স্মৃতি পাইনি। প্রশ্নটি আরেকভাবে বলবেন?';
      articulatedResponse={...articulatedResponse,brainReply};
    }
  }
  const finalResponsePath=memoryCommand?'archive-memory-command':teacherMemorySearch?.status==='matched'?'teacher-semantic-recall':conversationPath??(biologicalRecall?'document-reconstruction':'dialogue-rule-or-template');
  articulatedResponse={...articulatedResponse,mechanismEvidence:finalAnswerMechanism(dialogResponse.mechanismEvidence,finalResponsePath)};
  // Chat is successful only after its person-scoped state is persisted.
  try {
    if (!personSessions.savePerson(account.id)) {
      console.error('Failed to auto-save person engram after chat: person session was not saved.');
      return res.status(500).json({
        success: false,
        error: 'Chat memory could not be persisted.',
      });
    }
  } catch (err) {
    console.error('Failed to auto-save person engram after chat:', err);
    return res.status(500).json({
      success: false,
      error: 'Chat memory could not be persisted.',
    });
  }

  res.json({
    success: true,
    response: {
      ...articulatedResponse,
      testDiagnostics: chatTestTrace({ brain: person.brain, requestId: res.locals.testRequestId,
        durationMs: performance.now() - diagnosticStartedAt, inputCharacters: message.length,
        replyCharacters: articulatedResponse.brainReply.length, personMemorySaved: true, cognition,reasoning:articulatedResponse.reasoning,
        retrieval:teacherMemorySearch,
        mechanism:articulatedResponse.mechanismEvidence,responsePath:finalResponsePath }),
      knowledgeRecall,
      teacherMemorySearch,
      knowledgeReplayError,
      relationship: {familiarity:relationship.familiarity,trust:relationship.trust,threat:relationship.threat,disclosure:relationship.disclosure},
      biologicalRecall: biologicalRecall
        ? {
            conceptIds: biologicalRecall.conceptIds,
            activations: biologicalRecall.activations,
            pathway: biologicalRecall.pathway,
            sourceEvidence: person.docs.getSourceEvidence(biologicalRecall.conceptIds),
          }
        : null,
      cognition,
    },
  });
});

// ==========================================
// ৮.১. অর্গানিক ব্রেন ডকুমেন্ট ও পিডিএফ লার্নিং এপিআই (Document & PDF Learning API)
// ==========================================
app.get('/api/brain/document-jobs', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, jobs: documentJobs.list((req as any).account.id) });
});
app.post('/api/brain/document-uploads', requireFounder, (req, res) => {
  try { res.status(201).json({ upload: documentUploads.create((req as any).account.id, req.body?.name, req.body?.size), limits: UPLOAD_LIMITS }); }
  catch (error: any) { res.status(400).json({ error: error.code ? 'Upload storage unavailable; check disk and retry.' : error.message }); }
});
app.get('/api/brain/document-uploads/:id', requireFounder, (req, res) => {
  try { res.set('Cache-Control', 'no-store'); res.json({ upload: documentUploads.get((req as any).account.id, String(req.params.id)) }); }
  catch { res.status(404).json({ error: 'Owned upload not found.' }); }
});
app.put('/api/brain/document-uploads/:id', requireFounder, express.raw({ type: 'application/octet-stream', limit: '1mb' }), (req, res) => {
  try { res.json({ upload: documentUploads.append((req as any).account.id, String(req.params.id), Number(req.headers['x-upload-offset']), req.body, String(req.headers['x-chunk-sha256'])) }); }
  catch { res.status(409).json({ error: 'Chunk offset, checksum or disk write failed. Query upload status before retrying.' }); }
});
const finalizingUploads = new Set<string>();
app.post('/api/brain/document-uploads/:id/finish', requireFounder, async (req, res) => {
  const owner = (req as any).account.id, id = String(req.params.id);
  if (finalizingUploads.has(id)) return res.status(409).json({ error: 'This upload is being finalized; retry shortly.' });
  finalizingUploads.add(id);
  try {
    const { row, sourcePath } = await documentUploads.finalize(owner, id);
    if (row.jobId) {
      const existing = documentJobs.get(owner, row.jobId);
      if (existing) return res.status(202).json({ job: existing });
      throw new Error('Previous job metadata unavailable; check saved documents before retrying.');
    }
    if (documentJobs.busy()) return res.status(409).json({ error: 'Document processor busy. Upload retained; retry finish later.' });
    const codes = req.body?.ocrLanguageCodes;
    if (codes !== undefined && (!Array.isArray(codes) || codes.length < 1 || codes.length > 8 || new Set(codes).size !== codes.length || codes.some(c => typeof c !== 'string' || !/^[a-z][a-z0-9_]{1,20}$/.test(c)))) throw new Error('Invalid OCR language codes');
    const ext = row.name.split('.').pop()!.toLowerCase();
    const fileType = ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : /^(jpg|jpeg)$/.test(ext) ? 'image/jpeg' : 'text/plain';
    const job = documentJobs.start(owner, { title: row.name.replace(/\.[^.]+$/, '').slice(0, 180), text: '', pdfBase64: '', sourcePath, sourceSha256: row.sha256, fileType, ocrLanguageCodes: codes },
      personSessions.get(owner).docs.exportCellularLearningState(), async result => {
        await brainMutationScheduler.run('commit-document', () => personSessions.commitDocuments(owner, result.documents ?? [result.document], result.cellular));
      });
    documentUploads.linkJob(owner, id, job.id); res.status(202).json({ job });
  } catch (error: any) { res.status(400).json({ error: error.code ? 'Upload could not be finalized; source retained.' : error.message }); }
  finally { finalizingUploads.delete(id); }
});
app.post('/api/brain/document-jobs/:id/resume', requireFounder, (req, res) => {
  const owner = (req as any).account.id;
  try {
    const job = documentJobs.resume(owner, String(req.params.id), personSessions.get(owner).docs.exportCellularLearningState(), async result => {
      await brainMutationScheduler.run('commit-document', () => personSessions.commitDocuments(owner, result.documents ?? [result.document], result.cellular));
    });
    res.status(202).json({ job });
  } catch (error: any) { res.status(409).json({ error: error.code ? 'Legacy or unavailable source; upload again.' : error.message }); }
});
app.get('/api/brain/visual-capabilities', requireAuth, (_req, res) => {
  res.set('Cache-Control', 'no-store'); res.json({ success: true, ...visualCapabilities(), uploadLimits: UPLOAD_LIMITS,
    pdfBatchPages: 8, diskUploadResume: true, formats: ['pdf', 'png', 'jpg', 'jpeg', 'txt', 'md', 'json', 'csv', 'tsv', 'log'] });
});
app.get('/api/brain/document-jobs/:id/pages/:page/image', requireAuth, (req, res) => {
  const owner = (req as any).account.id;
  const owned = personSessions.get(owner).docs.getDetailedDocuments().some(doc => doc.visualInput?.artifactId === req.params.id);
  const target = documentJobs.artifact(owner, String(req.params.id), Number(req.params.page), 'png', owned);
  if (!target) return res.status(404).json({ error: 'Owned source page not found.' });
  res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(target, error => { if (error && !res.headersSent) res.status(404).json({ error: 'Source image not available.' }); });
});
app.get('/api/brain/document-jobs/:id/pages/:page', requireAuth, (req, res) => {
  const owner = (req as any).account.id;
  const owned = personSessions.get(owner).docs.getDetailedDocuments().some(doc => doc.visualInput?.artifactId === req.params.id);
  const target = documentJobs.artifact(owner, String(req.params.id), Number(req.params.page), 'json', owned);
  if (!target) return res.status(404).json({ error: 'Owned source page not found.' });
  res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff');
  res.sendFile(target, error => { if (error && !res.headersSent) res.status(404).json({ error: 'Source recognition result not available.' }); });
});
app.get('/api/brain/document-jobs/:id', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  const job = documentJobs.get((req as any).account.id, String(req.params.id));
  if (!job) return res.status(404).json({ error: 'Job not found.' });
  res.json({ success: true, job });
});
app.post('/api/brain/learn-document', requireFounder, (req, res) => {
  if (documentJobs.busy()) return res.status(409).json({ error: 'A document job is already running. Wait rather than uploading again.' });
  const { title = 'ডকুমেন্ট', text = '', pdfBase64 = '', imageBase64 = '', fileType = 'text/plain', ocrLanguageCodes } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim() || title.length > 200 || typeof text !== 'string' ||
      text.length > 2_000_000 || typeof pdfBase64 !== 'string' || pdfBase64.length > 16 * 1024 * 1024 ||
      (pdfBase64 && (!/^[A-Za-z0-9+/]*={0,2}$/.test(pdfBase64) || pdfBase64.length % 4 !== 0)) ||
      typeof imageBase64 !== 'string' || imageBase64.length > 16 * 1024 * 1024 || (imageBase64 && pdfBase64) ||
      (imageBase64 && (!/^[A-Za-z0-9+/]*={0,2}$/.test(imageBase64) || imageBase64.length % 4 !== 0)) ||
      (!pdfBase64 && !imageBase64 && text.trim().length < 15) || typeof fileType !== 'string' || fileType.length > 100 ||
      (ocrLanguageCodes !== undefined && (!Array.isArray(ocrLanguageCodes) || !ocrLanguageCodes.length || ocrLanguageCodes.length > 8 ||
        new Set(ocrLanguageCodes).size !== ocrLanguageCodes.length || ocrLanguageCodes.some(code => typeof code !== 'string' || !/^[a-z][a-z0-9_]{1,20}$/.test(code))))) {
    return res.status(400).json({ error: 'Invalid document. Maximum PDF 12 MiB, text 2 million characters; minimum readable text 15 characters.' });
  }
  const owner = (req as any).account.id;
  try {
    const job = documentJobs.start(owner, { title: title.trim(), text, pdfBase64, imageBase64, fileType, ocrLanguageCodes },
      personSessions.get(owner).docs.exportCellularLearningState(), async result => {
        await brainMutationScheduler.run('commit-document', () => personSessions.commitDocument(owner, result.document, result.cellular));
      });
    res.status(202).json({ success: true, job });
  } catch { res.status(500).json({ error: 'Document job could not be started; original memory is unchanged.' }); }
});
// ৮.২. স্থায়ী এংগ্রাম স্ন্যাপশট স্ট্যাটাস ও নিয়ন্ত্রণ এপিআই (Engram Snapshot API)
// ==========================================
app.get('/api/brain/engram/status', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const person=personSessions.get(account.id);
  const documents=person.docs.getLearnedDocumentsList();
  res.json({
    success: true,
    status: {
      persistent: true,
      storage: 'PersonBrainSessionEngine',
      memoryOwner: account.id,
      documents: documents.length,
    },
  });
});

app.post('/api/brain/engram/save', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const success=personSessions.savePerson(account.id);
  res.json({
    success,
    status: {
      persistent: success,
      storage: 'PersonBrainSessionEngine',
      memoryOwner: account.id,
    },
  });
});

app.post('/api/brain/engram/load', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const person=personSessions.get(account.id);
  res.json({
    success: true,
    status: {
      persistent: true,
      storage: 'PersonBrainSessionEngine',
      memoryOwner: account.id,
      documents: person.docs.getLearnedDocumentsList().length,
      note: 'ব্যক্তিগত engram server startup-এ স্বয়ংক্রিয়ভাবে rehydrate হয়।',
    },
  });
});

// সংরক্ষিত ডকুমেন্টের তালিকা
app.get('/api/brain/learned-documents', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const person=personSessions.get(account.id);
  res.json({
    success: true,
    documents: person.docs.getLearnedDocumentsList(),
  });
});

// সংরক্ষিত ডকুমেন্টের বিস্তারিত তথ্য ও সিন্যাপ্টিক ফ্যাক্টস
app.get('/api/brain/learned-documents-detailed', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const person=personSessions.get(account.id);
  res.json({
    success: true,
    documents: person.docs.getDetailedDocuments(),
  });
});

// নির্দিষ্ট তথ্য বা প্রশ্নের জন্য এই user's hippocampal/document engram থেকে recall
app.post('/api/brain/query-knowledge', requireAuth, (req, res) => {
  const { query = '' } = req.body;
  const account=(req as any).account as {id:string};
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'Query string is required.' });
  }
  const person=personSessions.get(account.id);
  const biologicalRecall = person.docs.reconstructKnowledge(query, 6);
  const fact = biologicalRecall?.reconstructedText || person.docs.searchKnowledge(query);
  res.json({
    success: true,
    query,
    recalledSnippet: fact,
    biologicalRecall: biologicalRecall
      ? {
          conceptIds: biologicalRecall.conceptIds,
          activations: biologicalRecall.activations,
          pathway: biologicalRecall.pathway,
          authority: 'distributed-engram-reconstruction',
          sourceEvidence: person.docs.getSourceEvidence(biologicalRecall.conceptIds),
        }
      : null,
    recallAuthority: biologicalRecall ? 'biological' : 'lexical-fallback',
    memoryOwner: account.id,
  });
});

// ==========================================
// ৮.৩. Canonical OI4BD ↔ LS4BD runtime contract
// ==========================================
app.get('/api/brain/runtime-contract', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const person=personSessions.get(account.id);
  res.json({
    success: true,
    contractVersion: '1.0',
    biologicalAuthority: 'OI4BD',
    memoryOwner: account.id,
    memoryBoundary: 'PersonBrainSessionEngine',
    biologicalLearningPath: [
      'sensory/document perception',
      'ConceptNeuronAssembly',
      'HippocampalPlasticity',
      'synaptic plasticity',
      'distributed engram',
      'consolidation',
      'linguistic recall/reconstruction',
    ],
    liveTransportBoundary: 'LS4BD',
    localRuntimeCompatibility: true,
    personMemoryDocumentCount: person.docs.getLearnedDocumentsList().length,
  });
});

// Read-only, person-scoped and content-free: never advances the biological simulation.
app.get('/api/brain/inquiries', requireAuth, (req, res) => {
  res.setHeader('Cache-Control','no-store');
  const account=(req as any).account;
  const questions=personSessions.has(account.id)?personSessions.get(account.id).cognitive.getSemanticInquiries():[];
  res.json({success:true,scope:'bounded-local-knowledge-gaps-not-human-curiosity',questions:questions.map(q=>({id:q.id,question:q.question}))});
});

const activeAudioOwners=new Set<string>();
app.post('/api/brain/audio',requireAuth,express.raw({type:'application/octet-stream',limit:16000*20*4}),async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  const label=req.header('x-oi-audio-label');
  if(label!==undefined&&!['song','voice'].includes(label))return res.status(400).json({error:'Invalid explicit audio label.'});
  if(!Buffer.isBuffer(req.body)||req.body.length%4||req.body.length<16000*4||req.body.length>16000*20*4)return res.status(400).json({error:'Expected 1–20 seconds of normalized 16 kHz mono float32 little-endian PCM.'});
  const samples=new Float32Array(req.body.length/4);
  for(let i=0;i<samples.length;i++){const value=req.body.readFloatLE(i*4);if(!Number.isFinite(value)||Math.abs(value)>1.00001)return res.status(400).json({error:'Invalid PCM sample.'});samples[i]=value;}
  const account=(req as any).account as {id:string};
  if(activeAudioOwners.has(account.id))return res.status(409).json({error:'An audio operation is already pending for this account.'});
  activeAudioOwners.add(account.id);
  const audioAbort=new AbortController(),onAudioClose=()=>{if(!res.writableEnded)audioAbort.abort();};res.once('close',onAudioClose);
  const digest=crypto.createHash('sha256').update(req.body).digest('hex');
  try{
    const report=await brainMutationScheduler.run('audio-perception',async()=>{
      const person=personSessions.get(account.id),before=person.cognitive.exportState(),beforeMembranes=person.brain.getNeocortex().exportMembraneCheckpoint();
      try{
        const value=await person.cognitive.processAudioAligned(samples,digest,label as AudioLabel|undefined,input=>runAlignedEar(input,audioAbort.signal));
        if(audioAbort.signal.aborted)throw new Error('Audio client disconnected before commit');
        if(!personSessions.savePerson(account.id))throw new Error('Audio state could not be saved');
        return value;
      }catch(error){person.cognitive.importState(before);person.brain.getNeocortex().importMembraneCheckpoint(beforeMembranes);throw error;}
    });
    if(!report)return res.status(503).json({error:'Audio processing unavailable.'});
    return res.json({success:true,persisted:true,report});
  }catch{if(!res.destroyed)return res.status(422).json({error:'Audio/reference change was not committed. Check signal, label and reference capacity.'});}
  finally{activeAudioOwners.delete(account.id);res.off('close',onAudioClose);}
});

app.get('/api/brain/audio-language',requireAuth,(req,res)=>{
 res.setHeader('Cache-Control','no-store');const account=(req as any).account;
 res.json({success:true,review:personSessions.get(account.id).cognitive.getAudioLanguageReview()});
});
app.post('/api/brain/audio-language',requireAuth,async(req,res)=>{
 res.setHeader('Cache-Control','no-store');const account=(req as any).account;
 if(req.body?.confirmed!==true||typeof req.body?.observationId!=='string'||typeof req.body?.transcript!=='string'||Array.from(req.body.transcript).length>512)return res.status(400).json({error:'Explicit confirmed transcript required.'});
 try{
  const result=await brainMutationScheduler.run('audio-language-supervision',()=>{
   const person=personSessions.get(account.id),before=person.cognitive.exportState();
   try{const value=person.cognitive.confirmAudioTranscript(req.body,personSessions.learningSource(account.id,crypto.randomUUID(),'confirmed-audio-transcript'));if(!personSessions.savePerson(account.id))throw new Error('Audio-language save failed');return value;}
   catch(error){person.cognitive.importState(before);throw error;}
  });
  res.json({success:true,persisted:true,...result});
 }catch{res.status(422).json({error:'Audio transcript pairing was not committed; check current observation, alignment, conflicts and capacity.'});}
});

// Explicit supervised feedback only. Ordinary chat does not supply its own gold labels.
app.post('/api/brain/language-feedback', requireAuth, async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  const validateConfirmedRoleExample:(input:unknown)=>void=(await import('./src/biophysics/ExperienceRoleLearner')).validateConfirmedRoleExample;
  try {validateConfirmedRoleExample(req.body);} catch {return res.status(400).json({error:'Confirmed token-role labels are required.'});}
  const account=(req as any).account as {id:string};
  try {
    const result=await brainMutationScheduler.run('language-feedback',()=>{
      const person=personSessions.get(account.id),before=person.cognitive.exportState();
      try {
        const learning=person.cognitive.learnConfirmedLanguageRoles(req.body);
        if(learning.accepted&&!personSessions.savePerson(account.id))throw new Error('Language checkpoint save failed');
        return learning;
      }catch(error){person.cognitive.importState(before);throw error;}
    });
    if(!result)return res.status(503).json({error:'Learning could not be scheduled.'});
    return res.json({success:true,learning:result,humanEquivalenceValidated:false});
  } catch {return res.status(500).json({error:'Language feedback was not committed.'});}
});
app.get('/api/brain/language-learning',requireAuth,(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  const account=(req as any).account as {id:string};
  const summary=personSessions.has(account.id)?personSessions.get(account.id).cognitive.getLanguageLearningSummary():
    {updates:0,examples:0,capacity:32,scope:'human-confirmed-role-sgd-not-general-language-or-biological-learning'};
  const proposals=personSessions.has(account.id)?personSessions.get(account.id).cognitive.getLanguageRoleFeedbackProposals():[];
  res.json({success:true,learning:summary,proposals,humanEquivalenceValidated:false});
});

app.get('/api/brain/test-diagnostics', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  const account = (req as any).account as { id: string };
  res.json({ success: true, snapshot: personSessions.has(account.id)
    ? runtimeTestSnapshot(personSessions.get(account.id).brain) : { available: false } });
});

// ==========================================
// ৯. সম্পূর্ণ OI ব্রেন কনসোল লগ ও হেলথ ডায়াগনস্টিক স্ক্যান
// ==========================================
app.get('/api/brain/full-diagnostics', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const person=personSessions.get(account.id);
  const state = backendBrain.exportState().state;
  const anomalies: Array<{ module: string; severity: 'low' | 'medium' | 'high'; issue: string; resolution: string }> = [];

  // ১. এটিপি পর্যবেক্ষণ
  if (state.wholeBrainAtpPercentage < 80) {
    anomalies.push({
      module: 'Mitochondria & ATP',
      severity: state.wholeBrainAtpPercentage < 50 ? 'high' : 'medium',
      issue: `মাইটোকনড্রিয়াল এটিপি পুল কমে গেছে (${state.wholeBrainAtpPercentage.toFixed(1)}%)।`,
      resolution: 'নিউরনে গ্লুকোজ ও অক্সিজেন সরবরাহ বাড়াতে সেরিব্রাল রক্তপ্রবাহ সক্রিয় করা হয়েছে।',
    });
  }

  // ২. কর্টেক্স মেমব্রেন ভোল্টেজ ব্যালেন্স
  const voltages = Object.entries(state.cortexState.neuronVoltages);
  for (const [nId, v] of voltages) {
    if (v > -30) {
      anomalies.push({
        module: `Neocortex (${nId})`,
        severity: 'medium',
        issue: `নিউরনটি উচ্চ ডিপোলারাইজড অবস্থায় রয়েছে (${v.toFixed(1)} mV)। এক্সাইটোটক্সিসিটির ঝুঁকি।`,
        resolution: 'K⁺ লিক চ্যানেল এবং অ্যাস্ট্রোসাইট Kir4.1 বাফারিং সক্রিয় হচ্ছে।',
      });
    }
  }

  // ৩. অ্যামিগডালা ভীতি ও হাইপার-অ্যারাইজাল
  if (state.amygdalaState.fearLevel > 0.7) {
    anomalies.push({
      module: 'Amygdala (CeA/BLA)',
      severity: 'high',
      issue: `তীব্র ভয় ও স্ট্রেস শনাক্ত (${(state.amygdalaState.fearLevel * 100).toFixed(0)}%)।`,
      resolution: 'প্রিফ্রন্টাল কর্টেক্স দ্বারা অ্যামিগডালা ইনহিবিশন প্রয়োগ করা হচ্ছে।',
    });
  }

  // ৪. সেরিব্রাল রক্তপ্রবাহ (CBF)
  if (state.neurovascularState.cerebralBloodFlowMlPerMin < 45 || state.neurovascularState.cerebralBloodFlowMlPerMin > 75) {
    anomalies.push({
      module: 'Neurovascular Unit',
      severity: 'medium',
      issue: `রক্তপ্রবাহের অস্বাভাবিকতা: ${state.neurovascularState.cerebralBloodFlowMlPerMin.toFixed(1)} ml/100g/min`,
      resolution: 'অ্যাস্ট্রোসাইট এন্ডফিট ভাসোডাইলেশন নিয়ন্ত্রণ করছে।',
    });
  }

  // ৫. গ্লিম্ফ্যাটিক বর্জ্য
  if (state.glymphatic.wasteLevelUnits > 60) {
    anomalies.push({
      module: 'Glymphatics & Sleep',
      severity: 'medium',
      issue: `মেটাবলিক বর্জ্য জমে গেছে (${state.glymphatic.wasteLevelUnits.toFixed(0)} units)। মস্তিষ্ক ক্লান্ত।`,
      resolution: 'নিদ্রা মোডে প্রবেশ করলে CSF ফ্লাশ দিয়ে বর্জ্য নিষ্কাশন হবে।',
    });
  }

  const generatedLogs: Array<{ level: string; source: string; message: string; timestamp: string }> = [
    {
      level: 'bio-process',
      source: 'OrganicBrain',
      message: `[MasterClock] বায়োলজিক্যাল সময় t = ${state.timeMs.toFixed(1)} ms | সার্কেডিয়ান ফেজ: ${state.isSleeping ? 'নিদ্রা (Slow-wave)' : 'জাগ্রত (Active wakefulness)'}`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      level: anomalies.length > 0 ? 'warn' : 'success',
      source: 'HealthScanner',
      message: anomalies.length > 0
        ? `[ডায়াগনস্টিক সতর্কতা] ${anomalies.length}টি শারীরবৃত্তীয় বিচ্যুতি শনাক্ত হয়েছে!`
        : `[স্বাস্থ্য রিপোর্ট] অর্গানিক ব্রেন সম্পূর্ণ সুস্থ! ২২টি বায়ো-মডিউল ১০০% স্বাভাবিক কাজ করছে।`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      level: 'cellular',
      source: 'Neocortex',
      message: `[কর্টেক্স ভোল্টেজ] A1: ${state.cortexState.neuronVoltages['Sensory_A1']?.toFixed(1) || '-65'} mV | A2: ${state.cortexState.neuronVoltages['Sensory_A2']?.toFixed(1) || '-65'} mV | B1: ${state.cortexState.neuronVoltages['Associative_B1']?.toFixed(1) || '-65'} mV`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      level: 'cellular',
      source: 'Mitochondria',
      message: `[এটিপি মেটাবলিজম] সামগ্রিক শক্তি পুল: ${state.wholeBrainAtpPercentage.toFixed(1)}% | Na+/K+ ATPase পাম্পিং সক্রিয়`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      level: 'bio-process',
      source: 'Neuromodulators',
      message: `[মনস্তাত্ত্বিক স্তর] ডোপামিন: +${state.neuromodulators.dopamineUm.toFixed(2)} μM | সেরোটোনিন: ${state.neuromodulators.serotoninUm.toFixed(2)} μM | এসিটাইলকোলিন: ${state.neuromodulators.acetylcholineUm.toFixed(2)} μM | নর-এপিনেফ্রিন: ${state.neuromodulators.norepinephrineUm.toFixed(2)} μM`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      level: 'memory',
      source: 'HippocampusCA3',
      message: `[হিপোক্যাম্পাস] CA3 রিকারেন্ট মেমরি প্যাটার্ন: নির্ভুলতা=${state.hippocampusState.lastRecallAccuracy.toFixed(1)}% | ডেন্টেট গাইরাস স্পার্স সক্রিয়`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      level: 'circuit',
      source: 'NeurovascularUnit',
      message: `[সেরিব্রাল রক্তপ্রবাহ] CBF = ${state.neurovascularState.cerebralBloodFlowMlPerMin.toFixed(1)} ml/100g/min | রক্ত-মস্তিষ্ক প্রাচীর (BBB) টাইট জাংশন ক্লডিন-৫ অক্ষত`,
      timestamp: new Date().toLocaleTimeString(),
    },
    {
      level: 'bio-process',
      source: 'LinguisticCortex',
      message: `[ভাষা কেন্দ্র] নির্ধারিত মস্তিষ্কের নাম: "${person.cortex.getBrainName() || 'অনির্ধারিত'}" | শেখা ব্যবহারকারী: "${person.cortex.getLearnedUserIdentity() || 'অপরিচিত'}"`,
      timestamp: new Date().toLocaleTimeString(),
    },
  ];

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    brainState: state,
    brainName: person.cortex.getBrainName(),
    learnedUserIdentity: person.cortex.getLearnedUserIdentity(),
    anomalies,
    systemHealthy: anomalies.length === 0,
    generatedLogs,
  });
});

// ভিটের সাথে মাউন্ট (Dev mode vs Production mode)
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const listenHost =
    process.env.NW_INTEGRATION_LOOPBACK_ONLY === '1'
      ? '127.0.0.1'
      : '0.0.0.0';

  httpServer = app.listen(PORT, listenHost, () => {
    console.log(`Organic Brain Full-Stack Server running on http://${listenHost}:${PORT}`);
  });
}

let httpServer: ReturnType<typeof app.listen> | undefined;
let shuttingDown = false;
async function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  const progress=(stage:string)=>{console.info('[LOCAL_SHUTDOWN_STAGE]',stage);
    try{fs.writeFileSync(path.join(DATA_DIRECTORY,'shutdown-status.json'),JSON.stringify({pid:process.pid,stage,at:new Date().toISOString()}));}catch{console.error('[LOCAL_SHUTDOWN_PROGRESS_WRITE_FAILED]');}};
  progress('stopping-background');
  clearInterval(heartbeatTimer);
  if(sharedIdleTimer)clearInterval(sharedIdleTimer);
  autonomousLifeLoop.stop();
  try {
      progress('closing-teachers');
      teacherRecall.close();
      teacherAssessment?.close();
      utteranceTeacher.close();
      if(teacherSchool)await teacherSchool.close();
      if(teacherLab)await teacherLab.close();
    progress('closing-document-jobs');
    await documentJobs.close();
    progress('draining-http');
    if(httpServer)await drainHttpServer(httpServer);
    progress('checkpointing-brain');
    await brainMutationScheduler.run('shutdown', async () => {
      if(sharedPreview)await sharedPreview.close();
      else{localPersistence.saveSnapshot('organic-brain', backendBrain.exportState());personSessions.save();}
      localPersistence.close();
    });
    progress('completed');
    console.info('[LOCAL_SHUTDOWN_COMPLETE] State saved, database closed.');
  } catch (error) {
    progress('failed');
    console.error('[LOCAL_SHUTDOWN_FAILED]', error);
    exitCode = 1;
  }
  process.exit(exitCode);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
if (process.send) {
  process.on('message', message => {
    if (message === 'oi:shutdown') void shutdown();
  });
  process.on('disconnect', () => void shutdown());
}
startServer().catch(error => {
  console.error('[LOCAL_STARTUP_FAILED]', error);
  void shutdown(1);
});
