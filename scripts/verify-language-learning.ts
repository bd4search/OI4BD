import fs from 'node:fs';import path from 'node:path';import net from 'node:net';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {fork,type ChildProcess} from 'node:child_process';import {fileURLToPath,pathToFileURL} from 'node:url';import {waitForLocalHttp} from '../src/utils/waitForLocalHttp';
const project=fileURLToPath(new URL('../',import.meta.url)),output=fs.mkdtempSync(path.join(project,'outputs','language-transfer-http-')),data=path.join(output,'fixture-data');fs.mkdirSync(data);
const password=crypto.randomBytes(24).toString('hex');let child:ChildProcess|undefined;const observed:unknown[]=[];
async function stop(){if(!child||child.exitCode!==null)return;const current=child;await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Fixture shutdown not confirmed')),30000);current.once('exit',()=>{clearTimeout(timer);resolve();});current.send('oi:shutdown');});child=undefined;}
async function start(assist:boolean){
 const probe=net.createServer();await new Promise<void>(r=>probe.listen(0,'127.0.0.1',r));const port=(probe.address() as net.AddressInfo).port;await new Promise<void>(r=>probe.close(()=>r()));
 child=fork(path.join(project,'server.ts'),[],{cwd:output,windowsHide:true,execArgv:['--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href],
  env:{...process.env,NODE_ENV:'production',PORT:String(port),NW_DATA_DIR:data,NW_INTEGRATION_LOOPBACK_ONLY:'1',NW_TEST_LOCAL_LANGUAGE_ASSIST:assist?'1':'0',OI_FOUNDER_USERNAME:'language_fixture',OI_FOUNDER_PASSWORD:password,NEWWORLD_ORGANIC_BRAIN_HMAC_KEY:''},stdio:['ignore','pipe','pipe','ipc']});
 child.stdout!.on('data',chunk=>fs.appendFileSync(path.join(output,'fixture-server.log'),chunk));
 child.stderr!.on('data',chunk=>fs.appendFileSync(path.join(output,'fixture-server.log'),chunk));
 const base='http://127.0.0.1:'+port;await waitForLocalHttp(base+'/api/auth/me',{timeoutMs:60000,attemptTimeoutMs:2000,hasExited:()=>child!.exitCode!==null||child!.signalCode!==null});
 const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:'language_fixture',password})});assert.equal(login.status,200);
 const cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
 const send=async(message:string)=>{const r=await fetch(base+'/api/brain/chat',{method:'POST',headers:{Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({message}),signal:AbortSignal.timeout(210000)});assert.equal(r.status,200);
  const v=(await r.json()).response;observed.push({assist,message,reply:v.brainReply,path:v.testDiagnostics.responsePath});fs.writeFileSync(path.join(output,'public-fixture-results.json'),JSON.stringify(observed,null,2));console.log(JSON.stringify(observed.at(-1)));return v;};
 return {send};
}
try{
 let {send}=await start(true);await send('tumar nam hochse hurayra');
 const first=await send('apnar name ki?');assert.match(first.brainReply,/hurayra/);assert.equal(first.testDiagnostics.responsePath,'assisted-language-query');
 const taught=await send('nam and name akie jinish. nam hochse bonglish and name hochse english');assert.equal(taught.testDiagnostics.responsePath,'lexical-learning');
 const initialLex=JSON.parse(fs.readFileSync(path.join(data,'person_brain_engrams.json'),'utf8')).people[0].phase1.lexicon;
 assert.equal(initialLex.claims.length,1,'Language labels and adjacent words must not become extra synonyms');
 assert.deepEqual([initialLex.claims[0].left,initialLex.claims[0].right].sort(),['nam','name']);
 for(const text of ['zivro and nam mean exactly the same word.','nemra and zivro have the same meaning.','townseat and capital are words with the same meaning.']){
  assert.equal((await send(text)).testDiagnostics.responsePath,'lexical-learning');
 }
 await send('the capital of zentara is miralon');await send('amar nam farhan');
 await stop();({send}=await start(false));
 for(const query of ['apnar name ki?','apnar zivro ki?','tumar nemra ki?']){const v=await send(query);assert.equal(v.testDiagnostics.responsePath,'learned-language-query');assert.match(v.brainReply,/hurayra/);}
 assert.match((await send('amar zivro ki?')).brainReply,/farhan/);
 const fact=await send('what is the townseat of zentara?');assert.equal(fact.testDiagnostics.responsePath,'learned-language-query');assert.match(fact.brainReply,/miralon/);
 const registry=JSON.parse(fs.readFileSync(path.join(data,'person_brain_engrams.json'),'utf8'));const lex=registry.people[0].phase1.lexicon;
 assert.ok(lex.claims.length>=4);assert.ok(lex.claims.every((c:any)=>c.sources?.every((s:any)=>s.speakerId==='account:founder:devobaydulbc')));
 fs.writeFileSync(path.join(output,'verification.json'),JSON.stringify({passed:true,realLocalModelForInterpretation:true,modelAssistDisabledAfterRestart:true,
  arbitraryWordTransfer:true,transitiveTransfer:true,identityAndFactTransfer:true,originalIdentityPreserved:true,sourceAttribution:true,productionAccountTouched:false,
  modelGeneratedIdentityValue:false,languageWeightsTrained:false,generalLanguageUnderstandingValidated:false,observations:observed.length},null,2),{flag:'wx'});
 console.log('Language transfer verification PASS. Output: '+output);
}finally{await stop();}
