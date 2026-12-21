import assert from 'node:assert/strict';import {test} from 'node:test';
import {uploadChatAudio} from '../../utils/chatAudioClient';
import {safeAudioFailure,AudioPipelineFailure} from '../../utils/audioPipelineFailure';
import {safeTestEvent} from '../../utils/testDiagnostics';
import {DevLoggerService} from '../../utils/devLogger';
import {decodePcmWav} from '../../utils/decodePcmWav';
import {decodeAudioForAnalysis} from '../../utils/audioDecodeClient';
import {encodeDemoWav} from '../../../scripts/speechWav';
const file=new File([new Uint8Array([1,2,3])],'PRIVATE.wav');
const decoded={samples:new Float32Array(16000),pcm:new Uint8Array(64000),metadata:{originalDurationSeconds:1,analyzedSeconds:1,originalChannels:1,selectedChannel:0,sampleRate:16000,selection:'first-20-seconds-max-energy-channel',completeFileAnalyzed:true}};
const check=(stage:string,code:string,status:number|null=null)=>(error:unknown)=>{
 assert.ok(error instanceof AudioPipelineFailure);assert.deepEqual(safeAudioFailure(error),{stage,code,httpStatus:status});return true;
};
test('audio transport preserves the native browser global receiver rather than the dependency object',async()=>{
 let called=0;
 const brandedFetch=async function(this:unknown,_input:RequestInfo|URL,_init?:RequestInit){
  if(this!==globalThis)throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
  called++;return new Response(JSON.stringify({persisted:true,report:{dialogue:{schema:'oi.audio-dialogue.v1',textReply:'অডিও পেয়েছি।'}}}));
 };
 const report=await uploadChatAudio(file,new AbortController().signal,{decode:async()=>decoded,fetch:brandedFetch});
 assert.equal(called,1);assert.equal(report.persisted,true);
});
test('default dependency path also preserves the global receiver with real PCM decoding',async()=>{
 const original=globalThis.fetch;let called=0;
 try{
  globalThis.fetch=async function(this:unknown,_input:RequestInfo|URL,_init?:RequestInit){
   if(this!==globalThis)throw new TypeError('Illegal invocation');called++;
   return new Response(JSON.stringify({persisted:true,report:{dialogue:{schema:'oi.audio-dialogue.v1',textReply:'অডিও পেয়েছি।'}}}));
  };
  const wav=encodeDemoWav(new Float32Array(24000)).wav;
  const report=await uploadChatAudio(new File([Uint8Array.from(wav)],'PRIVATE.wav'),new AbortController().signal);
  assert.equal(called,1);assert.equal(report.metadata.analyzedSeconds,1);
 }finally{globalThis.fetch=original;}
});
test('known illegal-invocation exception gets a static code without exporting its message',async()=>{
 await assert.rejects(()=>uploadChatAudio(file,new AbortController().signal,{decode:async()=>decoded,fetch:async()=>{throw new TypeError('Illegal invocation PRIVATE');}}),check('transport','fetch-invocation-failed'));
});
test('audio failure identifies decode, transport, HTTP, response and save phases without raw details',async()=>{
 const signal=new AbortController().signal;
 await assert.rejects(()=>uploadChatAudio(file,signal,{decode:async()=>{throw new Error('PRIVATE DECODE');},fetch:async()=>{throw new Error('should not fetch');}}),check('decode','decode-failed'));
 await assert.rejects(()=>uploadChatAudio(file,signal,{decode:async()=>decoded,fetch:async()=>{throw new Error('PRIVATE NETWORK');}}),check('transport','network-failed'));
 for(const status of [401,403,422,503])await assert.rejects(()=>uploadChatAudio(file,signal,{decode:async()=>decoded,fetch:async()=>new Response('PRIVATE HTML',{status})}),check('http',status===401?'authentication-required':status===403?'forbidden':'http-failed',status));
 await assert.rejects(()=>uploadChatAudio(file,signal,{decode:async()=>decoded,fetch:async()=>new Response('PRIVATE HTML',{status:200})}),check('response','invalid-response',200));
 await assert.rejects(()=>uploadChatAudio(file,signal,{decode:async()=>decoded,fetch:async()=>new Response('{"persisted":false}') }),check('persistence','save-unconfirmed',200));
});
test('cancellation never becomes an invented success and has a fixed diagnostic code',async()=>{
 const c=new AbortController();let fetched=false;
 await assert.rejects(()=>uploadChatAudio(file,c.signal,{decode:async()=>{c.abort();return decoded;},fetch:async()=>{fetched=true;return new Response();}}),check('cancelled','aborted'));assert.equal(fetched,false);
});
test('failure export is share-safe, stable under re-sanitization, and includes audio start',()=>{
 const e=safeTestEvent({kind:'client-error',audioFailure:{stage:'decode',code:'decode-failed',httpStatus:null,stack:'PRIVATE',filename:'PRIVATE',transcript:'PRIVATE'}});
 assert.deepEqual(safeTestEvent(e),e);assert.ok(!JSON.stringify(e).includes('PRIVATE'));
 const logger=new DevLoggerService(false);logger.recordTestEvent({kind:'audio-start'});logger.recordTestEvent(e);
 const r=JSON.parse(logger.exportShareReport());assert.equal(r.events[0].kind,'audio-start');assert.equal(r.events[1].audioFailure.code,'decode-failed');
 assert.equal(safeAudioFailure({stage:'PRIVATE',code:'PRIVATE',httpStatus:999}).stage,null);
});
test('own WAV reader preserves duration and warns on malformed byte-rate without editing input',()=>{
 const wav=encodeDemoWav(Float32Array.from({length:24000},(_,i)=>.2*Math.sin(2*Math.PI*400*i/24000))).wav;
 wav.writeUInt32LE(96000,28);const bytes=Uint8Array.from(wav).buffer,before=bytes.slice(0),r=decodePcmWav(bytes);
 assert.equal(r.samples.length,16000);assert.equal(r.metadata.byteRateWarning,true);assert.equal(r.metadata.originalDurationSeconds,1);assert.deepEqual(bytes,before);
 assert.throws(()=>decodePcmWav(bytes.slice(0,100)));const bad=bytes.slice(0);new DataView(bad).setUint16(34,24,true);assert.throws(()=>decodePcmWav(bad));
});
test('PCM fallback works without browser codec; random MP3 bytes are not treated as speech',async()=>{
 const old=globalThis.OfflineAudioContext;
 try{
  Object.defineProperty(globalThis,'OfflineAudioContext',{configurable:true,value:undefined});
  const wav=encodeDemoWav(new Float32Array(24000)).wav,r=await decodeAudioForAnalysis(Uint8Array.from(wav).buffer);
  assert.equal(r.metadata.decoder,'own-pcm16-wav-fallback');assert.ok(r.samples.every(x=>x===0));
  await assert.rejects(()=>decodeAudioForAnalysis(new Uint8Array([1,2,3,4]).buffer));
 }finally{Object.defineProperty(globalThis,'OfflineAudioContext',{configurable:true,value:old});}
});
