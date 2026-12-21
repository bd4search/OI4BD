import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import zlib from 'node:zlib';import {Writable} from 'node:stream';import {pipeline} from 'node:stream/promises';import {fileURLToPath} from 'node:url';
import {inventory,fileHash} from './local-release-files.mjs';
const format='gzip-files-v1';
function metadata(root){const rows=[];function visit(dir){if(fs.lstatSync(dir).isSymbolicLink())throw Error('Links are not allowed');for(const name of fs.readdirSync(dir).sort()){const file=path.join(dir,name),s=fs.lstatSync(file);if(s.isSymbolicLink())throw Error('Links are not allowed');if(s.isDirectory())visit(file);else if(s.isFile())rows.push({name:path.relative(root,file).split(path.sep).join('/'),bytes:s.size,mtime:s.mtimeMs,ino:s.ino});else throw Error('Unsupported backup entry');}}visit(root);return rows;}
export async function estimateCompressed(root,cacheFile){
 let cache={};try{const c=JSON.parse(fs.readFileSync(cacheFile,'utf8'));if(c.version===1&&c.node===process.versions.node)cache=c.entries;}catch{}
 const entries={};let storedBytes=0,logicalBytes=0;
 for(const m of metadata(root)){const key=JSON.stringify(m);let bytes=cache[key];if(!Number.isSafeInteger(bytes)||bytes<0){bytes=0;await pipeline(fs.createReadStream(path.join(root,m.name)),zlib.createGzip({level:1}),new Writable({write(b,_e,done){bytes+=b.length;done();}}));}entries[key]=bytes;storedBytes+=bytes;logicalBytes+=m.bytes;}
 if(cacheFile){fs.mkdirSync(path.dirname(cacheFile),{recursive:true});fs.writeFileSync(cacheFile,JSON.stringify({version:1,node:process.versions.node,entries}),{mode:0o600});}
 return {format,logicalBytes,storedBytes};
}
export async function backupCompressed(source,destination){
 if(fs.existsSync(destination))throw Error('Backup target must not exist');
 const relative=path.relative(source,destination);if(!relative||!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative))throw Error('Overlapping backup paths');
 const before=inventory(source);fs.mkdirSync(destination,{recursive:true});const records=[];
 for(let i=0;i<before.length;i++){const entry=before[i],stored=String(i).padStart(8,'0')+'.gz',target=path.join(destination,stored);
  await pipeline(fs.createReadStream(path.join(source,entry.name)),zlib.createGzip({level:1}),fs.createWriteStream(target,{flags:'wx',mode:0o600}));
  const fd=fs.openSync(target,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
  records.push({...entry,stored,storedBytes:fs.statSync(target).size,storedSha256:fileHash(target)});
 }
 if(JSON.stringify(inventory(source))!==JSON.stringify(before))throw Error('Source changed during compressed backup');
 return {dataRecords:before,dataStorage:{format,records}};
}
function validateRecords(storage,expected){
 if(storage?.format!==format||!Array.isArray(storage.records)||storage.records.length>100000||!Array.isArray(expected))throw Error('Invalid compressed manifest');
 const names=new Set(),stored=new Set();for(const e of storage.records){if(!e||typeof e.name!=='string'||!e.name||e.name.includes('\\')||/[:\x00-\x1f]/u.test(e.name)||e.name.split('/').some(x=>!x||x==='.'||x==='..')||path.isAbsolute(e.name)||names.has(e.name.toLowerCase())||!/^\d{8}\.gz$/.test(e.stored)||stored.has(e.stored)||!Number.isSafeInteger(e.bytes)||e.bytes<0||!Number.isSafeInteger(e.storedBytes)||e.storedBytes<0||!/^[a-f0-9]{64}$/.test(e.sha256)||!/^[a-f0-9]{64}$/.test(e.storedSha256))throw Error('Unsafe compressed record');names.add(e.name.toLowerCase());stored.add(e.stored);}
 if(JSON.stringify(storage.records.map(({name,bytes,sha256})=>({name,bytes,sha256})))!==JSON.stringify(expected))throw Error('Logical manifest does not match stored records');
 return storage.records;
}
export async function verifyCompressed(directory,storage,expected){
 if(fs.lstatSync(directory).isSymbolicLink())throw Error('Backup directory is a link');
 for(const r of validateRecords(storage,expected)){
  const file=path.join(directory,r.stored);if(fs.lstatSync(file).isSymbolicLink()||fs.statSync(file).size!==r.storedBytes||fileHash(file)!==r.storedSha256)throw Error('Compressed file checksum mismatch');
  let bytes=0;const hash=crypto.createHash('sha256');await pipeline(fs.createReadStream(file),zlib.createGunzip(),new Writable({write(b,_e,done){bytes+=b.length;if(bytes>r.bytes)return done(Error('Decompression exceeds declared size'));hash.update(b);done();}}));
  if(bytes!==r.bytes||hash.digest('hex')!==r.sha256)throw Error('Reconstructed content checksum mismatch');
 }
 return {verified:true,format,files:storage.records.length,scope:'every-uncompressed-byte-including-sqlite-and-wal'};
}
export async function restoreCompressed(directory,storage,expected,destination){
 if(fs.existsSync(destination))throw Error('Restore requires a new destination; existing data is never overwritten');
 const r=path.relative(directory,destination);if(!r||!r.startsWith('..'+path.sep)&&r!=='..'&&!path.isAbsolute(r))throw Error('Restore paths overlap');
 await verifyCompressed(directory,storage,expected);fs.mkdirSync(destination,{recursive:true});
 for(const e of storage.records){const target=path.join(destination,e.name);fs.mkdirSync(path.dirname(target),{recursive:true});await pipeline(fs.createReadStream(path.join(directory,e.stored)),zlib.createGunzip(),fs.createWriteStream(target,{flags:'wx',mode:0o600}));const fd=fs.openSync(target,'r+');try{fs.fsyncSync(fd);}finally{fs.closeSync(fd);}if(fileHash(target)!==e.sha256)throw Error('Restored file checksum mismatch');}
 return {restored:true,files:storage.records.length};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [command,first,second]=process.argv.slice(2);let result;
 if(command==='estimate')result=await estimateCompressed(first,second);
 else if(command==='backup')result=await backupCompressed(first,second);
 else if(command==='verify'||command==='restore'){const m=JSON.parse(fs.readFileSync(path.join(first,'manifest.json'),'utf8'));result=command==='verify'?await verifyCompressed(path.join(first,'data-gzip'),m.dataStorage,m.dataRecords):await restoreCompressed(path.join(first,'data-gzip'),m.dataStorage,m.dataRecords,second);}
 else throw Error('Use estimate SOURCE CACHE, backup SOURCE NEW-DIR, verify BACKUP, or restore BACKUP NEW-DATA-DIR');
 console.log(JSON.stringify(result));
}
