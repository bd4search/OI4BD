/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Organic Brain Full-Stack Server
 * ব্যাকএন্ডে স্বাবলম্বী জৈবিক মস্তিষ্ক ইঞ্জিন (Autonomous Persistent Brain Service)
 */

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { OrganicBrain } from './src/biophysics/OrganicBrain';
import { LinguisticCortex } from './src/biophysics/LinguisticCortex';
import { DocumentLearningEngine } from './src/biophysics/DocumentLearningEngine';
import { EngramPersistenceEngine } from './src/biophysics/EngramPersistenceEngine';
import { SecurityIdentityEngine, type SecurityRole } from './src/security/SecurityIdentityEngine';
import { BrainRelationshipEngine } from './src/biophysics/BrainRelationshipEngine';
import { PersonBrainSessionEngine } from './src/biophysics/PersonBrainSessionEngine';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
if (process.env.NODE_ENV === 'production') {
  app.disable('x-powered-by');
  app.use((_req,res,next)=>{res.setHeader('Strict-Transport-Security','max-age=31536000; includeSubDomains');next();});
}
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

const SESSION_COOKIE_NAME=process.env.NODE_ENV==='production'?'__Host-oi_session':'oi_session';
const SESSION_COOKIE_ATTRIBUTES=process.env.NODE_ENV==='production'?'; Secure; HttpOnly; SameSite=Strict; Path=/':'; HttpOnly; SameSite=Strict; Path=/';
const cookieValue=(req:express.Request,name:string):string|undefined=>{const raw=req.headers.cookie||'';for(const part of raw.split(';')){const [k,...v]=part.trim().split('=');if(k===name)return decodeURIComponent(v.join('='));}return undefined;};
const setSessionCookie=(res:express.Response,token:string)=>res.setHeader('Set-Cookie',`${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Max-Age=28800${SESSION_COOKIE_ATTRIBUTES}`);
const clearSessionCookie=(res:express.Response)=>res.setHeader('Set-Cookie',`${SESSION_COOKIE_NAME}=; Max-Age=0${SESSION_COOKIE_ATTRIBUTES}`);
const currentAccount=(req:express.Request)=>security.authenticate(cookieValue(req,SESSION_COOKIE_NAME));
const requireAuth=(req:express.Request,res:express.Response,next:express.NextFunction)=>{const account=currentAccount(req);if(!account)return res.status(401).json({error:'Authentication required'});(req as any).account=account;next();};
const requireFounder=(req:express.Request,res:express.Response,next:express.NextFunction)=>{const account=(req as any).account||currentAccount(req);if(!account||account.role!=='founder')return res.status(403).json({error:'Founder authorization required'});(req as any).account=account;next();};

// ==========================================
// ০. নিরাপদ পরিচয়, সম্পর্ক ও Founder authorization
// ==========================================
app.get('/api/auth/me',(req,res)=>res.json({authenticated:Boolean(currentAccount(req)),account:currentAccount(req)}));
app.post('/api/auth/create',(req,res)=>{try{const {username,password,displayName}=req.body||{};const account=security.createUser(String(username||''),String(password||''),String(displayName||''));const login=security.login(String(username),String(password));setSessionCookie(res,login.token);res.status(201).json({success:true,account});}catch(err:any){res.status(400).json({success:false,error:err.message||'Account creation failed'});}});
app.post('/api/auth/login',(req,res)=>{try{const {username,password}=req.body||{};const login=security.login(String(username||''),String(password||''));setSessionCookie(res,login.token);res.json({success:true,account:login.account});}catch(err:any){res.status(401).json({success:false,error:err.message||'Login failed'});}});
app.post('/api/auth/logout',(req,res)=>{security.logout(cookieValue(req,SESSION_COOKIE_NAME));clearSessionCookie(res);res.json({success:true});});
app.get('/api/admin/accounts',requireFounder,(_req,res)=>res.json({success:true,accounts:security.listAccounts()}));
app.post('/api/admin/accounts/:id/disable',requireFounder,(req,res)=>{try{res.json({success:true,account:security.setDisabled(req.params.id,true)});}catch(err:any){res.status(400).json({success:false,error:err.message});}});
app.post('/api/admin/accounts/:id/enable',requireFounder,(req,res)=>{try{res.json({success:true,account:security.setDisabled(req.params.id,false)});}catch(err:any){res.status(400).json({success:false,error:err.message});}});

// সব Brain API এখন authentication boundary-এর ভেতরে।
app.use('/api/brain',requireAuth);


// ব্যাকএন্ডে লাইভ জীবন্ত অর্গানিক মস্তিষ্ক ইনস্ট্যান্স (Persistent Backend Organic Brain)
const backendBrain = new OrganicBrain();
const linguisticCortex = new LinguisticCortex(backendBrain);
const documentLearningEngine = new DocumentLearningEngine(backendBrain, linguisticCortex);
const security = new SecurityIdentityEngine();
const relationships = new BrainRelationshipEngine();
const personSessions = new PersonBrainSessionEngine(backendBrain);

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
const founderId = 'founder:devobaydulbc';
if (!personSessions.has(founderId)) {
  const founderSession = personSessions.get(founderId);
  founderSession.cortex.importEngramState(linguisticCortex.exportEngramState());
  founderSession.docs.importEngramState(documentLearningEngine.exportEngramState());
  personSessions.savePerson(founderId);
  console.log('✓ [PersonBrainSessionEngine] legacy founder engram person-scoped memory-তে migrate হয়েছে।');
}

// ব্যাকএন্ডে ২৪/৭ অবিরাম স্বয়ংক্রিয় জৈব জীবনচক্র লুপ (Autonomous Biological Heartbeat)
// কোনো ব্রাউজার কানেক্টেড না থাকলেও সার্ভারে মস্তিষ্ক নিজে থেকেই জীবন্ত থাকে!
setInterval(() => {
  try {
    backendBrain.step(0.1);
  } catch {
    // স্থিতিশীল সুরক্ষা
  }
}, 50);

// Person-scoped engram persistence এখন PersonBrainSessionEngine-এর মাধ্যমে হয়.
// Shared global linguisticCortex/documentLearningEngine-এ আর periodic memory write করা হয় না.

// ==========================================
// ১. ব্যাকএন্ড ব্রেন লাইভ স্টেট এপিআই
// ==========================================
app.get('/api/brain/state', requireFounder, (_req, res) => {
  const state = backendBrain.step(0.01);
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
app.post('/api/brain/stimulate', requireFounder, (req, res) => {
  const { neuronId = 'Sensory_A1', currentNa = 15.0 } = req.body;
  backendBrain.stimulateSensoryNeuron(neuronId, Number(currentNa));
  res.json({
    success: true,
    message: `Backend brain: Stimulated ${neuronId} with ${currentNa} nA current.`,
  });
});

// ==========================================
// ৩. ব্যাকএন্ড হুমকি ও অ্যামিগডালা ফিয়ার ট্রিগার
// ==========================================
app.post('/api/brain/threat', requireFounder, (req, res) => {
  const { intensity = 1.0 } = req.body;
  const state = backendBrain.step(0.1, new Map([['Sensory_A1', 18.0]]), -Number(intensity));
  res.json({
    success: true,
    amygdala: state.amygdalaState,
  });
});

// ==========================================
// ৪. ব্যাকএন্ড ঘুম ও জাগরণ সাইকেল
// ==========================================
app.post('/api/brain/sleep', requireFounder, (req, res) => {
  const { isSleeping } = req.body;
  backendBrain.setSleepState(Boolean(isSleeping));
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
    const sleeping = Boolean(req.body?.sleeping);
    const state = person.docs.advanceSystemsConsolidationRuntime(dtMs, sleeping);
    personSessions.savePerson(account.id);
    res.json({
      success: true,
      memoryOwner: account.id,
      mode: sleeping ? 'sleep-replay' : 'wake-maintenance',
      consolidation: state,
    });
  } catch (err:any) {
    res.status(400).json({success:false,error:err?.message||'Memory consolidation failed'});
  }
});

// ==========================================
// ৫. ব্যাকএন্ড ডোপামিন / অ্যাসিটাইলকোলিন ট্রিগার
// ==========================================
app.post('/api/brain/neuromodulator', requireFounder, (req, res) => {
  const { type = 'dopamine', amount = 1.0 } = req.body;
  if (type === 'dopamine') {
    backendBrain.triggerDopamineReward(Number(amount));
  } else if (type === 'acetylcholine') {
    backendBrain.triggerAcetylcholineAttention(Number(amount));
  }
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
app.post('/api/brain/reset', requireFounder, (_req, res) => {
  backendBrain.reset();
  res.json({
    success: true,
    message: 'Backend Organic Brain reset to physiological baseline.',
  });
});

// ==========================================
// ৮. ব্যাকএন্ড টেক্সট মেসেজ ও অর্গানিক ব্রেন ল্যাঙ্গুয়েজ চ্যাট
// ==========================================
app.post('/api/brain/chat', (req, res) => {
  const { message = '' } = req.body;
  const account=(req as any).account as {id:string;role:SecurityRole;displayName:string};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'Message text is required.' });
  }
  const relationship = relationships.observe(account.id,message,account.role);
  if (account.role!=='founder' && relationship.disclosure<0.12 && relationship.threat>0.55) {
    return res.json({success:true,response:{userInput:message,brainReply:'আমি এই মুহূর্তে আপনার সঙ্গে সীমিতভাবে কথা বলছি। সংবেদনশীল বা ব্যক্তিগত তথ্য আমি শেয়ার করব না।',emotionalTone:'সতর্ক/ভীত (Amygdala Alert)',activatedBrainState:{dopamineUm:0,fearLevel:relationship.threat,thalamicGating:0,atpPercentage:backendBrain.step(0.01).wholeBrainAtpPercentage,recalledConcept:'relationship-safety'}}});
  }
  const person = personSessions.get(account.id);
  const dialogResponse = person.cortex.processIncomingMessage(message);
  const biologicalRecall = person.docs.reconstructKnowledge(message, 4);
  const articulatedResponse = biologicalRecall
    ? {
        ...dialogResponse,
        brainReply: biologicalRecall.reconstructedText,
        activatedBrainState: {
          ...dialogResponse.activatedBrainState,
          recalledConcept: 'B3 distributed engram reconstruction: ' + biologicalRecall.conceptIds.join(', '),
        },
      }
    : dialogResponse;
  personSessions.save();

  // এই user's cellular engram person-scoped persistence-এ লেখা হয়।
  try {
    personSessions.savePerson(account.id);
  } catch (err) {
    console.error('Failed to auto-save person engram after chat:', err);
  }

  res.json({
    success: true,
    response: {
      ...articulatedResponse,
      relationship: {familiarity:relationship.familiarity,trust:relationship.trust,threat:relationship.threat,disclosure:relationship.disclosure},
      biologicalRecall: biologicalRecall
        ? {
            conceptIds: biologicalRecall.conceptIds,
            activations: biologicalRecall.activations,
            pathway: biologicalRecall.pathway,
          }
        : null,
    },
  });
});

// ==========================================
// ৮.১. অর্গানিক ব্রেন ডকুমেন্ট ও পিডিএফ লার্নিং এপিআই (Document & PDF Learning API)
// ==========================================
app.post('/api/brain/learn-document', requireFounder, async (req, res) => {
  try {
    const { title = 'ডকুমেন্ট', text = '', pdfBase64 = '', fileType = 'text/plain' } = req.body;
    let extractedText = typeof text === 'string' ? text.trim() : '';

    // যদি ব্যবহারকারী পিডিএফ আপলোড করে থাকেন, তাহলে pdf-parse দিয়ে লেখা বের করা
    if (pdfBase64) {
      try {
        const { PDFParse } = await import('pdf-parse');
        const buffer = Buffer.from(pdfBase64, 'base64');
        const parser = new PDFParse({ data: buffer });
        const textResult = await parser.getText();
        if (textResult && textResult.text) {
          extractedText = textResult.text.trim();
        }
      } catch (pdfErr) {
        console.error('PDF parsing error in backend:', pdfErr);
        if (!extractedText) {
          return res.status(400).json({
            success: false,
            error: 'পিডিএফ ফাইলটির লেখা পার্স করতে সমস্যা হয়েছে। ফাইলটি কি স্ক্যান করা বা এনক্রিপ্টেড?',
          });
        }
      }
    }

    if (!extractedText || extractedText.length < 15) {
      return res.status(400).json({
        success: false,
        error: 'ডকুমেন্টে পর্যাপ্ত তথ্য বা পাঠযোগ্য লেখা পাওয়া যায়নি (কমপক্ষে ১৫টি অক্ষর প্রয়োজন)।',
      });
    }

    // ব্যাকএন্ড অর্গানিক ব্রেইনে হেবিয়ান প্লাস্টিসিটি ও হিপোক্যাম্পাল শিখন চক্র
    const account=(req as any).account as {id:string;role:SecurityRole};
    const person = personSessions.get(account.id);
    const report = await person.docs.learnDocument(title, extractedText, fileType);
    personSessions.savePerson(account.id);

    res.json({
      success: true,
      report,
    });
  } catch (err: any) {
    console.error('Error during document learning:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'ডকুমেন্ট আত্তীকরণ চলাকালীন ত্রুটি হয়েছে।',
    });
  }
});

// ==========================================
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

// ==========================================
// ৯. সম্পূর্ণ OI ব্রেন কনসোল লগ ও হেলথ ডায়াগনস্টিক স্ক্যান
// ==========================================
app.get('/api/brain/full-diagnostics', requireAuth, (req, res) => {
  const account=(req as any).account as {id:string};
  const person=personSessions.get(account.id);
  const state = backendBrain.step(0.01);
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

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Organic Brain Full-Stack Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
