import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const mode=process.argv[2];
if(mode==='write-audio'||mode==='read-audio'){
 const {PersonBrainSessionEngine}=await import('../PersonBrainSessionEngine');
 const {runAlignedEar}=await import('../runAlignedEar');
 const registry=new PersonBrainSessionEngine(),owner=registry.get('audio-restart-owner');
 const tone=(frequency:number)=>Float32Array.from({length:16000},(_,i)=>.2*Math.sin(2*Math.PI*frequency*i/16000));
 const hear=async(frequency:number)=>{
  const samples=tone(frequency),hash=createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex');
  return owner.cognitive.processAudioAligned(samples,hash,undefined,runAlignedEar);
 };
 const observe=()=>({membranes:owner.brain.getNeocortex().exportMembraneCheckpoint(),
  ear:owner.cognitive.exportState().organicEar,conversation:owner.cognitive.exportState().audioConversation,
  perception:owner.cognitive.exportState().audioPerception});
 const expectedFile=path.join(process.env.NW_DATA_DIR!,'expected-audio.json');
 if(mode==='write-audio'){
  registry.get('audio-other-owner');await hear(220);assert.equal(registry.savePerson('audio-restart-owner'),true);
  const saved=observe();await hear(660);const continued=observe();
  fs.writeFileSync(expectedFile,JSON.stringify({saved,continued}));
 }else{
  const expected=JSON.parse(fs.readFileSync(expectedFile,'utf8'));
  assert.deepEqual(observe(),expected.saved);
  assert.equal(registry.get('audio-other-owner').cognitive.exportState().organicEar,undefined);
  const result=await hear(660);assert.deepEqual(observe(),expected.continued);
  assert.equal(result.earBrainConnection.selectedClockAligned,true);
  assert.equal(result.dialogue.transcriptionPerformed,false);
  assert.equal(owner.cognitive.exportState().organicEar!.sampleCount,32000);
  assert.ok(result.earBrainConnection.cells.every(c=>Math.abs(c.afterTimeMs-c.beforeTimeMs-1000)<1e-5));
 }
}else{
 test('persisted account ear/nerve/routing/membranes produce the same next upload after fresh-process restart',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'oi-audio-worker-restart-'));
  const project=fileURLToPath(new URL('../../../',import.meta.url)),script=fileURLToPath(import.meta.url);
  const run=(childMode:string)=>execFileSync(process.execPath,['--import','./node_modules/tsx/dist/loader.mjs',script,childMode],{
   cwd:project,env:{...process.env,NW_DATA_DIR:dir},windowsHide:true,timeout:60000,stdio:['ignore','pipe','pipe']});
  try{run('write-audio');run('read-audio');}
  finally{
   const resolved=path.resolve(dir),base=path.resolve(os.tmpdir())+path.sep;
   if(!resolved.startsWith(base)||!path.basename(resolved).startsWith('oi-audio-worker-restart-'))throw new Error('Unsafe fixture cleanup');
   fs.rmSync(resolved,{recursive:true,force:true});
  }
 });
}
