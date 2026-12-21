import assert from 'node:assert/strict';
import {test} from 'node:test';
import {NeuralOscillator} from '../NeuralOscillator';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));

test('sleep ripple RNG resumes every subsequent tested sample after JSON recovery into a different seed',()=>{
 const a=new NeuralOscillator(123),b=new NeuralOscillator(987);a.setMode('slowWaveSleep');
 for(let i=0;i<77;i++)a.step(.2);
 const cp=json(a.exportCheckpoint());b.importCheckpoint(cp);
 for(let i=0;i<300;i++)assert.deepEqual(a.step(.2,.8),b.step(.2,.8));
 assert.deepEqual(a.exportCheckpoint(),b.exportCheckpoint());assert.equal(a.exportCheckpoint().rng.draws,377);
});

test('zero time and invalid frames cannot consume randomness or alter oscillator owners',()=>{
 const o=new NeuralOscillator(1);o.setMode('slowWaveSleep');o.step(.1);const before=o.exportCheckpoint();
 o.step(0,2);assert.deepEqual(o.exportCheckpoint(),before);
 for(const dt of [-1,NaN,Infinity]){assert.throws(()=>o.step(dt));assert.deepEqual(o.exportCheckpoint(),before);}
 assert.throws(()=>o.setMode('invalid' as any));assert.deepEqual(o.exportCheckpoint(),before);
});

test('reset replays the owned seed sequence; independent seeds remain independent',()=>{
 const a=new NeuralOscillator(1),b=new NeuralOscillator(2);a.setMode('slowWaveSleep');b.setMode('slowWaveSleep');
 const first=Array.from({length:100},()=>a.step(.2));
 const other=Array.from({length:100},()=>b.step(.2));assert.notDeepEqual(first,other);
 a.reset();assert.deepEqual(Array.from({length:100},()=>a.step(.2)),first);
});

test('late corrupt RNG and unsupported mode fail without partial state change',()=>{
 const o=new NeuralOscillator(0);o.step(.1);const before=o.exportCheckpoint();
 const rng=json(before);rng.rng.state=4294967296;
 const count=json(before);count.rng.draws=.5;
 const mode=json(before) as any;mode.mode='imagined-human-state';
 for(const cp of [rng,count,mode]){assert.throws(()=>o.importCheckpoint(cp));assert.deepEqual(o.exportCheckpoint(),before);}
 assert.throws(()=>new NeuralOscillator(-1));
});
