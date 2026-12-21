import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import {fork} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const project=fileURLToPath(new URL('../',import.meta.url));
const data=fs.mkdtempSync(path.join(os.tmpdir(),'oi-audio-chat-ui-'));
const probe=net.createServer();await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve));const port=probe.address().port;
await new Promise(resolve=>probe.close(resolve));
// Test-only account, isolated from all real credentials and user memories.
const child=fork(path.join(project,'server.ts'),[],{cwd:project,windowsHide:true,
 execArgv:['--import',pathToFileURL(path.join(project,'node_modules/tsx/dist/loader.mjs')).href],
 env:{...process.env,NODE_ENV:'production',PORT:String(port),NW_DATA_DIR:data,NW_INTEGRATION_LOOPBACK_ONLY:'1',
  OI_FOUNDER_USERNAME:'audio_ui_fixture',OI_FOUNDER_PASSWORD:'audio-ui-fixture-20261021-only',NEWWORLD_ORGANIC_BRAIN_HMAC_KEY:''},
 stdio:['ignore','ignore','ignore','ipc']});
for(let i=0;i<200;i++){
 if(child.exitCode!==null)throw new Error('Fixture server exited');
 try{if((await fetch(`http://127.0.0.1:${port}/api/auth/me`)).ok)break;}catch{}
 if(i===199)throw new Error('Fixture not ready');await new Promise(resolve=>setTimeout(resolve,100));
}
const staged=path.resolve(project,'outputs',process.env.OI_UI_FIXTURE_BUILD??'audio-chat-build-20261021-v1');
if(!staged.startsWith(path.join(project,'outputs')+path.sep))throw new Error('Fixture build must be inside project outputs');
const front=http.createServer((req,res)=>{
 if(req.url?.startsWith('/api/')){
  const upstream=http.request({host:'127.0.0.1',port,path:req.url,method:req.method,headers:req.headers},reply=>{
   res.writeHead(reply.statusCode??502,reply.headers);reply.pipe(res);
  });upstream.on('error',()=>{res.statusCode=502;res.end();});req.pipe(upstream);return;
 }
 const pathname=new URL(req.url??'/','http://localhost').pathname;
 const target=pathname.startsWith('/assets/')?path.resolve(staged,'.'+pathname):path.join(staged,'index.html');
 if(!target.startsWith(staged+path.sep)||!fs.existsSync(target)){res.statusCode=404;res.end();return;}
 res.setHeader('Content-Type',target.endsWith('.js')?'text/javascript':target.endsWith('.css')?'text/css':'text/html; charset=utf-8');
 fs.createReadStream(target).pipe(res);
});
await new Promise(resolve=>front.listen(0,'127.0.0.1',resolve));
console.log(JSON.stringify({url:`http://127.0.0.1:${front.address().port}/`,dataScope:'isolated-temporary-fixture-not-production',stop:'send stop on stdin'}));
process.stdin.setEncoding('utf8');process.stdin.on('data',text=>{if(text.trim()==='stop'&&child.connected)child.send('oi:shutdown');});
child.once('exit',code=>{front.close();console.log(JSON.stringify({fixtureExitCode:code}));process.exit(code??1);});
