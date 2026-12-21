import {runtimeProcessAlive} from './runtime-process-identity.mjs';
/** Run in the ordinary local terminal. Uses the existing laptop controller;
 * never changes firewall, credentials or account schema, and never force-kills. */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn,spawnSync} from 'node:child_process';
import {backupDirectory,inventory,fileHash,promoteDirectory,stageBundle,runtimeDecision,treeBytes,selectReleaseBackupDirectory,prepareBackupDirectory} from './local-release-files.mjs';
if(process.env.NW_SHARED_BRAIN_PREVIEW==='1')throw new Error('Shared preview is not production-ready and cannot be promoted by this deployment script');
const project=fileURLToPath(new URL('../',import.meta.url)),workspace=path.resolve(project,'../../..');
const runtime=path.join(workspace,'.local-runtime'),outputs=path.join(workspace,'outputs');
const statusFile=path.join(runtime,'status.json'),controllerFile=path.join(workspace,'laptop.mjs'),dist=path.join(project,'dist');
const backups=selectReleaseBackupDirectory(workspace,project,process.env.NW_RELEASE_BACKUP_DIRECTORY);
const compressedBackup=process.env.NW_RELEASE_BACKUP_FORMAT==='gzip-files-v1';
const gzipHelper=path.join(project,'scripts/gzip-release-backup.mjs');
const args=process.argv.slice(2);
if(args.length>1||(args.length===1&&args[0]!=='--check'))throw new Error('Usage: node deploy-verified-local.mjs [--check]');
const readStatus=()=>JSON.parse(fs.readFileSync(statusFile,'utf8'));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function backupCapacity(){
 const bytes=treeBytes(path.join(project,'data'))+treeBytes(dist);
 const estimate=compressedBackup?JSON.parse(run([gzipHelper,'estimate',path.join(project,'data'),path.join(outputs,'gzip-backup-budget-cache.json')])):null;
 const requiredBytes=estimate?Math.ceil((estimate.storedBytes+treeBytes(dist))*1.15)+512*1024**2:Math.ceil(bytes*1.1)+64*1024**2;
 const volume=fs.statfsSync(fs.existsSync(backups)?backups:runtime,{bigint:true}),available=volume.bavail*volume.bsize;
 if(available<BigInt(requiredBytes))throw new Error('Insufficient free space for full verified backup; service was not stopped');
 // Build and promotion still need room on the project volume as well.
 const localVolume=fs.statfsSync(workspace,{bigint:true});
 if(localVolume.bavail*localVolume.bsize<BigInt(512*1024**2))throw new Error('Insufficient project-volume build space; service was not stopped');
 return {backupDirectory:backups,backupFormat:compressedBackup?'gzip-files-v1':'raw',backupBytes:bytes,estimatedStoredBytes:estimate?.storedBytes??bytes,requiredBytes,availableBytes:available.toString()};
}
const alive=(pid,role)=>runtimeProcessAlive(pid,role==='controller'?controllerFile:path.join(project,'server.ts'));

function sourceDigest(){
 const hash=crypto.createHash('sha256');
 hash.update(JSON.stringify({node:process.versions.node,v8:process.versions.v8,platform:process.platform,arch:process.arch}));
 for(const folder of ['src','scripts','public'])if(fs.existsSync(path.join(project,folder)))
  hash.update(JSON.stringify({folder,files:inventory(path.join(project,folder))}));
 for(const name of ['server.ts','index.html','package.json','vite.config.ts','tsconfig.json','package-lock.json','bun.lock'])
  if(fs.existsSync(path.join(project,name)))hash.update(name+fileHash(path.join(project,name)));
 hash.update(fileHash(controllerFile));return hash.digest('hex');
}
function run(args,cwd=project){
 const result=spawnSync(process.execPath,args,{cwd,env:process.env,encoding:'utf8',windowsHide:true,maxBuffer:4*1024**2});
 if(result.error)throw result.error;
 if(result.status!==0)throw new Error(`Command failed (${result.status}): ${result.stderr||result.stdout}`);
 return result.stdout;
}
async function stopClean(){
 const state=readStatus();
 const decision=runtimeDecision(state,alive(state.controllerPid,'controller'),alive(state.serverPid,'server'));
 if(decision.mode==='graceful-stop'){
  run([controllerFile,'stop'],workspace);
  let lastStage=null;
  for(let i=0;i<360;i++){
   await sleep(500);let now;try{now=readStatus();}catch{continue;}
   try{const progress=JSON.parse(fs.readFileSync(path.join(project,'data','shutdown-status.json'),'utf8'));if(progress.pid===state.serverPid&&typeof progress.stage==='string'&&/^[a-z-]{1,50}$/.test(progress.stage)&&progress.stage!==lastStage){lastStage=progress.stage;console.log('Shutdown stage: '+lastStage);}}catch{}
   if(now.running===false){if(now.exitCode!==0)throw new Error('Service did not stop cleanly');return {clean:true,reason:'confirmed-graceful-shutdown'};}
  }throw new Error('Graceful stop not confirmed after 180 seconds (stage: '+(lastStage??'unavailable-old-runtime')+'). Close open app tabs on phone/desktop; preserve runtime logs. Nothing was force-killed or promoted');
 }
 // A stale record is NOT a clean shutdown. Both PIDs must be demonstrably absent
 // and the service port free; preserve the full crash image/WAL before startup.
 await new Promise((resolve,reject)=>{const probe=net.createServer();probe.once('error',reject);probe.listen(3001,'127.0.0.1',()=>probe.close(resolve));});
 return {clean:decision.clean,reason:decision.clean?'recorded-clean-shutdown':'offline-crash-image-backed-up-before-start'};
}
async function startAndCheck(bundle,backup){
 const stdout=fs.openSync(path.join(backup,'startup.log'),'wx'),stderr=fs.openSync(path.join(backup,'startup.err.log'),'wx');
 let child;
 try{child=spawn(process.execPath,[controllerFile,'serve'],{cwd:workspace,env:process.env,detached:true,windowsHide:true,stdio:['ignore',stdout,stderr]});}
 finally{fs.closeSync(stdout);fs.closeSync(stderr);}
 let spawnError;child.on('error',e=>{spawnError=e;});child.unref();
 for(let i=0;i<90;i++){
  if(spawnError)throw spawnError;
  await sleep(500);
  try{
   const state=readStatus();
   if(state.controllerPid!==child.pid||state.running!==true)continue;
   const base='http://127.0.0.1:3001';
   const me=await fetch(base+'/api/auth/me',{signal:AbortSignal.timeout(1000)});await me.body?.cancel();if(!me.ok)continue;
   const page=await fetch(base+'/',{signal:AbortSignal.timeout(2000)});const html=await page.text();
   if(!page.ok||!html.includes(bundle.url))throw new Error('Published page does not reference release bundle');
   const asset=await fetch(base+bundle.url,{signal:AbortSignal.timeout(3000)});
   const bytes=await asset.arrayBuffer();
   if(!asset.ok||crypto.createHash('sha256').update(new Uint8Array(bytes)).digest('hex')!==bundle.sha256)throw new Error('Served client bundle failed checksum');
   const protectedRoute=await fetch(base+'/api/brain/test-diagnostics',{signal:AbortSignal.timeout(1000)});await protectedRoute.body?.cancel();
   if(protectedRoute.status!==401)throw new Error('Authentication protection smoke test failed');
   return {runId:state.runId,serverPid:state.serverPid,url:base};
  }catch(e){
   if(e.cause?.code==='EACCES'||e.cause?.code==='EPERM')throw new Error('Deployment smoke requests denied by this session; use ordinary local terminal');
   if(!['ECONNREFUSED','ECONNRESET'].includes(e.cause?.code)&&e.name!=='TimeoutError')throw e;
  }
 }throw new Error('Release did not become ready; inspect private startup logs');
}
if(process.argv.includes('--check')){
 const state=readStatus();console.log(JSON.stringify({sourceDigest:sourceDigest(),capacity:backupCapacity(),
  recordedRunning:state.running,controllerVisible:alive(state.controllerPid,'controller'),serverVisible:alive(state.serverPid,'server'),
  cleanStopRecorded:state.running===false&&state.exitCode===0,mutationsPerformed:false},null,2));
}else{
 fs.mkdirSync(runtime,{recursive:true});fs.mkdirSync(outputs,{recursive:true});
 const lock=path.join(runtime,'deploy.lock'),token=JSON.stringify({pid:process.pid,id:crypto.randomUUID()}),fd=fs.openSync(lock,'wx',0o600);fs.writeFileSync(fd,token);fs.closeSync(fd);
 let backup,promoted=false,started=false,serviceStopped=false;
 try{
  const digest=sourceDigest();
  const capacity=backupCapacity();console.log(`Full logical snapshot: ${(capacity.backupBytes/1024**3).toFixed(2)} GiB; format ${capacity.backupFormat}; estimated stored ${(capacity.estimatedStoredBytes/1024**3).toFixed(2)} GiB. No database/log truncation.`);
  console.log('1/6 Verify isolated HTTP, audio restart and snapshot tests.');
  run(['--test',path.join(project,'scripts/local-release-files.test.mjs'),path.join(project,'scripts/gzip-release-backup.test.mjs')]);
  run(['--expose-gc','--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href,'--test','--test-concurrency=1',path.join(project,'src/biophysics/tests/teacherEvidence.test.ts'),path.join(project,'src/biophysics/tests/teacherLearningCycle.test.ts'),path.join(project,'src/biophysics/tests/localTeacherRecall.test.ts'),path.join(project,'src/biophysics/tests/teacherSchool.test.ts'),path.join(project,'src/biophysics/tests/mechanismEvidence.test.ts')]);
  const modelRegressions=['cellularFoundation','energyOwnership','metabolicCoupling','membraneGeometry',
    'membraneCheckpoint','hotPathParity','experienceRoleLearning','semanticBeliefs',
    'calciumSignalling','phosphoinositideSynthesis'];
  run(['--expose-gc','--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href,
    '--test','--test-concurrency=1',...modelRegressions.map(name=>path.join(project,'src/biophysics/tests',name+'.test.ts'))]);
  const verification=run([path.join(project,'scripts/verify-recovery-http.mjs')]);
  const matches=[...verification.matchAll(/Verification output: (.+)/g)];
  const resultDir=matches.at(-1)?.[1]?.trim();
  if(!resultDir||!path.resolve(resultDir).startsWith(path.resolve(outputs)+path.sep))throw new Error('Missing isolated verification receipt');
  const proof=JSON.parse(fs.readFileSync(path.join(resultDir,'receipt.json'),'utf8'));
  if(proof.exitCode!==0||proof.authenticatedHttpVerified!==true||proof.permissionDeniedObserved)throw new Error('HTTP release gate failed');
  console.log('2/6 Type-check and build fresh release.');
  run([path.join(project,'node_modules/typescript/bin/tsc'),'--noEmit']);
  const stage=fs.mkdtempSync(path.join(outputs,'verified-release-stage-'));
  run([path.join(project,'node_modules/vite/bin/vite.js'),'build','--outDir',stage,'--emptyOutDir','false']);stageBundle(stage);
  if(sourceDigest()!==digest)throw new Error('Sources changed during verification/build; rerun');
  backupCapacity();console.log('3/6 Confirm stopped/quiescent runtime.');const shutdown=await stopClean();serviceStopped=true;
  if(!shutdown.clean)console.log('Previous clean shutdown is unconfirmed. Preserve offline data/WAL image before cold startup.');
  console.log('4/6 Create verified backups, including closed SQLite/WAL files.');
  fs.mkdirSync(backups,{recursive:true});backup=fs.mkdtempSync(path.join(backups,'verified-release-'));prepareBackupDirectory(backup);
  const compressed=compressedBackup?JSON.parse(run([gzipHelper,'backup',path.join(project,'data'),path.join(backup,'data-gzip')])):null;
  const dataRecords=compressed?.dataRecords??backupDirectory(path.join(project,'data'),path.join(backup,'data'));
  const distRecords=backupDirectory(dist,path.join(backup,'dist'));
  fs.writeFileSync(path.join(backup,'manifest.json'),JSON.stringify({sourceDigest:digest,shutdown,previousRuntimeStatus:readStatus(),dataRecords,dataStorage:compressed?.dataStorage,distRecords,verificationReceipt:path.join(resultDir,'receipt.json')},null,2),{flag:'wx',mode:0o600,flush:true});
  if(compressedBackup)run([gzipHelper,'verify',backup]);
  if(sourceDigest()!==digest)throw new Error('Sources changed before promotion');
  console.log('5/6 Promote client, preserving old hashed assets.');
  const bundle=promoteDirectory(stage,dist);promoted=true;
  console.log('6/6 Start existing local controller and verify served page, bundle and auth guard.');started=true;
  const service=await startAndCheck(bundle,backup);
  if(sourceDigest()!==digest)throw new Error('Sources changed during startup; release verification invalidated');
  const receipt={schema:'oi.verified-local-release.v1',sourceDigest:digest,bundle,service,
   authenticatedIsolatedHttpVerified:true,liveAnonymousSmokeVerified:true,liveDeploymentPerformed:true,
   dataBackupVerified:true,backupFormat:compressedBackup?'gzip-files-v1':'raw',compressedFullByteVerification:compressedBackup,previousShutdownClean:shutdown.clean,oldAssetsPreserved:true,fullBrainRecoveryClaimed:false};
  fs.writeFileSync(path.join(backup,'release.json'),JSON.stringify(receipt,null,2),{flag:'wx',mode:0o600});
  console.log(`DEPLOYED: ${service.url}\nReceipt: ${path.join(backup,'release.json')}`);
 }catch(error){
  // Never overwrite newer account data with a backup automatically. Frontend
  // rollback is possible; prior backend source is NOT an available rollback image.
  if(promoted&&backup){
   try{if(started)await stopClean();promoteDirectory(path.join(backup,'dist'),dist);
    console.error('Frontend restored; account data left in place. Backend restart is NOT confirmed.');}
   catch{console.error('Automatic frontend rollback could not be confirmed; preserve backup and inspect service.');}
  }
  if(serviceStopped&&!promoted)console.error('Promotion did not occur; service is stopped. Preserve backups and inspect the reported failure before restarting.');
  console.error(error.message);if(backup)console.error(`Preserved backup: ${backup}`);process.exitCode=1;
 }finally{if(fs.existsSync(lock)&&fs.readFileSync(lock,'utf8')===token)fs.unlinkSync(lock);}
}
