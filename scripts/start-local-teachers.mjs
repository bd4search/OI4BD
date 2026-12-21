import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {spawn} from 'node:child_process';
const project=fileURLToPath(new URL('../',import.meta.url)),workspace=path.resolve(project,'../../..');
const root=path.join(workspace,'.local-runtime','teachers'),exe=path.join(root,'ollama-v0.40.11','ollama.exe');
if(!fs.existsSync(exe))throw new Error('Verified portable Ollama runtime has not been installed');
try{const r=await fetch('http://127.0.0.1:11435/api/version',{signal:AbortSignal.timeout(2000)});
 if(r.ok){console.log('Local teacher runtime already responds; no new process started.');process.exit(0);}}
catch{/* No listener; start the private local-only service. */}
fs.mkdirSync(path.join(root,'models'),{recursive:true});
const out=fs.openSync(path.join(root,'ollama.stdout.log'),'a'),err=fs.openSync(path.join(root,'ollama.stderr.log'),'a');
const child=spawn(exe,['serve'],{cwd:root,windowsHide:true,detached:true,stdio:['ignore',out,err],
 env:{...process.env,OLLAMA_HOST:'127.0.0.1:11435',OLLAMA_MODELS:path.join(root,'models'),OLLAMA_NO_CLOUD:'1',
 OLLAMA_MAX_LOADED_MODELS:'1',OLLAMA_NUM_PARALLEL:'1',OLLAMA_MAX_QUEUE:'4',OLLAMA_CONTEXT_LENGTH:'2048',OLLAMA_KEEP_ALIVE:'0'}});
child.once('error',()=>{console.error('Local teacher runtime failed to launch');process.exitCode=1;});child.unref();fs.closeSync(out);fs.closeSync(err);
let ready=false;
for(let i=0;i<30;i++){try{const r=await fetch('http://127.0.0.1:11435/api/version',{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}
 await new Promise(r=>setTimeout(r,500));}
if(!ready)throw new Error('Runtime startup not confirmed; inspect private teacher runtime logs');
console.log('Local-only teacher runtime ready on 127.0.0.1:11435. Cloud disabled; one model loaded at a time.');
