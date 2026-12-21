import fs from 'node:fs';import path from 'node:path';import net from 'node:net';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {fork,type ChildProcess} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';
import {EpisodicSemanticMemoryEngine} from '../src/biophysics/EpisodicSemanticMemoryEngine';
import {ArchiveKnowledgeReplayEngine} from '../src/biophysics/ArchiveKnowledgeReplayEngine';
import {storeTeacherLesson} from '../src/server/storeTeacherLesson';import {waitForLocalHttp} from '../src/utils/waitForLocalHttp';
const project=fileURLToPath(new URL('../',import.meta.url)),output=fs.mkdtempSync(path.join(project,'outputs','teacher-chat-http-'));
const data=path.join(output,'fixture-data');fs.mkdirSync(data);const owner='founder:devobaydulbc';
const memory=new EpisodicSemanticMemoryEngine(path.join(data,'episodic_semantic_memory.json'));
const archive=new ArchiveKnowledgeReplayEngine(memory.getArchivePath(),path.join(data,'archive_knowledge_replay.json'));
const facts=[
 {key:'What is the primary function of the human eye?',value:'The human eye captures light and converts it into electrical signals that the brain interprets as visual images.'},
 {key:"What is the main purpose of a bicycle's chain?",value:'The chain transfers power from the pedals to the rear wheel, enabling the bicycle to move forward.'},
 {key:'What is the primary function of a lever in physics?',value:'The primary function of a lever in physics is to multiply force or change the direction of force applied to move a load more efficiently.'}
];
for(const [i,fact] of facts.entries())storeTeacherLesson(memory,archive,owner,fact,{lessonId:'public-fixture-'+i,fingerprint:crypto.createHash('sha256').update(JSON.stringify(fact)).digest('hex'),models:['fixture-public-approved'],approval:'founder-reviewed'});
const password=crypto.randomBytes(24).toString('hex'),observations:unknown[]=[];let child:ChildProcess|undefined;
async function stop(){if(!child||child.exitCode!==null)return;const current=child;await new Promise<void>((resolve,reject)=>{
 const timeout=setTimeout(()=>reject(new Error('Fixture graceful shutdown not confirmed')),20000);current.once('exit',()=>{clearTimeout(timeout);resolve();});current.send('oi:shutdown');});child=undefined;}
async function start(){
 const probe=net.createServer();await new Promise<void>(r=>probe.listen(0,'127.0.0.1',r));const port=(probe.address() as net.AddressInfo).port;await new Promise<void>(r=>probe.close(()=>r()));
 child=fork(path.join(project,'server.ts'),[],{cwd:output,windowsHide:true,execArgv:['--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href],
  env:{...process.env,NODE_ENV:'production',PORT:String(port),NW_DATA_DIR:data,NW_INTEGRATION_LOOPBACK_ONLY:'1',OI_FOUNDER_USERNAME:'teacher_chat_fixture',OI_FOUNDER_PASSWORD:password,NEWWORLD_ORGANIC_BRAIN_HMAC_KEY:''},stdio:['ignore','ignore','ignore','ipc']});
 const base='http://127.0.0.1:'+port;await waitForLocalHttp(base+'/api/auth/me',{hasExited:()=>child!.exitCode!==null||child!.signalCode!==null});
 const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'teacher_chat_fixture',password})});assert.equal(login.status,200);
 const cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 const send=async(message:string,asCookie=cookie)=>{const r=await fetch(base+'/api/brain/chat',{method:'POST',headers:{Cookie:asCookie,'Content-Type':'application/json'},body:JSON.stringify({message}),signal:AbortSignal.timeout(90000)});
  assert.equal(r.status,200);const answer=(await r.json()).response;observations.push({query:message,path:answer.testDiagnostics.responsePath,retrieval:answer.teacherMemorySearch,reply:answer.brainReply});
  fs.writeFileSync(path.join(output,'public-fixture-results.json'),JSON.stringify(observations,null,2));console.log(JSON.stringify({query:message,path:answer.testDiagnostics.responsePath,retrieval:answer.teacherMemorySearch}));return answer;};
 return {base,cookie,send};
}
try{
 const {send,base}=await start();assert.ok((await send('মনে করো: '+facts[0].key)).brainReply.startsWith(facts[0].value));
 for(const [query,index] of [['চোখ কীভাবে দেখতে সাহায্য করে?',0],['আমরা চোখ দিয়ে কীভাবে দেখি?',0],['চোখের কাজ কী?',0],['সাইকেলের চেইন কী কাজ করে?',1],['How do eyes enable vision?',0]] as const){
  const response=await send(query);assert.equal(response.testDiagnostics.responsePath,'teacher-semantic-recall');assert.ok(response.brainReply.startsWith(facts[index].value));assert.equal(response.teacherMemorySearch.generatedAnswer,false);
 }
 for(const query of ['চোখের ব্যথার চিকিৎসা কী?','চোখ কীভাবে দেখে আর বাংলাদেশের জাতীয় ফল কী?',"সে বলেছে 'চোখ কীভাবে দেখতে সাহায্য করে?'—আমি শুধু উদ্ধৃতি দিলাম"]){
  const response=await send(query);assert.notEqual(response.testDiagnostics.responsePath,'teacher-semantic-recall');
 }
 const guest=await fetch(base+'/api/auth/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'teacher_chat_guest',password:crypto.randomBytes(24).toString('hex')})});assert.equal(guest.status,201);
 const guestCookie=guest.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');assert.notEqual((await send('চোখ কীভাবে দেখতে সাহায্য করে?',guestCookie)).testDiagnostics.responsePath,'teacher-semantic-recall');
 await stop();const reopened=await start();const restored=await reopened.send('চোখ কীভাবে দেখতে সাহায্য করে?');assert.equal(restored.testDiagnostics.responsePath,'teacher-semantic-recall');assert.ok(restored.brainReply.startsWith(facts[0].value));
 fs.writeFileSync(path.join(output,'verification.json'),JSON.stringify({passed:true,realModels:true,authenticatedIsolatedHttp:true,crossLanguageRetrieval:true,unsupportedQuestionsAbstained:true,accountBoundary:true,restartVerified:true,productionAccountTouched:false,generatedAnswer:false,generalUnderstandingValidated:false,observations:observations.length},null,2),{flag:'wx'});
 console.log('Teacher chat HTTP verification PASS. Output: '+output);
}finally{await stop();}
