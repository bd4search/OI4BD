import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {OrganicBrain} from '../OrganicBrain';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';
import {alignedEarTask,type AlignedEarInput} from '../alignedEarTask';
import {validateAlignedEarInput,validateAlignedEarOutput} from '../AlignedEarBoundary';
import {runAlignedEar} from '../runAlignedEar';
const samples=Float32Array.from({length:16000},(_,i)=>.2*Math.sin(2*Math.PI*440*i/16000));
const hash=createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex');
function input():AlignedEarInput{return {samples:samples.slice(),membranes:new OrganicBrain().getNeocortex().exportMembraneCheckpoint()};}

test('boundary accepts authentic result but rejects unrelated state, identities, clocks and false semantic claims',()=>{
 const source=input(),before=structuredClone(source),valid=alignedEarTask(source);
 validateAlignedEarInput(source);validateAlignedEarOutput(source,valid);assert.deepEqual(source,before);
 const mutations:Array<(r:typeof valid)=>void>=[
  r=>{r.membranes.neurons[2].checkpoint.runtime.Vm+=.01;},
  r=>{(r.membranes.astrocyte as any).extra=true;},
  r=>{r.membranes.neurons.reverse();},
  r=>{r.membranes.neurons[0].checkpoint.runtime.timeMs+=1;},
  r=>{r.report.cells[0].afterMv+=1;},
  r=>{r.report.cells[1].id=r.report.cells[0].id;},
  r=>{r.report.semanticFrames![0][0]=NaN;},
  r=>{r.report.semanticFrames!.pop();},
  r=>{(r.report as any).meaningUnderstood=true;},
  r=>{r.ear.sampleCount+=1;},
 ];
 for(const mutate of mutations){const bad=structuredClone(valid);mutate(bad);assert.throws(()=>validateAlignedEarOutput(source,bad));}
 assert.deepEqual(source,before);
});

test('live cognitive path rejects an otherwise valid unrelated-owner mutation and restores every selected owner',async()=>{
 const brain=new OrganicBrain(),cognitive=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain));
 const before=cognitive.exportState(),membranes=brain.getNeocortex().exportMembraneCheckpoint();
 await assert.rejects(()=>cognitive.processAudioAligned(samples,hash,undefined,async source=>{
  const result=alignedEarTask(source);result.membranes.neurons[2].checkpoint.runtime.Vm+=.01;return result;
 }));
 assert.deepEqual(cognitive.exportState(),before);assert.deepEqual(brain.getNeocortex().exportMembraneCheckpoint(),membranes);
});

test('worker rejects invalid deadline/PCM/owner before dispatch and catches abort during validation',async()=>{
 const source=input(),before=structuredClone(source);
 for(const timeout of [0,-1,NaN,Infinity,1800001])await assert.rejects(()=>runAlignedEar(source,undefined,timeout),/timeout/);
 await assert.rejects(()=>runAlignedEar({...source,samples:new Float32Array(1)}));
 const bad=structuredClone(source);bad.membranes.neurons[0].checkpoint.runtime.Vm=NaN;
 await assert.rejects(()=>runAlignedEar(bad));
 const c=new AbortController();
 const raced={samples:source.samples,get membranes(){c.abort();return source.membranes;}};
 await assert.rejects(()=>runAlignedEar(raced,c.signal),/aborted/);
 assert.deepEqual(source,before);
});

test('real worker deadline and post-dispatch abort leave source owners unchanged',async()=>{
 const source=input(),before=structuredClone(source),c=new AbortController();
 await assert.rejects(()=>runAlignedEar(source,undefined,1),/timeout/);
 const task=runAlignedEar(source,c.signal);c.abort();await assert.rejects(()=>task,/aborted/);
 assert.deepEqual(source,before);
});

test('caller-owned PCM mutation while awaiting cannot change committed acoustic evidence',async()=>{
 const brain=new OrganicBrain(),cognitive=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain)),pcm=samples.slice();
 const report=await cognitive.processAudioAligned(pcm,hash,undefined,async source=>{
  const out=alignedEarTask(source);pcm.fill(0);source.samples.fill(0);return out;
 });
 assert.ok(pcm.every(x=>x===0));assert.equal(report.features.silence,false);
 assert.ok(report.features.rms>0);assert.equal(report.earBrainConnection.audioSeconds,1);
});
