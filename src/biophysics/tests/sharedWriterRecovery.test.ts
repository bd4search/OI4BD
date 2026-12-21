import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {spawnSync,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {OrganicBrain} from '../OrganicBrain';
import {SharedBrainConversationEngine} from '../SharedBrainConversationEngine';
import {SharedBrainPersistence} from '../SharedBrainPersistence';
import {recoverSharedWriterLock,sharedProcessState} from '../recoverSharedWriterLock';
const make=()=>new SharedBrainConversationEngine('main',['alice','bob'],new OrganicBrain());
const hash=(b:crypto.BinaryLike)=>crypto.createHash('sha256').update(b).digest('hex');
const project=fileURLToPath(new URL('../../../',import.meta.url));
const dead=spawnSync(process.execPath,['-e','process.exit(0)'],{windowsHide:true}).pid!;
async function fixture(){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oi-writer-recovery-')),file=path.join(dir,'session.json');
  const store=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:true});
  await store.chat('alice','remember: private marker = preserved');await store.close();
  const bytes=fs.readFileSync(file),lock={schema:'oi.shared-writer-lock.v2',host:os.hostname(),pid:dead,token:crypto.randomUUID()};
  fs.writeFileSync(file+'.lock',JSON.stringify(lock));
  const verifySnapshot=(target:string)=>SharedBrainPersistence.validateRecoveryFile(make(),{primaryAccountId:'alice',file:target});
  return {dir,file,bytes,lock,verifySnapshot,options:{file,expectedSha256:hash(bytes),offlineRuntimeConfirmed:true,verifySnapshot}};
}
test('verified absent same-host writer is quarantined after exact backups; snapshot and next archive recall survive',async()=>{
  assert.equal(sharedProcessState(dead),'absent');const f=await fixture();
  try{
    const result=await recoverSharedWriterLock({...f.options,verifySnapshot:async target=>{
      await assert.rejects(SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file:f.file,initializeIfMissing:false}),/recovery gate/);
      return f.verifySnapshot(target);
    }});
    assert.deepEqual(fs.readFileSync(f.file),f.bytes);assert.equal(fs.existsSync(f.file+'.lock'),false);assert.equal(fs.existsSync(f.file+'.recovery'),false);
    assert.deepEqual(fs.readFileSync(path.join(result.backupDirectory,'snapshot.json')),f.bytes);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(result.backupDirectory,'quarantined-writer.lock'),'utf8')),f.lock);
    assert.equal(result.receipt.serverStarted,false);assert.equal(result.receipt.fullBrainRecovery,false);
    const next=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file:f.file,initializeIfMissing:false});
    try{assert.equal((await next.archiveRecall('alice','private marker')).value,'preserved');assert.equal((await next.archiveRecall('bob','private marker')).status,'unknown');}finally{await next.close();}
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('alive or unknown PID never authorizes recovery and keeps original lock/data',async()=>{
  const f=await fixture();try{
    f.lock.pid=process.pid;fs.writeFileSync(f.file+'.lock',JSON.stringify(f.lock));const lock=fs.readFileSync(f.file+'.lock');
    await assert.rejects(recoverSharedWriterLock(f.options),/alive|absent/);assert.deepEqual(fs.readFileSync(f.file+'.lock'),lock);
    await assert.rejects(recoverSharedWriterLock({...f.options,processState:()=> 'unknown'}),/alive|absent/);
    assert.deepEqual(fs.readFileSync(f.file),f.bytes);assert.equal(fs.existsSync(f.file+'.recovery'),false);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('foreign-host and legacy unconfirmed locks fail closed; legacy same-host assertion must be explicit',async()=>{
  const f=await fixture();try{
    fs.writeFileSync(f.file+'.lock',JSON.stringify({...f.lock,host:'unrelated-host'}));await assert.rejects(recoverSharedWriterLock(f.options),/Same-host/);
    fs.writeFileSync(f.file+'.lock',JSON.stringify({pid:dead,token:f.lock.token}));await assert.rejects(recoverSharedWriterLock(f.options),/Same-host/);
    const result=await recoverSharedWriterLock({...f.options,legacySameHostConfirmed:true});assert.equal(result.receipt.legacySameHostCallerConfirmed,true);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('wrong expected digest or late semantic validation failure never quarantines a lock',async()=>{
  const f=await fixture();try{
    const lock=fs.readFileSync(f.file+'.lock');await assert.rejects(recoverSharedWriterLock({...f.options,expectedSha256:'0'.repeat(64)}),/digest/);
    await assert.rejects(recoverSharedWriterLock({...f.options,verifySnapshot:async()=>{throw new Error('late malformed owner');}}),/malformed/);
    assert.deepEqual(fs.readFileSync(f.file+'.lock'),lock);assert.deepEqual(fs.readFileSync(f.file),f.bytes);assert.equal(fs.existsSync(f.file+'.recovery'),false);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('changed inputs during validation abort rather than overwriting another generation',async()=>{
  const f=await fixture();try{
    const originalLock=fs.readFileSync(f.file+'.lock');const changed=Buffer.concat([f.bytes,Buffer.from('\n')]);
    await assert.rejects(recoverSharedWriterLock({...f.options,verifySnapshot:async target=>{const result=await f.verifySnapshot(target);fs.writeFileSync(f.file,changed);return result;}}),/changed/);
    assert.deepEqual(fs.readFileSync(f.file+'.lock'),originalLock);assert.deepEqual(fs.readFileSync(f.file),changed);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('preexisting recovery gate blocks writer and second recovery without removing the gate',async()=>{
  const f=await fixture();try{
    const gate=JSON.stringify({token:'another-operation'});fs.writeFileSync(f.file+'.recovery',gate);
    await assert.rejects(recoverSharedWriterLock(f.options));await assert.rejects(SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file:f.file,initializeIfMissing:false}),/recovery gate/);
    assert.equal(fs.readFileSync(f.file+'.recovery','utf8'),gate);assert.deepEqual(fs.readFileSync(f.file),f.bytes);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('operator CLI validates without writes; refuses absent confirmation, then recovers only the selected fixture',async()=>{
  const f=await fixture();try{
    const cli=path.join(project,'scripts/recover-shared-writer.mjs'),run=(args:string[])=>execFileSync(process.execPath,[cli,...args],{cwd:os.tmpdir(),windowsHide:true,encoding:'utf8',timeout:30000,stdio:['ignore','pipe','pipe']});
    const before=fs.readFileSync(f.file+'.lock'),check=JSON.parse(run(['--check','--file',f.file]).trim());assert.equal(check.sha256,hash(f.bytes));
    assert.deepEqual(fs.readFileSync(f.file+'.lock'),before);assert.deepEqual(fs.readFileSync(f.file),f.bytes);
    assert.throws(()=>run(['--recover','--file',f.file,'--expected-sha256',check.sha256]),/offline confirmation/);
    assert.match(run(['--recover','--file',f.file,'--expected-sha256',check.sha256,'--offline-runtime-confirmed']),/LOCK QUARANTINED/);
    assert.equal(fs.existsSync(f.file+'.lock'),false);assert.deepEqual(fs.readFileSync(f.file),f.bytes);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('backup failure preserves original writer lock and never promotes an unbacked recovery',async()=>{
  const f=await fixture();try{
    fs.writeFileSync(path.join(f.dir,'.shared-recovery-backups'),'blocked backup directory');const lock=fs.readFileSync(f.file+'.lock');
    await assert.rejects(recoverSharedWriterLock(f.options));assert.deepEqual(fs.readFileSync(f.file+'.lock'),lock);assert.deepEqual(fs.readFileSync(f.file),f.bytes);assert.equal(fs.existsSync(f.file+'.recovery'),false);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('receipt failure after quarantine retains the gate and verified backup instead of allowing a false success',async()=>{
  const f=await fixture(),original=fs.writeFileSync;
  try{
    fs.writeFileSync=((target:any,...args:any[])=>{if(path.basename(String(target))==='receipt.json')throw new Error('receipt disk failure');return (original as any)(target,...args);}) as typeof fs.writeFileSync;
    await assert.rejects(recoverSharedWriterLock(f.options),/receipt disk failure/);
  }finally{fs.writeFileSync=original;}
  try{
    assert.deepEqual(fs.readFileSync(f.file),f.bytes);assert.equal(fs.existsSync(f.file+'.lock'),false);assert.equal(fs.existsSync(f.file+'.recovery'),true);
    await assert.rejects(SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file:f.file,initializeIfMissing:false}),/recovery gate/);
    const backups=path.join(f.dir,'.shared-recovery-backups'),entry=fs.readdirSync(backups)[0];
    assert.deepEqual(fs.readFileSync(path.join(backups,entry,'snapshot.json')),f.bytes);assert.equal(fs.existsSync(path.join(backups,entry,'quarantined-writer.lock')),true);
  }finally{fs.rmSync(f.dir,{recursive:true,force:true});}
});
test('actual child process exits without close; recovery permits a fresh writer to continue its committed archive',async()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oi-real-writer-crash-')),file=path.join(dir,'session.json');
  try{
    execFileSync(process.execPath,['--import','tsx',path.join(project,'src/biophysics/tests/fixtures/sharedWriterCrash.ts'),file],{cwd:project,windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});
    const lock=JSON.parse(fs.readFileSync(file+'.lock','utf8'));assert.equal(sharedProcessState(lock.pid),'absent');const bytes=fs.readFileSync(file);
    await recoverSharedWriterLock({file,expectedSha256:hash(bytes),offlineRuntimeConfirmed:true,verifySnapshot:target=>SharedBrainPersistence.validateRecoveryFile(make(),{primaryAccountId:'alice',file:target})});
    const next=await SharedBrainPersistence.open(make(),{primaryAccountId:'alice',file,initializeIfMissing:false});
    try{assert.equal((await next.archiveRecall('alice','crash marker')).value,'original generation');await next.chat('bob','amar nam bob');assert.equal((await next.archiveRecall('alice','crash marker')).value,'original generation');}finally{await next.close();}
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
