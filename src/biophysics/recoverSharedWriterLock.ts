import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
const digest=(bytes:crypto.BinaryLike)=>crypto.createHash('sha256').update(bytes).digest('hex');
export function sharedProcessState(pid:number):'alive'|'absent'|'unknown'{
  try{process.kill(pid,0);return 'alive';}catch(error){return (error as NodeJS.ErrnoException).code==='ESRCH'?'absent':'unknown';}
}
/** Explicit same-host offline operator operation. No server stop, forced kill,
 * data replacement, recursive removal or automatic stale-lock guessing. All
 * cooperating writers must honor the recovery gate before AND after lock claim.
 * verifySnapshot must validate on disposable owners, never the live brain.
 */
export async function recoverSharedWriterLock(options:{file:string;expectedSha256:string;offlineRuntimeConfirmed:boolean;
  verifySnapshot:(file:string)=>Promise<{sha256:string}>;legacySameHostConfirmed?:boolean;
  processState?:(pid:number)=>'alive'|'absent'|'unknown'}){
  if(!path.isAbsolute(options.file)||!options.offlineRuntimeConfirmed||!/^[a-f0-9]{64}$/u.test(options.expectedSha256))throw new Error('Explicit absolute file, expected digest and offline confirmation required');
  const file=path.resolve(options.file),lockFile=file+'.lock',gateFile=file+'.recovery';
  for(const target of [file,lockFile])if(!fs.lstatSync(target).isFile()||fs.lstatSync(target).isSymbolicLink())throw new Error('Recovery targets must be ordinary files');
  const token=crypto.randomUUID(),gateFd=fs.openSync(gateFile,'wx',0o600);
  let backup:string|undefined,lockMoved=false,completed=false;
  try{
    fs.writeFileSync(gateFd,JSON.stringify({schema:'oi.shared-recovery-gate.v1',pid:process.pid,host:os.hostname(),token}));fs.fsyncSync(gateFd);
    const lockBytes=fs.readFileSync(lockFile);let lock:any;
    try{lock=JSON.parse(lockBytes.toString('utf8'));}catch{throw new Error('Malformed writer lock; ownership cannot be established');}
    const legacy=lock&&Object.keys(lock).sort().join(',')==='pid,token';
    if(!lock||!Number.isSafeInteger(lock.pid)||lock.pid<=0||typeof lock.token!=='string'||!/^[a-f0-9-]{36}$/u.test(lock.token)||
      (legacy?!options.legacySameHostConfirmed:lock.schema!=='oi.shared-writer-lock.v2'||lock.host!==os.hostname()||Object.keys(lock).sort().join(',')!=='host,pid,schema,token'))throw new Error('Same-host writer ownership is unconfirmed');
    const probe=options.processState??sharedProcessState;
    if(probe(lock.pid)!=='absent')throw new Error('Writer is alive or cannot be proved absent');
    const bytes=fs.readFileSync(file);
    if(digest(bytes)!==options.expectedSha256)throw new Error('Snapshot digest changed; recovery refused');
    const verified=await options.verifySnapshot(file);
    if(verified.sha256!==options.expectedSha256)throw new Error('Snapshot validation did not confirm the expected generation');
    // Gate excludes cooperative new writers, but do not overwrite unexpected
    // edits or trust a PID probe performed only before an asynchronous verifier.
    if(probe(lock.pid)!=='absent'||!fs.readFileSync(file).equals(bytes)||!fs.readFileSync(lockFile).equals(lockBytes))throw new Error('Recovery inputs or writer state changed');
    const root=path.join(path.dirname(file),'.shared-recovery-backups');fs.mkdirSync(root,{recursive:true});
    if(fs.lstatSync(root).isSymbolicLink())throw new Error('Recovery backup root cannot be a symbolic link');
    backup=path.join(root,crypto.randomUUID());fs.mkdirSync(backup);
    const snapshotCopy=path.join(backup,'snapshot.json'),lockCopy=path.join(backup,'writer-lock.json');
    fs.writeFileSync(snapshotCopy,bytes,{flag:'wx',mode:0o600,flush:true});fs.writeFileSync(lockCopy,lockBytes,{flag:'wx',mode:0o600,flush:true});
    if(!fs.readFileSync(snapshotCopy).equals(bytes)||!fs.readFileSync(lockCopy).equals(lockBytes))throw new Error('Recovery backup read-back failed');
    if(probe(lock.pid)!=='absent'||!fs.readFileSync(file).equals(bytes)||!fs.readFileSync(lockFile).equals(lockBytes))throw new Error('Recovery inputs changed before quarantine');
    // Both targets are exact files. Original snapshot is NEVER moved/rewritten.
    const quarantine=path.join(backup,'quarantined-writer.lock');fs.renameSync(lockFile,quarantine);lockMoved=true;
    const receipt={schema:'oi.shared-lock-recovery.v1',snapshotSha256:options.expectedSha256,writerPid:lock.pid,
      sameHost:true,legacySameHostCallerConfirmed:legacy,backupVerified:true,lockQuarantined:true,
      originalSnapshotUnchanged:fs.readFileSync(file).equals(bytes),serverStarted:false,fullBrainRecovery:false};
    const receiptBytes=JSON.stringify(receipt,null,2),receiptPath=path.join(backup,'receipt.json');
    fs.writeFileSync(receiptPath,receiptBytes,{flag:'wx',mode:0o600,flush:true});
    if(fs.readFileSync(receiptPath,'utf8')!==receiptBytes)throw new Error('Recovery receipt verification failed; gate retained');
    if(!receipt.originalSnapshotUnchanged)throw new Error('Snapshot changed after quarantine; do not start a writer');
    completed=true;
    return {receipt,backupDirectory:backup};
  }finally{
    fs.closeSync(gateFd);
    let gate:any;try{gate=JSON.parse(fs.readFileSync(gateFile,'utf8'));}catch{}
    // Never unlink an unknown/replaced gate. If interrupted, fail closed.
    if(gate?.token===token&&(!lockMoved||completed))fs.unlinkSync(gateFile);
  }
}
