import {execFileSync} from 'node:child_process';
import {matchesRuntimeProcess} from './runtime-process-identity.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {backupDirectory,promoteDirectory,stageBundle,runtimeDecision,treeBytes,selectReleaseBackupDirectory,copyBackupFile,prepareBackupDirectory} from './local-release-files.mjs';
function fixture(){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oi-release-files-'));const dist=path.join(dir,'dist'),stage=path.join(dir,'stage');
 for(const [root,id] of [[dist,'old'],[stage,'new']]){fs.mkdirSync(path.join(root,'assets'),{recursive:true});fs.writeFileSync(path.join(root,'assets',`index-${id}.js`),id);fs.writeFileSync(path.join(root,'index.html'),`<script src="/assets/index-${id}.js"></script>`);}
 return {dir,dist,stage,close:()=>{for(const root of [dist,stage,path.join(dir,'backup')])if(fs.existsSync(root))fs.rmSync(root,{recursive:true});fs.rmdirSync(dir);}};}
test('verified backup, promotion and frontend rollback preserve both old and new assets',()=>{const f=fixture();try{
 const backup=path.join(f.dir,'backup');const records=backupDirectory(f.dist,backup);assert.equal(records.length,2);
 assert.throws(()=>backupDirectory(f.dist,backup));assert.equal(promoteDirectory(f.stage,f.dist).url,'/assets/index-new.js');
 assert.equal(fs.readFileSync(path.join(f.dist,'assets/index-old.js'),'utf8'),'old');
 promoteDirectory(backup,f.dist);assert.equal(stageBundle(f.dist).url,'/assets/index-old.js');assert.ok(fs.existsSync(path.join(f.dist,'assets/index-new.js')));
}finally{f.close();}});
test('collision or missing entry cannot publish a different index',()=>{const f=fixture();try{
 const old=fs.readFileSync(path.join(f.dist,'index.html'),'utf8');fs.writeFileSync(path.join(f.dist,'assets/index-new.js'),'different');
 assert.throws(()=>promoteDirectory(f.stage,f.dist));assert.equal(fs.readFileSync(path.join(f.dist,'index.html'),'utf8'),old);
 fs.unlinkSync(path.join(f.stage,'assets/index-new.js'));assert.throws(()=>promoteDirectory(f.stage,f.dist));assert.equal(fs.readFileSync(path.join(f.dist,'index.html'),'utf8'),old);
}finally{f.close();}});
test('overlapping paths cannot be backed up or promoted',()=>{const f=fixture();try{
 assert.throws(()=>backupDirectory(f.dist,path.join(f.dist,'nested')));assert.throws(()=>promoteDirectory(f.dist,f.dist));
}finally{f.close();}});
test('stale PID records are not labelled clean; partial/unknown process ownership fails closed',()=>{
 const running={running:true,controllerPid:10,serverPid:11};
 assert.deepEqual(runtimeDecision(running,true,true),{mode:'graceful-stop',clean:false});
 assert.deepEqual(runtimeDecision(running,false,false),{mode:'offline',clean:false});
 assert.deepEqual(runtimeDecision({running:false,exitCode:0},false,false),{mode:'offline',clean:true});
 assert.throws(()=>runtimeDecision(running,true,false));assert.throws(()=>runtimeDecision({running:false,exitCode:0},false,true));
 assert.throws(()=>runtimeDecision({running:true},false,false));
});
test('capacity estimate counts exact bytes without modifying source files',()=>{const f=fixture();try{
 const expected=fs.statSync(path.join(f.dist,'index.html')).size+3;assert.equal(treeBytes(f.dist),expected);
 assert.equal(stageBundle(f.dist).url,'/assets/index-old.js');
}finally{f.close();}});

test('optional backup target is validated before shutdown, never relative, missing, linked or inside a data tree',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-backup-selection-')),project=path.join(root,'project'),target=path.join(root,'backup');
 fs.mkdirSync(path.join(project,'data'),{recursive:true});fs.mkdirSync(path.join(project,'dist'));fs.mkdirSync(target);
 try{
  assert.equal(selectReleaseBackupDirectory(root,project,undefined),path.join(root,'.local-runtime','backups'));
  assert.equal(selectReleaseBackupDirectory(root,project,target),target);
  for(const bad of ['', 'relative',path.join(root,'missing'),root,path.join(project,'data')])assert.throws(()=>selectReleaseBackupDirectory(root,project,bad));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

 test('reused Windows PIDs cannot impersonate the owned runtime and inaccessible node identity fails closed',()=>{
 const exe='C:\\node\\node.exe',entry='C:\\project\\server.ts';
 assert.equal(matchesRuntimeProcess({Name:'ctfmon.exe'},entry,exe),false);
 assert.equal(matchesRuntimeProcess(null,entry,exe),false);
 assert.throws(()=>matchesRuntimeProcess({Name:'node.exe',ExecutablePath:null,CommandLine:null},entry,exe));
 assert.equal(matchesRuntimeProcess({Name:'node.exe',ExecutablePath:exe,CommandLine:'node C:\\other\\server.ts'},entry,exe),false);
 assert.equal(matchesRuntimeProcess({Name:'node.exe',ExecutablePath:exe,CommandLine:'node "'+entry+'"'},entry,exe),true);
 assert.equal(matchesRuntimeProcess({Name:'node.exe',ExecutablePath:exe,CommandLine:'node "'+entry+'.other"'},entry,exe),false);
 });

test('bounded streaming backup preserves multi-chunk bytes and refuses overwriting any existing target',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-stream-backup-'));try{const source=path.join(root,'source'),target=path.join(root,'target');const bytes=Buffer.alloc(2*1024*1024+17);for(let i=0;i<bytes.length;i++)bytes[i]=i%251;fs.writeFileSync(source,bytes);copyBackupFile(source,target);assert.deepEqual(fs.readFileSync(target),bytes);assert.throws(()=>copyBackupFile(source,target));assert.deepEqual(fs.readFileSync(target),bytes);}finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('backup destination preparation permits only an empty real directory, never an existing backup',()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'oi-plain-backup-'));try{if(process.platform==='win32')execFileSync('compact.exe',['/C','/A','/Q',root],{windowsHide:true,stdio:'pipe'});prepareBackupDirectory(root);if(process.platform==='win32'){const value=execFileSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-Command',"([int](Get-Item -LiteralPath '"+root.replaceAll("'","''")+"').Attributes) -band 2048"],{encoding:'utf8',windowsHide:true});assert.equal(value.trim(),'0');}fs.writeFileSync(path.join(root,'retained'),'keep');assert.throws(()=>prepareBackupDirectory(root));assert.equal(fs.readFileSync(path.join(root,'retained'),'utf8'),'keep');}finally{fs.rmSync(root,{recursive:true,force:true});}});
