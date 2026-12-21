import assert from 'node:assert/strict';
import {test} from 'node:test';
import {spawn} from 'node:child_process';
import {ReplayableBrainSession} from '../ReplayableBrainSession';
import {CognitiveWorkspaceEngine} from '../CognitiveWorkspaceEngine';
import {saveControllerReplay,loadControllerReplay} from '../ControllerReplayStore';
import {mkdtempSync,unlinkSync,rmdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

function populated(){
 const s=new ReplayableBrainSession(1234);s.step(.1,[['Sensory_A1',.2]]);s.reward(.2);s.attention(.1);
 s.setSleepState(true);s.step(.2,[['Auditory_Afferent',.3]]);return s;
}
test('all controlled inputs replay exactly and future full controller reports agree',async()=>{
 const a=populated(),b=await ReplayableBrainSession.restore(JSON.parse(JSON.stringify(a.exportJournal())));
 assert.deepEqual(a.observe(),b.observe());
 for(let i=0;i<5;i++){
  if(i===2){a.setSleepState(false);b.setSleepState(false);}
  a.step(.13,[['Sensory_A2',.15]]);b.step(.13,[['Sensory_A2',.15]]);assert.deepEqual(a.observe(),b.observe());
 }
 assert.deepEqual(a.exportJournal(),b.exportJournal());
});
test('journal and observations cannot mutate owners; invalid events cannot be recorded',()=>{
 const s=populated(),before=s.exportJournal(),cp=s.exportJournal();cp.events.length=0;
 const observation=s.observe();observation.clocks.clocksMs.controller=9;
 for(const action of [()=>s.step(0),()=>s.step(2),()=>s.step(.1,[['unknown',1]]),()=>s.step(.1,[['Sensory_A1',Infinity]]),()=>s.reward(-1)])assert.throws(action);
 assert.deepEqual(s.exportJournal(),before);
});
test('malformed, mismatched, tampered and cancelled replay is never published',async()=>{
 const s=populated(),before=s.exportJournal();
 for(const patch of [{runtimeFingerprint:'other'},{elapsedMs:8},{expectedDigest:'0'.repeat(64)},{extra:true},{instantStateRestore:true},
  {events:[{kind:'sleep',sleeping:'yes'}]},{events:[{kind:'frame',dtMs:1,currents:[['Sensory_A1',1],['Sensory_A1',1]],threat:0,motorGoal:0}]}]){
  await assert.rejects(()=>ReplayableBrainSession.restore({...before,...patch}));
 }
 const abort=new AbortController();abort.abort();await assert.rejects(()=>ReplayableBrainSession.restore(before,{signal:abort.signal}),/aborted/);
 const midway=new AbortController();await assert.rejects(()=>ReplayableBrainSession.restore(before,{signal:midway.signal,onProgress:()=>midway.abort()}),/aborted/);
 await assert.rejects(()=>ReplayableBrainSession.restore(before,{onProgress:()=>{throw new Error('observer');}}),/observer/);
 assert.deepEqual(s.exportJournal(),before);
});
test('new Node process reconstructs journal and the same future numerical witness',async()=>{
 const s=populated(),dir=mkdtempSync(join(tmpdir(),'controller-replay-')),file=join(dir,'journal.json');
 saveControllerReplay(file,s);const saved=readFileSync(file,'utf8');
 assert.throws(()=>saveControllerReplay(file,s));assert.equal(readFileSync(file,'utf8'),saved);
 assert.deepEqual((await loadControllerReplay(file)).observe(),s.observe());
 s.step(.17,[['Sensory_A1',.3]]);const expected=s.exportJournal().expectedDigest;
 const script="import {loadControllerReplay} from './src/biophysics/ControllerReplayStore.ts'; const s=await loadControllerReplay(process.argv[1]); s.step(.17,[['Sensory_A1',.3]]); console.log(s.exportJournal().expectedDigest);";
 try{
 const output=await new Promise<string>((resolve,reject)=>{
  const child=spawn(process.execPath,['--import','./node_modules/tsx/dist/loader.mjs','--input-type=module','-e',script,file],{stdio:['ignore','pipe','pipe']});
  let out='',err='';const timer=setTimeout(()=>{child.kill();reject(new Error('child deadline'));},30000);
  child.stdout.on('data',c=>out+=c);child.stderr.on('data',c=>err+=c);
  child.on('error',error=>{clearTimeout(timer);reject(error);});
  child.on('close',code=>{clearTimeout(timer);code===0?resolve(out.trim()):reject(new Error(`Child failed: ${err}`));});
 });assert.equal(output,expected);
 }finally{unlinkSync(file);rmdirSync(dir);}
});

test('empty session and independent seeds round-trip without modifying global randomness or Date',async()=>{
 const random=Math.random,date=Date.now;
 for(const seed of [0,0xffffffff]){
  const a=new ReplayableBrainSession(seed),b=await ReplayableBrainSession.restore(a.exportJournal());
  assert.deepEqual(a.observe(),b.observe());
  a.setSleepState(true);b.setSleepState(true);a.step(.1);b.step(.1);assert.deepEqual(a.observe(),b.observe());
 }
 assert.equal(Math.random,random);assert.equal(Date.now,date);
});

test('workspace injected timestamp is per-instance and invalid timestamp fails before state changes',()=>{
 const a=new CognitiveWorkspaceEngine(),b=new CognitiveWorkspaceEngine();
 const input={dtMs:.1,visualDrive:0,auditoryDrive:0,somatosensoryDrive:0,olfactoryDrive:0,
  internalDrive:0,salienceDrive:0,goalStrength:0,attentionGain:0,thalamicRelay:0,arousal:0,recurrentCorticalDrive:0};
 a.setTimestampProvider(()=>new Date(0).toISOString());assert.equal(a.step(input).lastUpdatedAt,'1970-01-01T00:00:00.000Z');
 assert.notEqual(b.step(input).lastUpdatedAt,'1970-01-01T00:00:00.000Z');
 const before=a.getState();a.setTimestampProvider(()=> 'invalid');assert.throws(()=>a.step(input));assert.deepEqual(a.getState(),before);
});

test('multi-batch sleep/wake history yields progress and retains future controller trajectory',async()=>{
 const a=new ReplayableBrainSession(99);
 for(let i=0;i<100;i++){
  if(i%20===0)a.setSleepState(i%40===0);
  a.step(.2,[['Sensory_A1',i%3*.1]],i%7/10,.4);
 }
 let calls=0,previous=0;
 const b=await ReplayableBrainSession.restore(JSON.parse(JSON.stringify(a.exportJournal())),{onProgress:done=>{
  assert.ok(done>previous);previous=done;calls++;
 }});
 assert.equal(calls,4);assert.equal(previous,105);assert.deepEqual(a.observe(),b.observe());
 for(let i=0;i<10;i++){a.step(.2,[['Sensory_A2',.2]]);b.step(.2,[['Sensory_A2',.2]]);}
 assert.deepEqual(a.observe(),b.observe());
});
