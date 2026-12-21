import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runControllerRecording} from '../runControllerRecording';
import {OrganicBrain} from '../OrganicBrain';
const tone=(n=16000)=>Float32Array.from({length:n},(_,i)=>.4*Math.sin(2*Math.PI*440*i/16000));

test('one recording crosses the old 100 ms experiment cap on ONE actual controller with fractional tail and responsive host',async()=>{
 const samples=tone(16017),live=new OrganicBrain(),before=live.exportCorticalMembraneCheckpoint();
 let responsive=false,previous=0,progressCalls=0,nextLog=4000;
 const timer=setTimeout(()=>{responsive=true;},10);
 try{
  const result=await runControllerRecording(samples,{timeoutMs:180000,onProgress:p=>{
   assert.ok(p.processedSamples>previous);previous=p.processedSamples;progressCalls++;
   assert.ok(Math.abs(p.bodyTimeMs-p.audioElapsedMs)<1e-6);
   if(p.processedSamples>=nextLog){process.stdout.write(`controller recording: ${p.processedSamples}/${p.totalSamples} samples\n`);nextLog+=4000;}
  }});
  assert.equal(responsive,true);assert.equal(previous,16017);assert.equal(progressCalls,32);
  assert.equal(result.chunks,32);assert.equal(result.controllerSteps,1002);
  assert.ok(result.requestedCurrentIntegralNaMs>0);
  assert.ok(Math.abs(result.afterBody.timeMs-16017/16)<1e-6);
  for(const t of Object.values(result.afterClocks.clocksMs))assert.ok(Math.abs(t-16017/16)<1e-6);
  assert.equal(result.allOwnerCheckpointAvailable,false);assert.equal(result.transcriptionPerformed,false);
  assert.equal(result.meaningUnderstood,false);assert.equal(result.liveAccountModified,false);
  assert.deepEqual(live.exportCorticalMembraneCheckpoint(),before);
 }finally{clearTimeout(timer);}
});

test('cancelling after progress stops disposable processing without mutating a live brain',async()=>{
 const abort=new AbortController(),live=new OrganicBrain(),before=live.exportCorticalMembraneCheckpoint();let progress=false;
 await assert.rejects(()=>runControllerRecording(tone(),{signal:abort.signal,onProgress:()=>{progress=true;abort.abort();}}),/aborted/);
 assert.equal(progress,true);assert.deepEqual(live.exportCorticalMembraneCheckpoint(),before);
});

test('pre-abort, deadline and invalid recording are rejected',async()=>{
 const abort=new AbortController();abort.abort();
 await assert.rejects(()=>runControllerRecording(tone(),{signal:abort.signal}),/aborted/);
 await assert.rejects(()=>runControllerRecording(tone(),{timeoutMs:1}),/timeout/);
 await assert.rejects(()=>runControllerRecording(new Float32Array(320001)));
 await assert.rejects(()=>runControllerRecording(tone(),{timeoutMs:Infinity}));
});

test('callback failure terminates the experiment instead of leaving an unobserved worker',async()=>{
 await assert.rejects(()=>runControllerRecording(tone(),{onProgress:()=>{throw new Error('observer failed');}}),/callback failed/);
});
