import fs from 'node:fs';import path from 'node:path';import net from 'node:net';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {fork,type ChildProcess} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';import {waitForLocalHttp} from '../src/utils/waitForLocalHttp';
const project=fileURLToPath(new URL('../',import.meta.url)),output=fs.mkdtempSync(path.join(project,'outputs','teacher-school-http-')),data=path.join(output,'fixture-data');fs.mkdirSync(data);
const password=crypto.randomBytes(24).toString('hex');let child:ChildProcess|undefined;const observations:unknown[]=[];
const curriculum='Integer arithmetic: compute 9 plus 6, with an actual math: key and exact integer answer.';
const config=(enabled:boolean)=>({enabled,intervalMinutes:1440,roundsPerCycle:1,topics:[curriculum],autoApplyReviewed:true});
async function stop(){if(!child||child.exitCode!==null)return;const c=child;await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('School fixture shutdown not confirmed')),30000);c.once('exit',()=>{clearTimeout(timer);resolve();});c.send('oi:shutdown');});child=undefined;}
async function start(){
 const probe=net.createServer();await new Promise<void>(r=>probe.listen(0,'127.0.0.1',r));const port=(probe.address() as net.AddressInfo).port;await new Promise<void>(r=>probe.close(()=>r()));
 child=fork(path.join(project,'server.ts'),[],{cwd:output,windowsHide:true,execArgv:['--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href],
  env:{...process.env,NODE_ENV:'production',PORT:String(port),NW_DATA_DIR:data,NW_INTEGRATION_LOOPBACK_ONLY:'1',NW_TEST_TEACHER_SCHOOL:'1',OI_FOUNDER_USERNAME:'school_fixture',OI_FOUNDER_PASSWORD:password,NEWWORLD_ORGANIC_BRAIN_HMAC_KEY:''},stdio:['ignore','pipe','pipe','ipc']});
 for(const stream of [child.stdout!,child.stderr!])stream.on('data',chunk=>fs.appendFileSync(path.join(output,'fixture-server.log'),chunk));
 const base='http://127.0.0.1:'+port;await waitForLocalHttp(base+'/api/auth/me',{timeoutMs:60000,attemptTimeoutMs:2000,hasExited:()=>child!.exitCode!==null||child!.signalCode!==null});
 const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'school_fixture',password})});assert.equal(login.status,200);
 const cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 const api=async(route:string,body?:unknown)=>{const r=await fetch(base+'/api/brain/'+route,{method:body===undefined?'GET':'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(30000)});assert.ok(r.ok,route+' returned '+r.status);return r.json();};
 return {base,cookie,api};
}
function record(value:unknown){observations.push(value);fs.writeFileSync(path.join(output,'observations.json'),JSON.stringify(observations,null,2));console.log(JSON.stringify(value));}
async function until(api:(r:string,b?:unknown)=>Promise<any>,predicate:(s:any)=>boolean){const start=Date.now();for(;;){const s=await api('teachers/school/status');if(predicate(s))return s;
 if(s.lastError&&['APPLICATION_UNCERTAIN','RECALL_NOT_CONFIRMED','LOG_CAPACITY','STUDENT_INDEX_CAPACITY'].includes(s.lastError))throw new Error('School paused: '+s.lastError);
 if(Date.now()-start>300000)throw new Error('School fixture deadline');await new Promise(r=>setTimeout(r,1000));}}
try{
 let {base,cookie,api}=await start();assert.equal((await fetch(base+'/api/brain/teachers/school/status')).status,401);
 await api('teachers/school/configure',config(false));
 const science=await api('teachers/school/topics',{topic:'Everyday physics: the main function of a bicycle chain. One concrete factual question and its direct answer.'});
 await api('teachers/school/configure',config(true));
 await until(api,s=>s.jobs.some((j:any)=>j.id===science.id&&j.status==='completed'));
 await api('teachers/school/configure',config(false));
 let lessons=(await api('teachers/lessons')).lessons;const ordinary=lessons.find((l:any)=>l.status==='applied'&&l.receipt.approvalAuthority==='model-reviewed');
 assert.ok(ordinary,'Ordinary topic did not produce a model-reviewed applied lesson');assert.equal(ordinary.receipt.independentTruthVerification,false);assert.equal(ordinary.receipt.exactRecall,true);
 record({stage:'manual-topic-without-human-approval',key:ordinary.payload.key,value:ordinary.payload.value,authority:ordinary.receipt.approvalAuthority,exactRecall:true,languageWeightsTrained:ordinary.receipt.languageWeightsTrained});
 const recalled=(await api('chat',{message:'মনে করো: '+ordinary.payload.key})).response;assert.ok(recalled.brainReply.startsWith(ordinary.payload.value));assert.match(recalled.brainReply,/teacher/);
 const math=await api('teachers/school/topics',{topic:'Integer arithmetic: compute exactly 8 plus 7 with actual math: key and correct integer answer.'});
 await api('teachers/school/configure',config(true));await stop();({base,cookie,api}=await start());
 const resumed=await api('teachers/school/status');assert.equal(resumed.enabled,true);assert.ok(resumed.jobs.some((j:any)=>j.id===math.id));
 await until(api,s=>s.jobs.some((j:any)=>j.id===math.id&&j.status==='completed'));
 lessons=(await api('teachers/lessons')).lessons;assert.ok(lessons.some((l:any)=>l.status==='applied'&&l.receipt.deterministicArithmeticVerified));record({stage:'restart-resumed-queue',newConfigurationOrStartRequestAfterRestart:false,verifiedArithmeticApplied:true});
 await api('teachers/school/configure',config(false));const baseline=(await api('teachers/school/status')).cycles;
 await api('teachers/school/configure',config(true));await until(api,s=>s.cycles>baseline);
 await api('teachers/school/configure',config(false));const events=(await api('teachers/report.json')).exportedEvents;
 assert.ok(events.some((e:any)=>e.kind==='school-cycle-started'&&e.payload.mode==='curriculum'));
 record({stage:'autonomous-curriculum-without-topic-queue',completed:true});
 const guest=await fetch(base+'/api/auth/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'school_guest',password:crypto.randomBytes(24).toString('hex')})});assert.equal(guest.status,201);
 const guestCookie=guest.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');assert.equal((await fetch(base+'/api/brain/teachers/school/status',{headers:{Cookie:guestCookie}})).status,403);
 const guestRecall=await fetch(base+'/api/brain/chat',{method:'POST',headers:{Cookie:guestCookie,'Content-Type':'application/json'},body:JSON.stringify({message:'মনে করো: '+ordinary.payload.key})});assert.equal(guestRecall.status,200);assert.ok(!(await guestRecall.json()).response.brainReply.startsWith(ordinary.payload.value));
 const log=await fetch(base+'/api/brain/teachers/events.ndjson',{headers:{Cookie:cookie}});assert.equal(log.status,200);const rows=(await log.text()).trim().split('\n').map(s=>JSON.parse(s));
 assert.equal(rows.length,(await api('teachers/status')).eventCount);assert.ok(rows.some((e:any)=>e.kind==='school-topic-queued'));
 fs.writeFileSync(path.join(output,'verification.json'),JSON.stringify({passed:true,realLocalModels:true,authenticatedIsolatedHttp:true,manualTopicAutoAppliedWithoutFounderReview:true,
  continuousCurriculum:true,resumesScheduleAfterRestart:true,machineReviewNotIndependentTruth:true,unverifiedProvenancePreserved:true,studentExactRecall:true,
  allLogsExported:true,anonymousAndGuestBlocked:true,privateOwnerBoundary:true,productionAccountTouched:false,languageWeightsTrained:false,humanEquivalenceValidated:false},null,2),{flag:'wx'});
 console.log('Teacher school HTTP verification PASS. Output: '+output);
}finally{await stop();}
