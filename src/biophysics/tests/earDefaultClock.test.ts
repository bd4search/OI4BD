import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicEar} from '../OrganicEar';
import {OrganicBrain} from '../OrganicBrain';
const tone=(n=16000)=>Float32Array.from({length:n},(_,i)=>.4*Math.sin(2*Math.PI*400*i/16000));
test('default ear advances actual sensory owner clocks for every audio sample',()=>{
 const ear=new OrganicEar(),brain=new OrganicBrain();
 const report=ear.process(tone(16017),brain);
 assert.equal(report.timingMode,'aligned');assert.equal(report.selectedClockAligned,true);
 assert.equal(report.cellSimulationMs,16017/16);assert.equal(report.auditoryNerve.simulationMs,16017/16);
 for(const cell of report.cells)assert.ok(Math.abs(cell.afterTimeMs-cell.beforeTimeMs-16017/16)<1e-5);
 assert.equal(report.meaningUnderstood,false);assert.equal(report.calibratedHumanEar,false);
});
test('compressed clock is an explicit compatibility opt-in, never the default',()=>{
 const report=new OrganicEar().process(tone(),new OrganicBrain(),{timingMode:'legacy-compressed'});
 assert.equal(report.cellSimulationMs,6.4);assert.equal(report.audioSeconds,1);
 assert.equal(report.selectedClockAligned,false);assert.equal(report.realTimeEquivalent,false);
});
test('default and explicit aligned paths produce identical selected-owner results',()=>{
 const a=new OrganicEar(),b=new OrganicEar(),ba=new OrganicBrain(),bb=new OrganicBrain();
 assert.deepEqual(a.process(tone(),ba),b.process(tone(),bb,{timingMode:'aligned'}));
 assert.deepEqual(a.exportState(),b.exportState());
 assert.deepEqual(ba.getNeocortex().exportMembraneCheckpoint(),bb.getNeocortex().exportMembraneCheckpoint());
});
test('invalid timing mode fails before ear or brain membrane state changes',()=>{
 const ear=new OrganicEar(),brain=new OrganicBrain(),before=brain.getNeocortex().exportMembraneCheckpoint();
 assert.throws(()=>ear.process(tone(),brain,{timingMode:'bogus' as any}),/Invalid ear timing mode/);
 assert.equal(ear.exportState(),undefined);assert.deepEqual(brain.getNeocortex().exportMembraneCheckpoint(),before);
});
