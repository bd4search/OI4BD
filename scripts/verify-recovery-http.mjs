/** Run from the user's ordinary local terminal. No privilege escalation, firewall
 * edits, service restart, live data access, or test skipping. */
import {spawn} from 'node:child_process';
import {mkdirSync,mkdtempSync,createWriteStream,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const project=fileURLToPath(new URL('../',import.meta.url)),workspace=path.resolve(project,'../../..');
const outputs=path.join(workspace,'outputs');mkdirSync(outputs,{recursive:true});
const directory=mkdtempSync(path.join(outputs,'recovery-http-check-')),temp=path.join(directory,'temp');mkdirSync(temp);
const log=createWriteStream(path.join(directory,'test.log'),{flags:'wx'});
const tests=['localHttpProbe.test.ts','snapshotRestoreAtomicity.test.ts','audioWorkerRestart.test.ts','manualDiagnosticsHttp.test.ts'];
const child=spawn(process.execPath,['--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href,'--test','--test-concurrency=1',
 ...tests.map(name=>path.join(project,'src/biophysics/tests',name))],{
 cwd:project,windowsHide:true,env:{...process.env,TEMP:temp,TMP:temp,NW_INTEGRATION_LOOPBACK_ONLY:'1'},stdio:['ignore','pipe','pipe']});
let denial=false,tail='';
function capture(chunk,stream){
 const text=chunk.toString();tail=(tail+text).slice(-4096);
 denial ||= /network-permission-denied|EACCES|EPERM/.test(tail);
 log.write(chunk);stream.write(chunk);
}
child.stdout.on('data',chunk=>capture(chunk,process.stdout));child.stderr.on('data',chunk=>capture(chunk,process.stderr));
child.once('error',error=>{log.write(`Runner startup failed: ${error.code??'unknown'}\n`);});
child.once('close',code=>{
 const exitCode=code??1;
 log.end();writeFileSync(path.join(directory,'receipt.json'),JSON.stringify({
  schema:'oi.local-http-verification.v1',exitCode,tests,permissionDeniedObserved:denial,
  authenticatedHttpVerified:exitCode===0,liveDeploymentPerformed:false,liveAccountDataTouched:false,
  fullBrainRecoveryClaimed:false
 },null,2),{flag:'wx'});
 console.log(`Verification output: ${directory}`);
 if(denial)console.error('Loopback requests were denied. Run this same command in an allowed local terminal; no firewall or security policy was changed.');
 process.exitCode=exitCode;
});
