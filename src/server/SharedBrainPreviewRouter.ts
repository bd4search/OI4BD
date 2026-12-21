import express from 'express';
import crypto from 'node:crypto';
import {SharedBrainPersistence} from '../biophysics/SharedBrainPersistence';
import {chatTestTrace,runtimeTestSnapshot} from '../biophysics/ChatDiagnostics';
import {runAlignedEar} from '../biophysics/runAlignedEar';
import type {AudioLabel} from '../biophysics/LocalAudioPerception';
import type {DocumentJobService,DocumentJob} from '../biophysics/DocumentJobService';
import {parseMemoryCommand} from '../biophysics/ArchiveKnowledgeReplayEngine';
import {validateFeatureObservation,validateFeatureQuery} from '../biophysics/ScopedFeatureLearning';

/** Mounted AFTER the normal requireAuth. Terminal guard prevents every
 * unsupported endpoint from accidentally falling back to an account brain. */
export function sharedBrainPreviewRouter(service:SharedBrainPersistence,documentJobs?:DocumentJobService){
  const router=express.Router();
  router.use((req,res,next)=>{
    res.setHeader('Cache-Control','no-store');const account=(req as any).account;
    if(!account?.id)return res.status(401).json({error:'Authentication required.'});
    if(!service.isAllowed(account.id))return res.status(403).json({error:'Account is not authorized for this shared preview.'});next();
  });
  const actor=(req:express.Request)=>(req as any).account.id as string;
  const failed=(res:express.Response)=>{
    console.error('[SHARED_OPERATION_NOT_CONFIRMED]',JSON.stringify({requestId:res.locals.testRequestId??null}));
    return res.status(503).json({success:false,code:'SHARED_OPERATION_NOT_CONFIRMED',error:'Operation could not be confirmed. Check private server diagnostics before retrying.'});
  };
  const operation=(req:express.Request)=>req.header('x-idempotency-key')??crypto.randomUUID();
  const validOperation=(s:string)=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(s);
  router.post('/experience/observe',async(req,res)=>{
    let observation;try{observation=validateFeatureObservation(req.body);}catch{return res.status(400).json({error:'Valid bounded features, observation ID and explicit visibility required.'});}
    if(observation.visibility==='shared-general'&&(req as any).account.role!=='founder')return res.status(403).json({error:'Founder publication review required.'});
    try{return res.json({success:true,persisted:true,scope:'structured-pattern-learning-not-general-language-understanding',
      ...await service.observeFeatures(actor(req),observation)});}catch{return failed(res);}
  });
  router.post('/experience/recall',async(req,res)=>{
    let query;try{query=validateFeatureQuery(req.body);}catch{return res.status(400).json({error:'Valid bounded features and explicit visibility required.'});}
    try{return res.json({success:true,readOnly:true,...await service.predictFeatures(actor(req),query)});}catch{return failed(res);}
  });
  router.get('/knowledge/status',async(req,res)=>{try{return res.json({success:true,...await service.archiveStatus(actor(req))});}catch{return failed(res);}});
  router.get('/knowledge/recall',async(req,res)=>{
    if(typeof req.query.key!=='string'||!req.query.key.trim()||req.query.key.length>160)return res.status(400).json({error:'A key of 1–160 characters is required.'});
    try{return res.json({success:true,...await service.archiveRecall(actor(req),req.query.key)});}catch{return failed(res);}
  });
  router.get('/knowledge/history',async(req,res)=>{
    if(typeof req.query.episodeId!=='string'||req.query.episodeId.length>240)return res.status(400).json({error:'Bounded episode ID required.'});
    try{return res.json({success:true,history:await service.archiveHistory(actor(req),req.query.episodeId)});}catch{return failed(res);}
  });
  router.post('/knowledge/learn',async(req,res)=>{
    const {key,value,visibility='speaker-private',confirmedGeneral=false}=req.body??{},id=operation(req);
    if(!validOperation(id)||typeof key!=='string'||!key.trim()||key.length>160||/[=\r\n]/u.test(key)||typeof value!=='string'||!value.trim()||value.length>1000||/[\r\n]/u.test(value)||
      !['speaker-private','shared-general'].includes(visibility)||(visibility==='shared-general'&&confirmedGeneral!==true))return res.status(400).json({error:'Bounded explicit key/value and publication review required.'});
    if(visibility==='shared-general'&&(req as any).account.role!=='founder')return res.status(403).json({error:'Founder publication review required.'});
    try{return res.json({success:true,persisted:true,...await service.archiveAppend(actor(req),id,{kind:'assert',key,value,visibility,confirmedGeneral})});}catch{return failed(res);}
  });
  router.post('/knowledge/correct',async(req,res)=>{
    const command=typeof req.body?.message==='string'?parseMemoryCommand(req.body.message):null,id=operation(req);
    if(!validOperation(id)||typeof req.body?.episodeId!=='string'||req.body.episodeId.length>240||command?.kind!=='learn')return res.status(400).json({error:'Owned episode ID, correction command and valid idempotency key required.'});
    try{return res.json({success:true,persisted:true,...await service.archiveAppend(actor(req),id,{kind:'assert',key:command.key,value:command.value,previousEpisodeId:req.body.episodeId,confirmedGeneral:req.body.confirmedGeneral===true})});}catch{return failed(res);}
  });
  router.post('/knowledge/withdraw',async(req,res)=>{
    const id=operation(req);if(!validOperation(id)||typeof req.body?.episodeId!=='string'||req.body.episodeId.length>240)return res.status(400).json({error:'Owned episode ID and valid idempotency key required.'});
    try{return res.json({success:true,persisted:true,...await service.archiveAppend(actor(req),id,{kind:'withdraw',previousEpisodeId:req.body.episodeId})});}catch{return failed(res);}
  });
  if(documentJobs){
    // Separate metadata may lag a committed generation after a crash. Only the
    // generation-owned ledger, never a job status flag, confirms shared learning.
    const reviewedJob=async(account:string,job:DocumentJob)=>{
      const committed=await service.documentCommitted(account,job.id);
      return {...job,...(committed?{status:'completed',stage:'completed'}:job.status==='completed'?{status:'failed',stage:'unconfirmed'}:{}),
        persisted:committed,commitConfirmedBy:committed?'shared-session-generation':null};
    };
    router.post('/learn-document',async(req,res)=>{
      if((req as any).account.role!=='founder')return res.status(403).json({error:'Founder authorization required.'});
      const {title,text,fileType='text/plain',pdfBase64='',imageBase64=''}=req.body??{};
      if(typeof title!=='string'||!title.trim()||title.length>200||typeof text!=='string'||text.trim().length<15||text.length>256000||
        fileType!=='text/plain'||pdfBase64!==''||imageBase64!=='')return res.status(400).json({error:'Shared preview supports bounded plain text documents only; PDF/image/chunk routes remain disabled.'});
      if(documentJobs.busy())return res.status(409).json({error:'Document processor busy.'});
      try{
        const account=actor(req),seed=await service.documentSeed(account);
        const sourceSha=crypto.createHash('sha256').update(text,'utf8').digest('hex');
        let job:DocumentJob;
        job=documentJobs.start(account,{title:title.trim(),text,fileType,pdfBase64:''},seed.cellular,async result=>{
          await service.commitDocuments(account,job.id,sourceSha,seed.revision,result.documents??[result.document],result.cellular);
        });
        return res.status(202).json({success:true,job,visibility:'speaker-private',scope:'document-records-not-worker-biological-state'});
      }catch{return failed(res);}
    });
    router.get('/document-jobs',async(req,res)=>{try{return res.json({success:true,jobs:await Promise.all(documentJobs.list(actor(req)).map(job=>reviewedJob(actor(req),job)))});}catch{return failed(res);}});
    router.get('/document-jobs/:id',async(req,res)=>{try{
      const job=documentJobs.get(actor(req),String(req.params.id));if(!job)return res.status(404).json({error:'Document job not found.'});
      return res.json({success:true,job:await reviewedJob(actor(req),job)});
    }catch{return failed(res);}});
    router.get('/learned-documents',async(req,res)=>{try{
      const documents=(await service.learnedDocuments(actor(req))).map(({title,factCount,fileType,learnedAt})=>({title,factCount,fileType,learnedAt}));
      return res.json({success:true,documents,visibility:'speaker-private'});
    }catch{return failed(res);}});
    router.get('/learned-documents-detailed',async(req,res)=>{try{return res.json({success:true,documents:await service.learnedDocuments(actor(req)),visibility:'speaker-private'});}catch{return failed(res);}});
  }
  router.post('/chat',async(req,res)=>{
    const started=performance.now(),message=req.body?.message,inquiryId=req.body?.inquiryId,id=operation(req);
    if(typeof message!=='string'||!message.trim()||message.length>1200||
      !validOperation(id)||
      (inquiryId!==undefined&&(typeof inquiryId!=='string'||!/^inquiry-[1-9]\d{0,14}$/u.test(inquiryId))))return res.status(400).json({error:'Bounded message and valid inquiry target required.'});
    const expectedAccount=req.header('x-oi-expected-account'),expectedBrain=req.header('x-oi-expected-brain');
    if(expectedAccount!==undefined||expectedBrain!==undefined){
      const binding=await service.status().catch(()=>null);
      if(!binding)return failed(res);
      if(expectedAccount!==actor(req)||expectedBrain!==binding?.brainId)return res.status(409).json({error:'Archive retry identity changed; nothing was submitted.'});
    }
    try{
      const reply=await service.chat(actor(req),message,inquiryId,id);
      return res.json({success:true,response:{...reply,testDiagnostics:chatTestTrace({requestId:res.locals.testRequestId,
        durationMs:performance.now()-started,inputCharacters:message.length,replyCharacters:reply.brainReply.length,
        responsePath:reply.activatedBrainState.recalledConcept.startsWith('conversation:')?reply.activatedBrainState.recalledConcept.slice(13):'shared-identity',mechanism:reply.mechanismEvidence,personMemorySaved:true})}});
    }catch{return failed(res);}
  });
  router.post('/audio',express.raw({type:'application/octet-stream',limit:16000*20*4}),async(req,res)=>{
    const label=req.header('x-oi-audio-label');
    if(label!==undefined&&!['song','voice'].includes(label))return res.status(400).json({error:'Invalid explicit audio label.'});
    if(!Buffer.isBuffer(req.body)||req.body.length%4||req.body.length<64000||req.body.length>1280000)return res.status(400).json({error:'Expected 1–20 seconds of 16 kHz mono float32 PCM.'});
    const samples=new Float32Array(req.body.length/4);
    for(let i=0;i<samples.length;i++){const v=req.body.readFloatLE(i*4);if(!Number.isFinite(v)||Math.abs(v)>1.00001)return res.status(400).json({error:'Invalid PCM sample.'});samples[i]=v;}
    const abort=new AbortController(),closed=()=>{if(!res.writableEnded)abort.abort();};res.once('close',closed);
    try{const report=await service.hearAligned(actor(req),samples,crypto.createHash('sha256').update(req.body).digest('hex'),label as AudioLabel|undefined,input=>runAlignedEar(input,abort.signal),abort.signal);
      return res.json({success:true,persisted:true,report});
    }catch{if(!res.destroyed)return failed(res);}finally{res.off('close',closed);}
  });
  router.get('/audio-language',async(req,res)=>{try{return res.json({success:true,review:await service.audioReview(actor(req))});}catch{return failed(res);}});
  router.post('/audio-language',async(req,res)=>{
    if(req.body?.confirmed!==true||typeof req.body?.observationId!=='string'||typeof req.body?.transcript!=='string'||Array.from(req.body.transcript).length>512)return res.status(400).json({error:'Explicit confirmed transcript required.'});
    try{return res.json({success:true,persisted:true,...await service.confirmTranscript(actor(req),req.body)});}catch{return failed(res);}
  });
  router.get('/inquiries',async(req,res)=>{try{return res.json({success:true,questions:await service.inquiries(actor(req))});}catch{return failed(res);}});
  router.post('/language-feedback',async(req,res)=>{try{return res.json({success:true,learning:await service.learnRoles(actor(req),req.body),humanEquivalenceValidated:false});}catch{return failed(res);}});
  router.get('/language-learning',async(req,res)=>{try{return res.json({success:true,...await service.languageReview(actor(req))});}catch{return failed(res);}});
  router.get('/test-diagnostics',async(_req,res)=>{try{return res.json({success:true,snapshot:await service.inspect(runtimeTestSnapshot)});}catch{return failed(res);}});
  router.get('/runtime-contract',async(_req,res)=>{try{return res.json({success:true,...await service.status(),memoryOwner:'shared-enduring-brain',
    memoryBoundary:'SharedBrainPersistence',productionReady:false,unsupportedRoutesFailClosed:true});}catch{return failed(res);}});
  router.get('/engram/status',async(_req,res)=>{try{return res.json({success:true,...await service.status()});}catch{return failed(res);}});
  router.post('/engram/save',async(_req,res)=>{try{await service.save();return res.json({success:true,persisted:true});}catch{return failed(res);}});
  router.use((_req,res)=>res.status(503).json({success:false,code:'SHARED_ROUTE_NOT_READY',error:'This route is not integrated with the shared owner; legacy fallback is disabled.'}));
  return router;
}
