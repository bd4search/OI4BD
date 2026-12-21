import assert from 'node:assert/strict';import {test} from 'node:test';import crypto from 'node:crypto';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
import {TimedAuditoryRouting} from '../TimedAuditoryRouting';
import {AudioLanguageBridge} from '../AudioLanguageBridge';
import {alignedEarTask} from '../alignedEarTask';import {runAlignedEar} from '../runAlignedEar';
import {OrganicBrain} from '../OrganicBrain';import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicEar} from '../OrganicEar';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
import {safeAudioDebugReport} from '../../utils/audioDebugReport';import {safeTestEvent} from '../../utils/testDiagnostics';
import {AudioLanguageReview} from '../../components/AudioLanguageReview';
const tone=Float32Array.from({length:16000},(_,i)=>.3*Math.sin(2*Math.PI*400*i/16000));
const digest=crypto.createHash('sha256').update(new Uint8Array(tone.buffer)).digest('hex');
const make=()=>new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));
const features=()=>Array.from({length:32},(_,t)=>Array.from({length:18},(_,k)=>.1+.05*Math.sin((t+1)*(k+1))));
test('spike packets have explicit six-ms delay and queued events survive restart',()=>{
 const a=new TimedAuditoryRouting(),b=new TimedAuditoryRouting();
 for(let i=0;i<70;i++)assert.ok(a.tick(i===0?1:0).every(x=>x===0));
 b.importState(JSON.parse(JSON.stringify(a.exportState())));
 for(let i=70;i<96;i++)assert.ok(a.tick(0).every(x=>x===0));
 for(let i=70;i<96;i++)b.tick(0);
 assert.ok(a.tick(0)[0]>0);assert.deepEqual(b.tick(0),a.exportState().conductance);
 assert.deepEqual(a.exportState(),b.exportState());
});
test('each routing edge can be cut without a direct cortical shortcut',()=>{
 for(let cut=0;cut<4;cut++){
  const r=new TimedAuditoryRouting();for(let i=0;i<200;i++)assert.ok(r.tick(i===0?1:0,cut).every(x=>x===0));
 }
 const r=new TimedAuditoryRouting(),before=r.exportState(),bad=r.exportState();bad.cursors[3]=1;
 assert.throws(()=>r.importState(bad));assert.deepEqual(r.exportState(),before);
});
test('aligned worker actually advances owned membranes by the full audio interval; main event loop remains usable',async()=>{
 const b=new OrganicBrain(),before=b.getNeocortex().exportMembraneCheckpoint();let timerFired=false;
 const timer=setTimeout(()=>{timerFired=true;},10);
 const result=await runAlignedEar({samples:tone,membranes:before});clearTimeout(timer);
 assert.ok(timerFired);assert.equal(result.report.cellSimulationMs,1000);assert.equal(result.report.selectedClockAligned,true);
 assert.equal(result.report.routing.simulationMs,1000);assert.ok(result.report.routing.stages[3].events>0);
 assert.equal(result.report.semanticFrames!.length,32);assert.equal(result.report.semanticFrames![0].length,18);
 for(const id of ['Sensory_A1','Sensory_A2']){
  const cp=result.membranes.neurons.find(x=>x.id===id)!.checkpoint;
  assert.ok(Math.abs(cp.runtime.timeMs-1000)<1e-5);assert.ok(cp.children.cellularSubstrate.state.atpUnits<10000);
 }
 assert.deepEqual(b.getNeocortex().exportMembraneCheckpoint(),before); // worker never commits a live owner itself
});
test('aligned cognitive result is private and confirmed transcript reaches bounded semantic memory',async()=>{
 const a=make();
 const heard=await a.processAudioAligned(tone,digest,undefined,async input=>alignedEarTask(input));
 assert.equal(heard.earBrainConnection.cellSimulationMs,1000);assert.ok(!Object.hasOwn(heard.earBrainConnection,'semanticFrames'));
 assert.equal(heard.dialogue.meaningUnderstood,false);const pending=a.getAudioLanguageReview();assert.equal(pending.available,true);
 const out=a.confirmAudioTranscript({observationId:pending.observationId,transcript:'the capital of z is q',confirmed:true});
 assert.equal(out.learning.accepted,true);assert.ok(out.learning.lossAfter!<out.learning.lossBefore!);assert.equal(out.learning.semanticApplied,true);
 assert.match(a.processIncomingMessage('what is the capital of z?').brainReply,/q/);
 assert.equal(out.meaningSource,'user-confirmed-transcript');assert.equal(out.transcriptionPerformed,false);
 const b=make();b.importState(JSON.parse(JSON.stringify(a.exportState())));
 assert.deepEqual(b.exportState().audioLanguage,a.exportState().audioLanguage);
 assert.match(b.processIncomingMessage('what is the capital of z?').brainReply,/q/);assert.equal(make().exportState().audioLanguage,undefined);
});

test('aligned nerve-route cuts remove actual cell input, not only report counters',()=>{
 const onBrain=new OrganicBrain(),offBrain=new OrganicBrain();
 const source=new OrganicEar(),on=source.process(tone,onBrain,{timingMode:'aligned',captureSemanticFrames:true});
 const off=new OrganicEar().process(tone,offBrain,{timingMode:'aligned',routingCut:2,captureSemanticFrames:true});
 assert.ok(on.routing.stages[3].events>0);assert.equal(off.routing.stages[3].events,0);
 assert.ok(on.summedInjectedCurrentNa>0);assert.equal(off.summedInjectedCurrentNa,0);
 assert.ok(on.cells.some((c,i)=>Math.abs(c.afterMv-off.cells[i].afterMv)>1e-6));
 assert.ok(on.semanticFrames!.some(f=>f.slice(0,16).some(v=>v>0)));
 assert.ok(off.semanticFrames!.every(f=>f.slice(0,16).every(v=>v===0)));
 assert.equal(on.cellSimulationMs,off.cellSimulationMs);assert.equal(on.cellSimulationMs,1000);
 const restoredBrain=new OrganicBrain(),restoredEar=new OrganicEar();
 restoredBrain.getNeocortex().importMembraneCheckpoint(JSON.parse(JSON.stringify(onBrain.getNeocortex().exportMembraneCheckpoint())));
 // Same delayed queue history plus real owner clocks must continue identically.
 restoredEar.importState(JSON.parse(JSON.stringify(source.exportState())));
 assert.deepEqual(source.process(tone,onBrain,{timingMode:'aligned'}),restoredEar.process(tone,restoredBrain,{timingMode:'aligned'}));
});
test('worker cancellation or malformed output cannot change live cognitive/membrane state',async()=>{
 const a=make(),before=a.exportState();const c=new AbortController();c.abort();
 await assert.rejects(()=>a.processAudioAligned(tone,digest,undefined,input=>runAlignedEar(input,c.signal)));
 assert.deepEqual(a.exportState(),before);
 await assert.rejects(()=>a.processAudioAligned(tone,digest,undefined,async()=>({} as any)));assert.deepEqual(a.exportState(),before);
});
test('speech pairing needs current explicit confirmation; corruption and impossible alignment are atomic',()=>{
 const b=new AudioLanguageBridge();b.observe(features(),digest,1,true);const p=b.review(),before=b.exportState();
 for(const input of [{observationId:p.observationId,transcript:'hello',confirmed:false},{observationId:crypto.randomUUID(),transcript:'hello',confirmed:true},
  {observationId:p.observationId,transcript:'a'.repeat(33),confirmed:true}])assert.throws(()=>b.confirm(input));
 assert.deepEqual(b.exportState(),before);const bad=b.exportState();bad.pending!.frames[0][0]=Infinity;assert.throws(()=>b.importState(bad));assert.deepEqual(b.exportState(),before);
});
test('own speech weights learn confirmed pairs without numeric/Unicode folding or automatic truth assertions',()=>{
 const b=new AudioLanguageBridge();b.observe(features(),digest,1,true);
 const r=b.confirm({observationId:b.review().observationId,transcript:'কি1১',confirmed:true});assert.ok(r.lossAfter!<r.lossBefore!);
 assert.deepEqual(b.exportState().model!.alphabet,['ক','ি','1','১']);const before=b.exportState();
 b.observe(features(),digest,1,true);assert.throws(()=>b.confirm({observationId:b.review().observationId,transcript:'different',confirmed:true}));
 assert.deepEqual(b.exportState().model,before.model);
 const id=b.review().observationId;const duplicate=b.confirm({observationId:id,transcript:'কি1১',confirmed:true});assert.equal(duplicate.reason,'duplicate');assert.equal(duplicate.updates,0);
});
test('share diagnostics expose timing/loss only; teacher text and neural feature arrays stay private',()=>{
 const r=safeAudioDebugReport({earBrainConnection:{timingMode:'aligned',selectedClockAligned:true,cellSimulationMs:11360,
  routing:{simulationMs:11360,configuredDelayMs:6},semanticFrames:[['PRIVATE']],cells:[]}});
 assert.equal(r.ear.cellSimulationMs,11360);assert.equal(r.ear.selectedClockAligned,true);assert.ok(!JSON.stringify(r).includes('PRIVATE'));
 const e=safeTestEvent({kind:'audio-language-feedback',speechLearning:{accepted:true,examples:1,updates:24,semanticApplied:true,lossBefore:20,lossAfter:10,transcript:'PRIVATE',weights:['PRIVATE']}});
 assert.equal(e.speechLearning!.sourceAuthority,'user-confirmed-transcript-not-independent-hearing');assert.ok(!JSON.stringify(e).includes('PRIVATE'));
 const html=renderToStaticMarkup(<AudioLanguageReview/>);assert.match(html,/supervised audio/);assert.doesNotMatch(html,/মানব মস্তিষ্ক সম্পূর্ণ/);
});
