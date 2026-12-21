import express from 'express';
import type {TeacherLab} from './TeacherLab';
import type {TeacherSchool} from './TeacherSchool';
export function teacherLabRouter(lab:TeacherLab,school?:TeacherSchool){
 const router=express.Router();
 router.use((req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(!(req as any).account?.id)return res.status(401).json({error:'Authentication required'});
  if((req as any).account.role!=='founder')return res.status(403).json({error:'Founder authorization required'});
  if(req.method!=='GET'&&req.get('sec-fetch-site')==='cross-site')return res.status(403).json({error:'Cross-site teacher action refused'});
  next();
 });
 const fail=(res:express.Response)=>res.status(409).json({error:'Teacher operation not confirmed. Inspect Teacher Lab status; uncertain learning is not retried automatically.'});
 router.get('/status',async(_req,res)=>{try{res.json(await lab.status());}catch{fail(res);}});
 router.get('/school/status',(_req,res)=>{try{if(!school)return res.status(503).json({error:'Teacher school is unavailable'});res.json(school.status());}catch{fail(res);}});
 router.post('/school/configure',async(req,res)=>{try{if(!school)return res.status(503).json({error:'Teacher school is unavailable'});res.json(await school.configure((req as any).account.id,req.body));}catch{fail(res);}});
 router.post('/school/topics',async(req,res)=>{try{if(!school)return res.status(503).json({error:'Teacher school is unavailable'});res.status(202).json(await school.submitTopic((req as any).account.id,req.body));}catch{fail(res);}});
 router.get('/lessons',(_req,res)=>{try{res.json({lessons:lab.lessons()});}catch{fail(res);}});
 router.get('/progress',(req,res)=>{try{res.json(lab.learningProgress((req as any).account.id,school?.status().topics??[]));}catch{fail(res);}});
 router.get('/training-corpus.json',(req,res)=>{try{res.set('Content-Disposition','attachment; filename="organic-teacher-training-corpus.json"');res.json(lab.trainingDataset((req as any).account.id));}catch{fail(res);}});
 router.get('/events',(req,res)=>{const after=Number(req.query.after??0);try{res.json({events:lab.events(after)});}catch{res.status(400).json({error:'Invalid event cursor'});}});
 router.get('/report.json',(req,res)=>{try{res.set('Content-Disposition','attachment; filename="organic-teacher-report.json"');res.json({...lab.report(),school:school?.status()??null,learning:lab.learningProgress((req as any).account.id,school?.status().topics??[])});}catch{fail(res);}});
 router.get('/events.ndjson',async(_req,res)=>{
  res.type('application/x-ndjson');res.set('Content-Disposition','attachment; filename="organic-teacher-events.ndjson"');
  try{let cursor=0;
   // Snapshot the high-water mark: an export terminates even during training.
   const end=(lab.report().totalEvents);let count=0;
   while(count<end&&!res.destroyed){const rows=lab.events(cursor);if(!rows.length)break;
    for(const row of rows){if(res.destroyed||count++>=end)break;cursor=Number(row.seq);
     if(!res.write(JSON.stringify(row)+'\n'))await new Promise<void>(resolve=>{const done=()=>{res.off('drain',done);res.off('close',done);resolve();};res.once('drain',done);res.once('close',done);});}
   }res.end();
  }catch{if(!res.headersSent)fail(res);else res.destroy();}
 });
 router.post('/start',async(req,res)=>{try{res.status(202).json(await lab.start((req as any).account.id,req.body));}catch{fail(res);}});
 router.post('/stop',async(_req,res)=>{try{res.json(await lab.stop());}catch{fail(res);}});
 router.post('/lessons/:id/approve',async(req,res)=>{
  if(req.body?.confirmed!==true||Object.keys(req.body).join()!=='confirmed')return res.status(400).json({error:'Explicit founder review required'});
  try{res.json({applied:true,receipt:await lab.approve((req as any).account.id,req.params.id)});}catch{fail(res);}
 });
 return router;
}
