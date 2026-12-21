import assert from 'node:assert/strict';
import {test} from 'node:test';
import {runControllerRecording} from '../runControllerRecording';
test('two-second changing recording keeps ONE controller and aligned owner clocks through every chunk',async()=>{
 const samples=Float32Array.from({length:32017},(_,i)=>i<16000?.2*Math.sin(2*Math.PI*220*i/16000):.3*Math.sin(2*Math.PI*660*i/16000));
 let previous=0,nextLog=8000,callbacks=0;const start=performance.now();
 const result=await runControllerRecording(samples,{timeoutMs:180000,onProgress:p=>{
  assert.ok(p.processedSamples>previous);previous=p.processedSamples;callbacks++;
  assert.ok(p.clocksAligned);assert.ok(Math.abs(p.controllerTimeMs-p.audioElapsedMs)<1e-6);
  if(previous>=nextLog){process.stdout.write(`long recording: ${previous}/${samples.length} samples\n`);nextLog+=8000;}
 }});
 assert.equal(previous,samples.length);assert.equal(callbacks,63);assert.equal(result.chunks,63);
 assert.equal(result.controllerSteps,2002);
 for(const time of Object.values(result.afterClocks.clocksMs))assert.ok(Math.abs(time-samples.length/16)<1e-6);
 assert.equal(result.liveAccountModified,false);assert.equal(result.transcriptionPerformed,false);
 assert.equal(result.allOwnerCheckpointAvailable,false);assert.equal(result.wallClockRealtimeValidated,false);
 assert.ok(result.requestedCurrentIntegralNaMs>0);
 process.stdout.write(`long recording measured wall ms: ${performance.now()-start}\n`);
});
