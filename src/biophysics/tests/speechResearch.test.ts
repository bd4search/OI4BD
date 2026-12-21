import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ctcObjective,collapseCtc,SpeechCtc,speechCharacterErrors} from '../SpeechCtc';
import {OrganicEar} from '../OrganicEar';
import {OrganicBrain} from '../OrganicBrain';
import {ReducedVocalTract,neutralVocalControls,vocalSampleRate} from '../ReducedVocalTract';
import {decodeTrainingWav,encodeDemoWav} from '../../../scripts/speechWav';

test('CTC likelihood matches exhaustive paths, including blanks and repeated targets',()=>{
 const logits=[[.2,-.1,.6],[-.3,.5,.1],[.1,.8,-.4],[.4,.1,.3]];
 const p=logits.map(r=>{const z=r.reduce((s,x)=>s+Math.exp(x),0);return r.map(x=>Math.exp(x)/z);});
 for(const target of [[],[1],[1,1],[1,2]]){
  let probability=0;
  for(let n=0;n<81;n++){let a=n;const path=p.map(()=>{const k=a%3;a=Math.floor(a/3);return k;});
   if(JSON.stringify(collapseCtc(path))===JSON.stringify(target))probability+=path.reduce((s,k,t)=>s*p[t][k],1);
  }
  assert.ok(Math.abs(ctcObjective(logits,target).loss+Math.log(probability))<1e-11);
 }
 assert.deepEqual(collapseCtc([1,1,0,1,2,2,0]),[1,1,2]);
});
test('CTC gradient agrees with numerical differences for every logit',()=>{
 const x=[[.2,.4,-.3],[.6,-.2,.1],[.4,.1,.5],[.1,.5,.3]],h=1e-5;
 for(const target of [[],[1,1],[1,2]]){
  const {gradient}=ctcObjective(x,target);
  x.forEach((r,t)=>r.forEach((_,k)=>{const plus=structuredClone(x),minus=structuredClone(x);plus[t][k]+=h;minus[t][k]-=h;
   const numerical=(ctcObjective(plus,target).loss-ctcObjective(minus,target).loss)/(2*h);
   assert.ok(Math.abs(numerical-gradient[t][k])<1e-7);
  }));
 }
});
test('own weights learn a tiny sequence; Bengali combining signs and numeric distinctions survive restoration',()=>{
 const frames=Array.from({length:8},(_,t)=>t<4?[1,0]:[0,1]);
 const m=new SpeechCtc(['ক','ি','1','১'],2),before=m.exportState(),loss=m.evaluate(frames,'কি');
 for(let i=0;i<100;i++)m.trainStep(frames,'কি',2);
 assert.ok(m.evaluate(frames,'কি')<loss*.4);assert.notDeepEqual(m.exportState(),before);
 const b=new SpeechCtc(['x'],1);b.importState(JSON.parse(JSON.stringify(m.exportState())));
 assert.deepEqual(b.exportState(),m.exportState());assert.equal(b.decode(frames),m.decode(frames));
 assert.deepEqual(b.trainStep(frames,'কি'),m.trainStep(frames,'কি'));
 assert.deepEqual(b.exportState().alphabet,['ক','ি','1','১']);
});
test('malformed learning inputs fail without changing state',()=>{
 const m=new SpeechCtc(['a'],1),before=m.exportState();
 assert.throws(()=>m.trainStep([[1]],'aa'));assert.throws(()=>m.trainStep([[NaN]],'a'));
 assert.throws(()=>m.trainStep([[1]],'b'));assert.throws(()=>m.trainStep([[1]],'a',Infinity));
 const bad=m.exportState();bad.weights[0][0]=NaN;assert.throws(()=>m.importState(bad));
 assert.deepEqual(m.exportState(),before);assert.throws(()=>ctcObjective([[0,0]],[0]));
});
test('character scoring counts combining signs and distinct numeric characters, not UTF16 units',()=>{
 assert.equal(speechCharacterErrors('কি1১','কি1১').edits,0);assert.equal(speechCharacterErrors('কি1১','ক11').edits,2);
 assert.equal(speechCharacterErrors('😀ক','😀').edits,1);assert.equal(speechCharacterErrors('','x').characterErrorRate,null);
});
test('WAV roundtrip is bounded; inconsistent header needs explicit exception and is reported',()=>{
 const x=Float32Array.from({length:24000},(_,i)=>.2*Math.sin(2*Math.PI*200*i/24000));
 const {wav}=encodeDemoWav(x),copy=Buffer.from(wav),decoded=decodeTrainingWav(wav);
 assert.equal(decoded.seconds,1);assert.equal(decoded.samples.length,16000);assert.deepEqual(decoded.warnings,[]);
 copy.writeUInt32LE(96000,28);assert.throws(()=>decodeTrainingWav(copy));
 assert.equal(decodeTrainingWav(copy,{allowInconsistentByteRate:true}).warnings.length,1);
 assert.throws(()=>decodeTrainingWav(wav.subarray(0,wav.length-2)));
 const long=encodeDemoWav(new Float32Array(24000));long.wav.writeUInt16LE(24,34);assert.throws(()=>decodeTrainingWav(long.wav));
 assert.throws(()=>encodeDemoWav(new Float32Array([NaN])));
});
test('ear training frames are opt-in and do not alter the processing result',()=>{
 const pcm=Float32Array.from({length:16000},(_,i)=>.3*Math.sin(2*Math.PI*400*i/16000));
 const a=new OrganicEar().process(pcm,new OrganicBrain()),b=new OrganicEar().process(pcm,new OrganicBrain(),{captureTrainingFrames:true});
 assert.ok(!Object.hasOwn(a,'trainingFrames'));assert.equal(b.trainingFrames!.length,b.frames);
 assert.ok(b.trainingFrames!.every(r=>r.length===16&&r.every(Number.isFinite)));
 const {trainingFrames,...rest}=b;assert.deepEqual(rest,a);
});
const rms=(x:Float32Array)=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length);
test('pressure ablation prevents new excitation; tension and tract geometry affect emitted waves',()=>{
 const silent=new ReducedVocalTract().render(vocalSampleRate,{...neutralVocalControls(),pressure:0});assert.equal(rms(silent),0);
 const a=new ReducedVocalTract().render(vocalSampleRate,neutralVocalControls());
 const b=new ReducedVocalTract().render(vocalSampleRate,{...neutralVocalControls(),tension:2});
 const c=new ReducedVocalTract().render(vocalSampleRate,{...neutralVocalControls(),areas:new Array(12).fill(1)});
 assert.ok(rms(a)>.00001);assert.notDeepEqual(a,b);assert.notDeepEqual(a,c);
 for(const x of [a,b,c])assert.ok(x.every(Number.isFinite));
});
test('vocal checkpoint continues sample-exactly and invalid controls do not mutate it',()=>{
 const a=new ReducedVocalTract(),b=new ReducedVocalTract();a.render(16000,neutralVocalControls());
 b.importState(JSON.parse(JSON.stringify(a.exportState())));
 assert.deepEqual(a.render(4000,neutralVocalControls()),b.render(4000,neutralVocalControls()));
 const before=a.exportState();assert.throws(()=>a.render(100,{...neutralVocalControls(),tension:NaN}));
 const bad=a.exportState();bad.right[0]=Infinity;assert.throws(()=>a.importState(bad));assert.deepEqual(a.exportState(),before);
});
