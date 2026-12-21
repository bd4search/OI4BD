import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
/** Full logical-capacity checks assume a normal destination, not inherited NTFS
 * compression with large-file allocation spikes. Only a new empty directory. */
export function prepareBackupDirectory(directory){
 if(fs.lstatSync(directory).isSymbolicLink()||!fs.statSync(directory).isDirectory()||fs.readdirSync(directory).length)throw Error('Backup staging directory must be new and empty');
 if(process.platform==='win32')execFileSync(path.join(process.env.SystemRoot??'C:/Windows','System32','compact.exe'),['/U','/A','/Q',directory],{windowsHide:true,stdio:'pipe'});
}
export function runtimeDecision(state,controllerAlive,serverAlive){
 if(!state||typeof state.running!=='boolean')throw new Error('Invalid runtime status');
 if(state.running&&![state.controllerPid,state.serverPid].every(x=>Number.isSafeInteger(x)&&x>0))throw new Error('Missing recorded runtime process ownership');
 if(controllerAlive||serverAlive){
  if(state.running&&controllerAlive&&serverAlive)return {mode:'graceful-stop',clean:false};
  throw new Error('Runtime processes/status disagree; manual inspection required');
 }
 return {mode:'offline',clean:state.running===false&&state.exitCode===0};
}
export function fileHash(file){
 const fd=fs.openSync(file,'r'),hash=crypto.createHash('sha256'),buffer=Buffer.alloc(65536);
 try{for(let n;(n=fs.readSync(fd,buffer,0,buffer.length,null))>0;)hash.update(buffer.subarray(0,n));}
 finally{fs.closeSync(fd);}return hash.digest('hex');
}
export function treeBytes(root){
 let bytes=0;
 function visit(directory){
  if(fs.lstatSync(directory).isSymbolicLink())throw new Error('Release trees must not contain links');
  for(const name of fs.readdirSync(directory)){
   const file=path.join(directory,name),stat=fs.lstatSync(file);
   if(stat.isSymbolicLink())throw new Error('Release trees must not contain links');
   if(stat.isDirectory())visit(file);else if(stat.isFile())bytes+=stat.size;else throw new Error('Unsupported release file type');
  }
 }visit(root);return bytes;
}
export function inventory(root){
 const records=[];
 function visit(directory){
  if(fs.lstatSync(directory).isSymbolicLink())throw new Error('Release trees must not contain links');
  for(const name of fs.readdirSync(directory).sort()){
   const file=path.join(directory,name),stat=fs.lstatSync(file);
   if(stat.isSymbolicLink())throw new Error('Release trees must not contain links');
   if(stat.isDirectory())visit(file);
   else if(stat.isFile())records.push({name:path.relative(root,file).split(path.sep).join('/'),bytes:stat.size,sha256:fileHash(file)});
   else throw new Error('Unsupported release file type');
  }
 }visit(root);return records;
}
function disjoint(a,b){
 a=path.resolve(a);b=path.resolve(b);
 const x=path.relative(a,b),y=path.relative(b,a);
 if(!x||(!x.startsWith('..'+path.sep)&&x!=='..'&&!path.isAbsolute(x))||
  (!y.startsWith('..'+path.sep)&&y!=='..'&&!path.isAbsolute(y)))throw new Error('Release paths overlap');
}
/** Optional existing local backup volume, checked before stopping a service. */
export function selectReleaseBackupDirectory(workspace,project,override){
 if(override===undefined)return path.join(workspace,'.local-runtime','backups');
 if(!override||!path.isAbsolute(override)||/^[/\\]{2}/u.test(override))throw new Error('Backup directory must be an absolute local path');
 const root=path.resolve(override);
 if(!fs.existsSync(root)||!fs.lstatSync(root).isDirectory()||fs.lstatSync(root).isSymbolicLink())throw new Error('Backup directory must already exist without links');
 if(path.relative(root,fs.realpathSync(root)))throw new Error('Backup directory must resolve without links');
 disjoint(root,path.join(project,'data'));disjoint(root,path.join(project,'dist'));
 return root;
}
export function backupDirectory(source,destination){
 disjoint(source,destination);
 if(fs.existsSync(destination))throw new Error('Backup destination already exists');
 const before=inventory(source);fs.mkdirSync(destination,{recursive:true});
 for(const entry of before){
  const target=path.join(destination,entry.name);fs.mkdirSync(path.dirname(target),{recursive:true});
  // Windows CopyFile can reserve the full uncompressed source in addition to
  // compressed destination blocks. Stream bounded chunks, preserving inherited
  // NTFS compression without needing a second whole-file allocation.
  copyBackupFile(path.join(source,entry.name),target);
  if(fileHash(target)!==entry.sha256)throw new Error('Backup verification failed');
 }
 if(JSON.stringify(inventory(source))!==JSON.stringify(before))throw new Error('Source changed during backup');
 return before;
}
export function copyBackupFile(source,target){
 const input=fs.openSync(source,'r');let output;
 try{
  output=fs.openSync(target,'wx',0o600);const chunk=Buffer.alloc(1024*1024);
  for(let n;(n=fs.readSync(input,chunk,0,chunk.length,null))>0;){
   let offset=0;while(offset<n){const written=fs.writeSync(output,chunk,offset,n-offset);if(written<=0)throw Error('Backup write did not advance');offset+=written;}
  }
  fs.fsyncSync(output);
 }finally{if(output!==undefined)fs.closeSync(output);fs.closeSync(input);}
}
function atomicCopy(source,target){
 const temporary=path.join(path.dirname(target),`.oi-release-${crypto.randomUUID()}.tmp`);
 fs.copyFileSync(source,temporary,fs.constants.COPYFILE_EXCL);
 try{fs.renameSync(temporary,target);}finally{if(fs.existsSync(temporary))fs.unlinkSync(temporary);}
}
export function stageBundle(stage){
 const html=fs.readFileSync(path.join(stage,'index.html'),'utf8');
 const matches=[...html.matchAll(/src="(\/assets\/index-[A-Za-z0-9_-]+\.js)"/g)];
 if(matches.length!==1)throw new Error('Expected exactly one staged client entry');
 const relative=matches[0][1].slice(1),file=path.join(stage,relative);
 if(!fs.statSync(file).isFile())throw new Error('Staged client entry missing');
 return {url:matches[0][1],sha256:fileHash(file)};
}
/** Caller must first confirm clean service stop and verified data/dist backups. */
export function promoteDirectory(stage,dist){
 disjoint(stage,dist);const files=inventory(stage);inventory(dist);const bundle=stageBundle(stage);
 // Preflight every collision before copying anything. Content-addressed assets are immutable.
 for(const entry of files){
  const target=path.join(dist,entry.name);
  if(entry.name.startsWith('assets/')&&fs.existsSync(target)&&fileHash(target)!==entry.sha256)
   throw new Error('Existing hashed asset differs; promotion refused');
 }
 for(const entry of files.filter(x=>x.name!=='index.html')){
  const source=path.join(stage,entry.name),target=path.join(dist,entry.name);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  if(!fs.existsSync(target)||fileHash(target)!==entry.sha256)atomicCopy(source,target);
 }
 // Publish the new entry only after all referenced files have arrived; preserve old assets.
 atomicCopy(path.join(stage,'index.html'),path.join(dist,'index.html'));
 if(fileHash(path.join(stage,'index.html'))!==fileHash(path.join(dist,'index.html')))throw new Error('Published index differs');
 return bundle;
}
