import assert from 'node:assert/strict';
import {test} from 'node:test';
import crypto from 'node:crypto';
import {OrganicEar,earFrequencies} from '../OrganicEar';
import {OrganicBrain} from '../OrganicBrain';
import {LinguisticCortex} from '../LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../OrganicCognitiveLanguageEngine';
const tone=(f=400,seconds=1)=>Float32Array.from({length:16000*seconds},(_,i)=>.4*Math.sin(2*Math.PI*f*i/16000));
const digest=(s:Float32Array)=>crypto.createHash('sha256').update(new Uint8Array(s.buffer)).digest('hex');
test('cochlear channel maxima follow different actual waveform frequencies',()=>{
 for(const f of [150,900,3500]){
  const report=new OrganicEar().process(tone(f),new OrganicBrain());
  const index=report.meanChannelDrive.indexOf(Math.max(...report.meanChannelDrive));
  assert.ok(Math.abs(Math.log2(earFrequencies[index]/f))<.6,JSON.stringify({f,center:earFrequencies[index]}));
  assert.equal(report.meanChannelDrive.length,16);assert.equal(report.calibratedHumanEar,false);
 }
});
test('sound changes the actual owned sensory cells; disconnected control removes injected signal',()=>{
 const active=new OrganicBrain(),cut=new OrganicBrain(),signal=tone();
 const on=new OrganicEar().process(signal,active),off=new OrganicEar().process(signal,cut,{connected:false});
 assert.ok(on.summedInjectedCurrentNa>0);assert.equal(off.summedInjectedCurrentNa,0);
 assert.notDeepEqual(active.getNeocortex().getNeuron('Sensory_A1')!.exportCheckpoint(),cut.getNeocortex().getNeuron('Sensory_A1')!.exportCheckpoint());
 assert.ok(on.cells.some((c,i)=>Math.abs(c.afterMv-off.cells[i].afterMv)>1e-6));
 assert.ok(on.cells.every(c=>c.afterAtp<c.beforeAtp));
 assert.ok(on.cells.every(c=>Number.isFinite(c.afterMv)));assert.equal(on.realTimeEquivalent,false);
 assert.equal(on.frames,32);assert.equal(on.cellSimulationMs,1000);assert.equal(on.selectedClockAligned,true);
 assert.equal(active.getNeocortex().getNeuron('Sensory_A1')!.getState().injectedCurrent,0);
});
test('initial silence has zero channel drive; per-person ears and cells remain isolated',()=>{
 const brain=new OrganicBrain(),other=new OrganicBrain(),ear=new OrganicEar(),before=other.getNeocortex().exportMembraneCheckpoint();
 const silent=ear.process(new Float32Array(16000),brain);
 assert.ok(silent.peakChannelDrive.every(x=>x===0));assert.equal(silent.summedInjectedCurrentNa,0);
 assert.deepEqual(other.getNeocortex().exportMembraneCheckpoint(),before);assert.equal(new OrganicEar().exportState(),undefined);
});
test('ear adaptation and target membranes continue exactly after JSON restoration',()=>{
 const a=new OrganicBrain(),b=new OrganicBrain(),ea=new OrganicEar(),eb=new OrganicEar();ea.process(tone(),a);
 eb.importState(JSON.parse(JSON.stringify(ea.exportState())));b.getNeocortex().importMembraneCheckpoint(JSON.parse(JSON.stringify(a.getNeocortex().exportMembraneCheckpoint())));
 assert.deepEqual(ea.process(tone(900),a),eb.process(tone(900),b));assert.deepEqual(ea.exportState(),eb.exportState());
 const before=ea.exportState(),mem=a.getNeocortex().exportMembraneCheckpoint();
 const bad=structuredClone(before)!;bad.channels[0].r1=NaN;assert.throws(()=>ea.importState(bad));assert.deepEqual(ea.exportState(),before);
 assert.throws(()=>ea.process(new Float32Array([NaN]),a));assert.deepEqual(a.getNeocortex().exportMembraneCheckpoint(),mem);
});
test('integrated audio processing preserves old references and rolls back all selected owners on failure',()=>{
 const brain=new OrganicBrain(),cog=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain)),signal=tone();
 const heard=cog.processAudio(signal,digest(signal),'song');assert.equal(heard.earBrainConnection.connected,true);
 assert.equal(heard.auditorySource,'organic-ear-owned-relay');assert.equal(heard.earBrainConnection.meaningUnderstood,false);
 const before=cog.exportState(),mem=brain.getNeocortex().exportMembraneCheckpoint();
 assert.throws(()=>cog.processAudio(signal,digest(signal),'voice'));
 assert.deepEqual(cog.exportState(),before);assert.deepEqual(brain.getNeocortex().exportMembraneCheckpoint(),mem);
 const invalid=structuredClone(before);invalid.organicEar!.channels[0].adaptation=2;assert.throws(()=>cog.importState(invalid));assert.deepEqual(cog.exportState(),before);
});
test('late target validation failure leaves filters, references and both live membranes unchanged',()=>{
 const brain=new OrganicBrain(),cog=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain)),signal=tone();
 const before=cog.exportState(),mem=brain.getNeocortex().exportMembraneCheckpoint();
 const cell=brain.getNeocortex().getNeuron('Sensory_A2')!,validate=cell.validateCheckpoint;
 cell.validateCheckpoint=()=>{throw new Error('injected late failure');};
 try{assert.throws(()=>cog.processAudio(signal,digest(signal),'song'));}
 finally{cell.validateCheckpoint=validate;}
 assert.deepEqual(cog.exportState(),before);assert.deepEqual(brain.getNeocortex().exportMembraneCheckpoint(),mem);
});
test('maximum accepted recording is bounded and reports compressed cell timing honestly',()=>{
 const report=new OrganicEar().process(tone(500,20),new OrganicBrain(),{timingMode:'legacy-compressed'});
 assert.equal(report.frames,625);assert.equal(report.cellSimulationMs,125);assert.equal(report.audioSeconds,20);
 assert.ok(report.cells.every(c=>Number.isFinite(c.afterMv)));assert.equal(report.meaningUnderstood,false);
});
