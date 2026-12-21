import assert from 'node:assert/strict';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChatAudioUpload} from '../../components/ChatAudioUpload';
import {BrainDialogue} from '../../components/BrainDialogue';
import {MobileDevTools} from '../../components/MobileDevTools';
import {uploadChatAudio} from '../../utils/chatAudioClient';
import {safeAudioDebugReport} from '../../utils/audioDebugReport';
import {DevLoggerService} from '../../utils/devLogger';
const file=new File([new Uint8Array([1,2,3])],'PRIVATE_FILE.wav');
const decoded={samples:new Float32Array(16000),pcm:new Uint8Array(64000),metadata:{originalDurationSeconds:1,analyzedSeconds:1,originalChannels:1,selectedChannel:0,sampleRate:16000,selection:'first-20-seconds-max-energy-channel',completeFileAnalyzed:true}};
test('chat audio posts immediately through client without enrollment or filename headers',async()=>{
 let requests=0;
 const report=await uploadChatAudio(file,new AbortController().signal,{decode:async()=>decoded,fetch:async(url,init)=>{
  requests++;assert.equal(url,'/api/brain/audio');assert.equal(init?.method,'POST');assert.equal(init?.credentials,'same-origin');
  assert.deepEqual(init?.headers,{'Content-Type':'application/octet-stream'});assert.equal(init?.body,decoded.pcm);
  return new Response(JSON.stringify({persisted:true,report:{dialogue:{schema:'oi.audio-dialogue.v1',textReply:'অডিও পেয়েছি।'}}}),{status:200});
 }});
 assert.equal(requests,1);assert.equal(report.persisted,true);assert.equal(report.metadata.analyzedSeconds,1);
});
test('cancelled decoding never starts upload and unsuccessful saves never yield a reply',async()=>{
 const cancelled=new AbortController();cancelled.abort();let requests=0;
 await assert.rejects(()=>uploadChatAudio(file,cancelled.signal,{decode:async()=>decoded,fetch:async()=>{requests++;return new Response();}}));assert.equal(requests,0);
 await assert.rejects(()=>uploadChatAudio(file,new AbortController().signal,{decode:async()=>decoded,fetch:async()=>new Response(JSON.stringify({persisted:false}),{status:422})}));
});
test('audio debug allowlist retains model metrics but not raw audio, text, identity or descriptor vectors',()=>{
 const diagnostic=safeAudioDebugReport({name:'PRIVATE_FILE',pcm:'PRIVATE_PCM',features:{seconds:1,frames:30,silence:false,vector:['PRIVATE_VECTOR']},
  dialogue:{textReply:'PRIVATE_REPLY'},earBrainConnection:{connected:true,frames:32,cellSimulationMs:6.4,cells:[{id:'Sensory_A1',beforeMv:-65,afterMv:-64,beforeAtp:10000,afterAtp:9999,secret:'PRIVATE_SECRET'}]}});
 assert.equal(diagnostic.ear.cells[0].beforeMv,-65);assert.equal(diagnostic.ear.connected,true);
 for(const marker of ['PRIVATE_FILE','PRIVATE_PCM','PRIVATE_VECTOR','PRIVATE_REPLY','PRIVATE_SECRET'])assert.ok(!JSON.stringify(diagnostic).includes(marker));
 assert.equal(safeAudioDebugReport({features:{seconds:Infinity},earBrainConnection:{cellSimulationMs:1e10}}).seconds,null);
});
test('DevConsole audio history is bounded, detached, shareable and clearable',()=>{
 const logger=new DevLoggerService(false);
 for(let i=0;i<12;i++)logger.recordAudioDiagnostic({persisted:true,features:{seconds:1},secret:'PRIVATE_SECRET'});
 const report=JSON.parse(logger.exportShareReport());assert.equal(report.audioDiagnostics.length,10);assert.equal(report.audioDiagnosticBuffer.dropped,2);
 assert.ok(!JSON.stringify(report).includes('PRIVATE_SECRET'));
 const copy=logger.getAudioDiagnostics();copy[0].persisted=false;assert.equal(logger.getAudioDiagnostics()[0].persisted,true);
 logger.clearLogs();assert.equal(logger.getAudioDiagnostics().length,0);
});
test('normal chat has no developer tests or learning controls; DevConsole retains them',()=>{
 const chat=renderToStaticMarkup(<BrainDialogue/>),upload=renderToStaticMarkup(<ChatAudioUpload file={file} onResult={()=>{}}/>);
 for(const text of ['অডিও reference label','ভাষার weights শেখা / পর্যালোচনা','বিস্তারিত রিপোর্ট','অডিওর ফল ও সীমা'])assert.ok(!chat.includes(text));
 for(const text of ['select','textarea','button','পরীক্ষা করুন'])assert.ok(!upload.includes(text));
 assert.ok(upload.includes('অডিও প্রক্রিয়াকরণ হচ্ছে'));
 const consoleHtml=renderToStaticMarkup(<MobileDevTools isEmbeddedTab/>);
 for(const text of ['অডিও debugging','অডিও DevConsole রিপোর্ট','ভাষার weights শেখা / পর্যালোচনা'])assert.ok(consoleHtml.includes(text));
});
