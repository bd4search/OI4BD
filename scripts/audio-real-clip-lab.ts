import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {LocalAudioPerception} from '../src/biophysics/LocalAudioPerception';
const args=process.argv.slice(2),get=(key:string)=>args[args.indexOf(key)+1];
const sourceFiles={song:path.resolve(get('--song')),voice:path.resolve(get('--voice'))};
const reportPath=path.resolve(get('--output'));
if(fs.existsSync(reportPath))throw new Error('Refusing to overwrite a prior audio report');
for(const file of Object.values(sourceFiles))if(fs.statSync(file).size>8*1024**2)throw new Error('Encoded fixture exceeds 8 MiB');
const js=(await build({entryPoints:[fileURLToPath(new URL('./audio-real-clip-lab-client.ts',import.meta.url))],bundle:true,write:false,format:'esm',platform:'browser'})).outputFiles[0].text;
const engine=new LocalAudioPerception(),cases:any[]=[],seen=new Set<string>(),metadata:Record<string,unknown>={};
const fileHashes=Object.fromEntries(Object.entries(sourceFiles).map(([label,file])=>[label,crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')]));
let base='';
const server=http.createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url!,base).pathname;
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; connect-src 'self'; media-src 'self'; object-src 'none'; frame-ancestors 'none'");
  if(req.method==='GET'&&pathname==='/'){
   res.setHeader('Content-Type','text/html; charset=utf-8');return res.end('<!doctype html><html lang="en"><meta charset="utf-8"><title>Local audio fixture test</title><h1>Two user-provided audio recordings</h1><p>Local decoder and acoustic reference test only. No cloud, transcription or universal song recognition.</p><button>Run local audio test</button><pre>Ready. No audio has been decoded yet.</pre><script type="module" src="/lab.js"></script></html>');
  }
  if(req.method==='GET'&&pathname==='/lab.js'){res.setHeader('Content-Type','text/javascript');return res.end(js);}
  if(req.headers['x-oi-lab']!=='1'||req.headers['sec-fetch-site']!=='same-origin') {res.statusCode=403;return res.end('Same-origin lab only');}
  if(req.method==='GET'&&(pathname==='/fixture/song'||pathname==='/fixture/voice')){
   const label=pathname.split('/').at(-1) as keyof typeof sourceFiles;
   res.setHeader('Content-Type',label==='song'?'audio/mpeg':'audio/wav');return fs.createReadStream(sourceFiles[label]).pipe(res);
  }
  if(req.method==='POST'&&pathname==='/segment'){
   const info=JSON.parse(String(req.headers['x-audio-case']??''));
   if(!['song','voice'].includes(info.label)||!['train','test-a','test-b'].includes(info.phase)||seen.has(info.label+info.phase))throw new Error('Invalid/duplicate case');
   const chunks:Buffer[]=[];let size=0;
   for await(const chunk of req){size+=chunk.length;if(size>16000*20*4)throw new Error('PCM exceeds limit');chunks.push(chunk);}
   const bytes=Buffer.concat(chunks);if(bytes.length%4)throw new Error('Unaligned PCM');
   const samples=new Float32Array(bytes.length/4);samples.forEach((_,i)=>samples[i]=bytes.readFloatLE(i*4));
   const sha=crypto.createHash('sha256').update(bytes).digest('hex');
   const report=engine.process(samples,sha,info.phase==='train'?info.label:undefined);
   seen.add(info.label+info.phase);metadata[info.label]=info.metadata;
   cases.push({label:info.label,phase:info.phase,start:info.start,end:info.end,pcmSha256:sha,features:report.features,
    comparison:report.comparison,referenceStatus:report.referenceStatus,auditory:report.auditory});
   res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true}));
  }
  if(req.method==='POST'&&pathname==='/finish'){
   if(cases.length<4)throw new Error('Not enough waveform cases completed');
   const tests=cases.filter(c=>c.phase!=='train');
   const report={schema:'oi.two-recording-audio-probe.v1',verifiedAt:new Date().toISOString(),fileHashes,metadata,
    trainingLabels:'explicit-user-confirmed-song-and-voice',decoder:'browser-local-OfflineAudioContext-16khz',cases,
    evaluated:tests.length,matchingReferenceLabels:tests.filter(c=>c.comparison.label===c.label).length,
    uncertain:tests.filter(c=>c.comparison.label===null).length,
    sourceRecordings:2,sourceDisjointEvaluation:false,temporalHoldoutOnly:true,thresholdsFrozenBeforeDecoding:true,
    storedRawPcm:false,productionAccountChanged:false,externalAudioServices:false,generalSongRecognitionValidated:false,
    transcriptionPerformed:false,lyricsUnderstood:false,humanEquivalenceValidated:false};
   fs.mkdirSync(path.dirname(reportPath),{recursive:true});fs.writeFileSync(reportPath,JSON.stringify(report,null,2),{flag:'wx'});
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify(report));
   console.log(JSON.stringify({reportPath,evaluated:report.evaluated,matchingReferenceLabels:report.matchingReferenceLabels,uncertain:report.uncertain}));
   setTimeout(()=>server.close(),15000).unref();return;
  }
  res.statusCode=404;res.end('Not found');
 }catch{res.statusCode=400;res.end('Audio lab request failed; no report claimed.');}
});
server.listen(0,'127.0.0.1',()=>{const port=(server.address() as any).port;base='http://127.0.0.1:'+port;console.log('Local audio lab: '+base);});
