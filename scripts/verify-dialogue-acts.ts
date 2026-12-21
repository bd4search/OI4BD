import fs from 'node:fs';import path from 'node:path';import net from 'node:net';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {fork,type ChildProcess} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';import {waitForLocalHttp} from '../src/utils/waitForLocalHttp';
import {describeDialogueCapabilities} from '../src/biophysics/ConversationActs';
const project=fileURLToPath(new URL('../',import.meta.url)),output=fs.mkdtempSync(path.join(project,'outputs','dialogue-acts-http-')),data=path.join(output,'fixture-data');fs.mkdirSync(data);
const password=crypto.randomBytes(24).toString('hex');let child:ChildProcess|undefined;const observations:unknown[]=[];
async function stop(){if(!child||child.exitCode!==null)return;const c=child;await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Fixture graceful shutdown not confirmed')),30000);c.once('exit',()=>{clearTimeout(timer);resolve();});c.send('oi:shutdown');});child=undefined;}
async function start(assist:boolean){
 const probe=net.createServer();await new Promise<void>(r=>probe.listen(0,'127.0.0.1',r));const port=(probe.address() as net.AddressInfo).port;await new Promise<void>(r=>probe.close(()=>r()));
 child=fork(path.join(project,'server.ts'),[],{cwd:output,windowsHide:true,execArgv:['--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href],env:{...process.env,NODE_ENV:'production',PORT:String(port),NW_DATA_DIR:data,NW_INTEGRATION_LOOPBACK_ONLY:'1',NW_TEST_LOCAL_LANGUAGE_ASSIST:assist?'1':'0',OI_FOUNDER_USERNAME:'dialogue_fixture',OI_FOUNDER_PASSWORD:password,NEWWORLD_ORGANIC_BRAIN_HMAC_KEY:''},stdio:['ignore','pipe','pipe','ipc']});
 for(const stream of [child.stdout!,child.stderr!])stream.on('data',chunk=>fs.appendFileSync(path.join(output,'fixture-server.log'),chunk));
 const base='http://127.0.0.1:'+port;await waitForLocalHttp(base+'/api/auth/me',{timeoutMs:60000,attemptTimeoutMs:2000,hasExited:()=>child!.exitCode!==null||child!.signalCode!==null});
 const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'dialogue_fixture',password})});assert.equal(login.status,200);
 const cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 return async(message:string)=>{const started=Date.now();const r=await fetch(base+'/api/brain/chat',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({message}),signal:AbortSignal.timeout(210000)});assert.equal(r.status,200);
  const v=(await r.json()).response;const row={assist,message,reply:v.brainReply,path:v.testDiagnostics.responsePath,durationMs:Date.now()-started};observations.push(row);fs.writeFileSync(path.join(output,'public-fixture-results.json'),JSON.stringify(observations,null,2));console.log(JSON.stringify(row));return v;};
}
try{
 let send=await start(true);
 for(const text of ['apnar kaj ki?','mane akhane apni ki ki koren?','What are your limitations?','elaborate please']){
  const r=await send(text);assert.equal(r.testDiagnostics.responsePath,'self-capabilities');assert.equal(r.brainReply,describeDialogueCapabilities());
 }
 for(const text of ['what does a doctor do?','amar kaj ki?'])assert.notEqual((await send(text)).testDiagnostics.responsePath,'self-capabilities');
 await send('amar nam Original');await send('amar nam DevObaydulbc');await send('ha');assert.match((await send('amar nam ki?')).brainReply,/DevObaydulbc/);
 await send('amar nam Rejected');await send('na');assert.match((await send('amar nam ki?')).brainReply,/DevObaydulbc/);
 await send('amar nam Restarted');await stop();send=await start(false);await send('haa');assert.match((await send('amar nam ki?')).brainReply,/Restarted/);
 await send('amar nam Uncertain');await send('yes but not now');assert.match((await send('amar nam ki?')).brainReply,/Restarted/);
 await send('ha');assert.match((await send('amar nam ki?')).brainReply,/Restarted/);
 const state=JSON.parse(fs.readFileSync(path.join(data,'person_brain_engrams.json'),'utf8')).people[0].phase1;
 assert.equal(state.identityEngrams.find((x:any)=>x.conceptId==='user_identity').value,'Restarted');assert.ok(state.identityDialogue.previous.length>=2);
 fs.writeFileSync(path.join(output,'verification.json'),JSON.stringify({passed:true,authenticatedIsolatedHttp:true,realLocalModel:true,capabilityParaphrases:true,contextFollowup:true,thirdPartyAndUserQuestionsNotSelf:true,confirmationAndCancellation:true,originalNameCase:true,pendingRecoveryWithoutModel:true,qualifiedAssentNotApplied:true,unrelatedTurnEndsConfirmation:true,productionAccountTouched:false,generalLanguageUnderstandingValidated:false,observations:observations.length},null,2),{flag:'wx'});
 console.log('Dialogue acts verification PASS. Output: '+output);
}finally{await stop();}
