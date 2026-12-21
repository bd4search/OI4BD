import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Retina,type RetinaState} from '../Retina';
const close=(a:RetinaState,b:RetinaState)=>{
 for(const key of Object.keys(a) as Array<keyof RetinaState>)
  assert.ok(Math.abs(a[key]-b[key])<1e-10,`${key}: ${a[key]} != ${b[key]}`);
};
test('zero elapsed time is an exact no-op, including changed stimulus and detached return value',()=>{
 const eye=new Retina();eye.step(10,.7,.3);const before=eye.getState();
 const result=eye.step(0,1,1);assert.deepEqual(result,before);result.adaptation=0;
 assert.deepEqual(eye.getState(),before);
});
test('constant stimulus response is independent of controller partition for all reported fields',()=>{
 for(const taus of [{},{adaptationTauMs:25,responseTauMs:25},{adaptationTauMs:25.00000001,responseTauMs:25}]){
  const one=new Retina(taus),many=new Retina(taus),irregular=new Retina(taus);
  one.step(123,1,.5);for(let i=0;i<1230;i++)many.step(.1,1,.5);
  for(const dt of [3,7,20,1,42,50])irregular.step(dt,1,.5);
  close(one.getState(),many.getState());close(one.getState(),irregular.getState());
 }
});
test('piecewise light/background changes agree when each interval is subdivided',()=>{
 const a=new Retina(),b=new Retina();
 for(const [dt,light,background] of [[50,1,1],[40,.2,.7],[20,0,0],[80,.8,.1]]){
  a.step(dt,light,background);for(let i=0;i<dt;i++)b.step(1,light,background);
  close(a.getState(),b.getState());
 }
});
test('invalid time, stimulus and constants cannot mutate the retinal owner',()=>{
 const eye=new Retina();eye.step(1);const before=eye.getState();
 for(const args of [[NaN,1,1],[-1,1,1],[Infinity,1,1],[1,NaN,1],[1,1,Infinity]]){
  assert.throws(()=>eye.step(...args as [number,number,number]));assert.deepEqual(eye.getState(),before);
 }
 for(const tau of [0,-1,NaN,Infinity,Number.MIN_VALUE,1e13])assert.throws(()=>new Retina({adaptationTauMs:tau}));
});
test('dark adaptation and large intervals stay bounded and reset restores the initial owner',()=>{
 const eye=new Retina(),initial=eye.getState();eye.step(1e6,1,1);
 assert.ok(Math.abs(eye.getState().adaptation-1)<1e-12);eye.step(1e6,0,0);
 for(const [key,value] of Object.entries(eye.getState()))if(key!=='timeMs')assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
 assert.equal(eye.getState().adaptation,0);eye.reset();assert.deepEqual(eye.getState(),initial);
 const equal=new Retina({adaptationTauMs:25,responseTauMs:25});
 assert.ok(Object.values(equal.step(1e308,1,1)).every(Number.isFinite));
});
