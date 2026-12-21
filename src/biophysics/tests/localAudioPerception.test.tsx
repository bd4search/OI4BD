import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {test} from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {LocalAudioPerception,extractAcousticFeatures,audioFeatureNames} from '../LocalAudioPerception';
import {AuditorySensoryProcessingEngine} from '../AuditorySensoryProcessingEngine';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicBrain} from '../OrganicBrain';
import {DevLoggerService} from '../../utils/devLogger';
import {AudioInputPanel} from '../../components/AudioInputPanel';
const tone=(frequency=220,seconds=1)=>Float32Array.from({length:16000*seconds},(_,i)=>.4*Math.sin(2*Math.PI*frequency*i/16000));
const digest=(samples:Float32Array)=>crypto.createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex');
function noise(){let seed=317;return Float32Array.from({length:16000},()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed/2**32-.5)*.4;});}

test('actual PCM spectral features distinguish tone and noise without file-name inputs',()=>{
 const t=extractAcousticFeatures(tone(440)),n=extractAcousticFeatures(noise());
 assert.equal(t.vector.length,audioFeatureNames.length);assert.equal(t.seconds,1);assert.ok(Math.abs(t.vector[0]*8000-440)<20);
 assert.ok(t.vector[2]<.01);assert.ok(n.vector[2]>.1);assert.ok(n.vector[4]>t.vector[4]);
 for(const vector of [t.vector,n.vector])assert.ok(vector.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
});
test('silence and DC offset are not sound references and cannot produce invented song labels',()=>{
 for(const signal of [new Float32Array(16000),new Float32Array(16000).fill(.5)]){
  const p=new LocalAudioPerception();const r=p.process(signal,digest(signal));
  assert.equal(r.features.silence,true);assert.equal(r.comparison.status,'insufficient-signal');assert.equal(r.comparison.label,null);
  assert.ok(r.auditory.auditoryCortexDrive<1e-10);assert.throws(()=>p.process(signal,digest(signal),'song'));
 }
});
test('nonfinite, clipped, undersized and oversized PCM fails before state mutation',()=>{
 const p=new LocalAudioPerception(),a=tone();p.process(a,digest(a),'song');const before=p.exportState();
 for(const bad of [new Float32Array(0),new Float32Array(16000*20+1),new Float32Array(16000).fill(NaN),new Float32Array(16000).fill(2)]){
  assert.throws(()=>p.process(bad,'a'.repeat(64)));assert.deepEqual(p.exportState(),before);
 }
});
test('classification precedes training; one class is insufficient, two exact references are only similarity controls',()=>{
 const p=new LocalAudioPerception(),a=tone(220),b=noise();
 assert.equal(p.process(a,digest(a),'song').comparison.status,'insufficient-references');
 assert.equal(p.process(b,digest(b),'voice').comparison.status,'insufficient-references');
 const result=p.process(a,digest(a));assert.equal(result.comparison.status,'reference-similarity');assert.equal(result.comparison.label,'song');
 assert.equal(result.generalSongRecognitionValidated,false);assert.equal(result.lyricsUnderstood,false);assert.equal(result.storedRawAudio,false);
 const before=p.exportState()!.references;
 assert.equal(p.process(a,digest(a),'song').referenceStatus,'duplicate');assert.deepEqual(p.exportState()!.references,before);
 const old=p.exportState();assert.throws(()=>p.process(a,digest(a),'voice'));assert.deepEqual(p.exportState(),old);
});
test('account-owned audio state and selected population proxy continue exactly after detached restore',()=>{
 const a=new LocalAudioPerception(),b=new LocalAudioPerception(),signal=tone();a.process(signal,digest(signal),'song');
 const state=JSON.parse(JSON.stringify(a.exportState()));b.importState(state);assert.deepEqual(b.exportState(),a.exportState());
 const next=noise();assert.deepEqual(b.process(next,digest(next),'voice'),a.process(next,digest(next),'voice'));
 assert.deepEqual(new LocalAudioPerception().exportState(),undefined);
 state.references[0].vector[0]=.9;assert.notDeepEqual(state,a.exportState());
});
test('invalid feature revisions, reference vectors, duplicate hashes and auditory state import atomically fail',()=>{
 const a=new LocalAudioPerception(),signal=tone();a.process(signal,digest(signal),'song');const before=a.exportState()!;
 for(const mutate of [(s:any)=>s.featureRevision='unknown',(s:any)=>s.references[0].vector[0]=Infinity,
  (s:any)=>s.references.push(s.references[0]),(s:any)=>s.auditory.auditoryCortexDrive=-1,(s:any)=>s.references[0].label='secret']){
  const invalid=structuredClone(before);mutate(invalid);assert.throws(()=>a.importState(invalid));assert.deepEqual(a.exportState(),before);
 }
 const pop=new AuditorySensoryProcessingEngine(),popBefore=pop.getState();assert.throws(()=>pop.importState({}));assert.deepEqual(pop.getState(),popBefore);
});
test('reference capacity refuses overflow without evicting any earlier source',()=>{
 const a=new LocalAudioPerception();
 for(let i=0;i<16;i++){const x=tone(180+i*20);a.process(x,digest(x),i%2?'voice':'song');}
 const before=a.exportState();const x=tone(901);assert.throws(()=>a.process(x,digest(x),'song'));assert.deepEqual(a.exportState(),before);
});
test('cognitive owner imports audio together with other staged owners; old state remains field-free',()=>{
 const a=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
 assert.equal(a.exportState().audioPerception,undefined);const signal=tone();a.processAudio(signal,digest(signal),'song');
 const cp=a.exportState(),b=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));b.importState(JSON.parse(JSON.stringify(cp)));
 assert.deepEqual(b.exportState(),cp);
 const broken=structuredClone(cp);broken.audioPerception!.references[0].vector=[];
 assert.throws(()=>b.importState(broken));assert.deepEqual(b.exportState(),cp);
});
test('share reports contain bounded audio counts/status but no waveform, descriptors, file name or source hash',()=>{
 const logger=new DevLoggerService(false);
 logger.recordTestEvent({kind:'audio-result',audio:{seconds:1,frames:30,status:'uncertain',label:null,referenceCount:2,referenceStatus:'not-requested',persisted:true,
  name:'PRIVATE_FILENAME',pcm:'PRIVATE_PCM',vector:'PRIVATE_VOICE_FEATURES',hash:'PRIVATE_HASH'}});
 const report=JSON.parse(logger.exportShareReport());assert.equal(report.events[0].audio.status,'uncertain');assert.equal(report.events[0].audio.frames,30);
 for(const value of ['PRIVATE_FILENAME','PRIVATE_PCM','PRIVATE_VOICE_FEATURES','PRIVATE_HASH'])assert.ok(!JSON.stringify(report).includes(value));
});
test('audio panel truthfully exposes limits, explicit reference labels and no cloud/lyrics claim',()=>{
 const markup=renderToStaticMarkup(<AudioInputPanel/>);
 for(const text of ['MP3/WAV','অডিও reference label','অডিও পরীক্ষা করুন','Lyrics/transcription','কপি করার অডিও রিপোর্ট'])assert.ok(markup.includes(text));
 assert.ok(!markup.includes('getUserMedia'));assert.ok(!markup.includes('https://'));
});
