import assert from 'node:assert/strict';
import {test} from 'node:test';
import {SpatialRetinalField} from '../SpatialRetinalField';
import {OrganicBrain} from '../OrganicBrain';
import {SpeechMotorControlEngine,type SpeechMotorInput} from '../SpeechMotorControlEngine';
import {ReducedVocalTract,neutralVocalControls} from '../ReducedVocalTract';
const frame=(size:number,selected:number)=>Array.from({length:size*3},(_,i)=>Math.floor(i/3)===selected?1:0);
const close=(a:number[],b:number[])=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-10,`${i}: ${v} != ${b[i]}`));

test('spatial retinal response preserves position: equal mean light does not imply an identical retinal signal',()=>{
 const a=new SpatialRetinalField({width:3,height:3}),b=new SpatialRetinalField({width:3,height:3});
 const center=a.step(100,frame(9,4)),corner=b.step(100,frame(9,0));
 assert.notDeepEqual(center.features,corner.features);
 assert.ok(center.on[4]>0);assert.equal(center.off[4],0);assert.ok(center.off[0]>0);
 assert.ok(corner.on[0]>0);assert.equal(center.semanticUnderstanding,false);
 assert.equal(center.humanCalibrated,false);
});

test('uniform fields and one-pixel retina do not invent center-surround edges',()=>{
 for(const config of [{width:3,height:3},{width:3,height:3,blurSigmaPixels:1},{width:1,height:1}]){
  const e=new SpatialRetinalField(config),r=e.step(100,new Array(config.width*config.height*3).fill(.6));
  for(const v of [...r.on,...r.off])assert.ok(Math.abs(v)<1e-14);
  assert.ok(e.getState().rods.every(v=>v>0));
 }
});

test('supplied optical blur spreads a spot and attenuates its center, not an inferred human lens calibration',()=>{
 const sharp=new SpatialRetinalField({width:5,height:5}),blurred=new SpatialRetinalField({width:5,height:5,blurSigmaPixels:1});
 sharp.step(100,frame(25,12));blurred.step(100,frame(25,12));
 assert.ok(blurred.getState().red[12]<sharp.getState().red[12]);
 assert.ok(blurred.getState().red[11]>sharp.getState().red[11]);
});

test('constant spatial inputs have partition-independent state and zero time does not mutate any pixel',()=>{
 const a=new SpatialRetinalField({width:3,height:3,blurSigmaPixels:.8}),b=new SpatialRetinalField({width:3,height:3,blurSigmaPixels:.8});
 a.step(100,frame(9,4));for(let i=0;i<100;i++)b.step(1,frame(9,4));
 const s=a.getState(),t=b.getState();
 for(const k of ['rods','red','green','blue','adaptation'] as const)close(s[k],t[k]);
 close(a.readout().on,b.readout().on);close(a.readout().off,b.readout().off);
 const before=a.exportCheckpoint(),result=a.step(0,frame(9,0));result.on[0]=99;
 assert.deepEqual(a.exportCheckpoint(),before);
});

test('spatial checkpoint continues the next frame and rejects corruption before mutation; reset removes all pixel history',()=>{
 const a=new SpatialRetinalField({width:3,height:3}),b=new SpatialRetinalField({width:3,height:3});
 a.step(33,frame(9,4));b.importCheckpoint(JSON.parse(JSON.stringify(a.exportCheckpoint())));
 assert.deepEqual(a.step(17,frame(9,0)),b.step(17,frame(9,0)));
 const before=b.exportCheckpoint(),bad=structuredClone(before);bad.state.rods[0]=NaN;
 assert.throws(()=>b.importCheckpoint(bad));assert.deepEqual(b.exportCheckpoint(),before);
 const wrong=structuredClone(before);wrong.config.rodTauMs=9;assert.throws(()=>b.importCheckpoint(wrong));
 assert.deepEqual(b.exportCheckpoint(),before);b.reset();
 assert.deepEqual(b.exportCheckpoint(),new SpatialRetinalField({width:3,height:3}).exportCheckpoint());
});

test('invalid and sparse RGB frames, resource overflow and time overflow fail without partial retinal changes',()=>{
 const eye=new SpatialRetinalField({width:3,height:3});eye.step(1,frame(9,4));const before=eye.exportCheckpoint();
 const sparse=frame(9,4);delete sparse[3];
 for(const rgb of [sparse,[],frame(9,4).map((v,i)=>i===0?NaN:v),new Array(27).fill(2)]){
  assert.throws(()=>eye.step(1,rgb));assert.deepEqual(eye.exportCheckpoint(),before);
 }
 for(const dt of [NaN,-1,Infinity]){assert.throws(()=>eye.step(dt,frame(9,4)));assert.deepEqual(eye.exportCheckpoint(),before);}
 const large=eye.exportCheckpoint();large.state.timeMs=Number.MAX_VALUE;eye.importCheckpoint(large);
 assert.throws(()=>eye.step(Number.MAX_VALUE,frame(9,4)));assert.deepEqual(eye.exportCheckpoint(),large);
 assert.throws(()=>new SpatialRetinalField({width:100,height:100}));
});

test('pixel-derived features can drive the existing brain assembly learner without OCR or embedded object labels',()=>{
 const eye=new SpatialRetinalField({width:3,height:3}),brain=new OrganicBrain();
 const r=eye.step(100,frame(9,4));
 const observed=brain.observeExperience({id:'visual-pattern-1',sourceId:'synthetic-fixture',features:r.features});
 assert.equal(observed.learned,true);
 const prediction=brain.getHippocampus().getAssemblies().predict(r.features);
 assert.equal(prediction.length,1);
 // This is an engineering feature projection into the existing learner, NOT
 // evidence of a retinogeniculate tract or named object/event understanding.
 assert.ok(!JSON.stringify(prediction).includes('object-name'));
});

const motorInput=():SpeechMotorInput=>({dtMs:10,semanticActivation:.6,articulationPlanning:.8,auditoryDrive:.2,
 somatosensoryDrive:.1,motorReadiness:.5,cerebellarCorrection:.1,attention:.8,predictionGain:.3});
test('all invalid speech motor inputs fail before any state changes, including zero-time calls',()=>{
 const motor=new SpeechMotorControlEngine();motor.step(motorInput());const before=motor.getState();
 for(const k of Object.keys(motorInput()) as Array<keyof SpeechMotorInput>)for(const value of [NaN,Infinity,undefined]){
  assert.throws(()=>motor.step({...motorInput(),[k]:value} as SpeechMotorInput));assert.deepEqual(motor.getState(),before);
 }
 assert.throws(()=>motor.step({...motorInput(),dtMs:0,auditoryDrive:NaN}));assert.deepEqual(motor.getState(),before);
 assert.deepEqual(motor.step({...motorInput(),dtMs:0}),before);
});

test('vocal controls reject sparse area input at the boundary and motor reset preserves the old valid continuation',()=>{
 const vocal=new ReducedVocalTract();vocal.render(100,neutralVocalControls());const before=vocal.exportState();
 const command=neutralVocalControls();delete command.areas[2];assert.throws(()=>vocal.render(100,command),/Invalid vocal controls/);
 assert.deepEqual(vocal.exportState(),before);
 const motor=new SpeechMotorControlEngine();motor.step(motorInput());motor.reset();
 assert.deepEqual(motor.getState(),new SpeechMotorControlEngine().getState());
});
