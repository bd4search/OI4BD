import assert from 'node:assert/strict';
import {test} from 'node:test';
import {AuditoryNerveBank} from '../AuditoryNerveBank';
import {OrganicEar} from '../OrganicEar';
import {OrganicBrain} from '../OrganicBrain';
import {VocalFeedbackLoop} from '../VocalFeedbackLoop';
import {neutralVocalControls} from '../ReducedVocalTract';
const drive=(v:number)=>new Array(16).fill(v);
const tone=()=>Float32Array.from({length:16000},(_,i)=>.4*Math.sin(2*Math.PI*400*i/16000));
test('nerve has actual refractory-constrained spikes and a sample-aligned clock',()=>{
 const bank=new AuditoryNerveBank(),d=drive(1);let last=-100,spikes=0;
 for(let i=0;i<16000;i++)if(bank.tick(d)&1){assert.ok(i-last>=17);last=i;spikes++;}
 const state=bank.exportState();assert.equal(state.sampleCount,16000);assert.equal(state.fibers[0].spikes,spikes);assert.ok(spikes>0&&spikes<1000);
 assert.ok(state.fibers.every(f=>f.pool>0&&f.pool<1));
});
test('silence stays silent, release depletes resource, silence permits recovery',()=>{
 const bank=new AuditoryNerveBank();for(let i=0;i<16000;i++)assert.equal(bank.tick(drive(0)),0);
 for(let i=0;i<16000;i++)bank.tick(drive(1));const low=bank.exportState().fibers[0].pool;
 for(let i=0;i<16000;i++)bank.tick(drive(0));assert.ok(bank.exportState().fibers[0].pool>low);
});
test('nerve JSON restore preserves every following spike, malformed input is atomic',()=>{
 const a=new AuditoryNerveBank(),b=new AuditoryNerveBank();for(let i=0;i<400;i++)a.tick(drive(.8));
 b.importState(JSON.parse(JSON.stringify(a.exportState())));
 for(let i=0;i<1000;i++)assert.equal(a.tick(drive(.5)),b.tick(drive(.5)));
 assert.deepEqual(a.exportState(),b.exportState());const before=a.exportState(),bad=a.exportState();bad.fibers[15].pool=NaN;
 assert.throws(()=>a.importState(bad));assert.throws(()=>a.tick(drive(Infinity)));assert.deepEqual(a.exportState(),before);
});
test('cutting nerve relay removes current; encoder still records input-driven spikes',()=>{
 const on=new OrganicEar().process(tone(),new OrganicBrain()),off=new OrganicEar().process(tone(),new OrganicBrain(),{nerveConnected:false});
 assert.ok(on.auditoryNerve.totalSpikes>0);assert.equal(on.auditoryNerve.totalSpikes,off.auditoryNerve.totalSpikes);
 assert.ok(on.summedInjectedCurrentNa>0);assert.equal(off.summedInjectedCurrentNa,0);
 assert.equal(on.auditoryNerve.simulationMs,1000);assert.equal(on.cellSimulationMs,1000);
});
test('legacy ear checkpoints initialize new nerve at declared boundary; clock corruption fails atomically',()=>{
 const ear=new OrganicEar(),brain=new OrganicBrain();ear.process(tone(),brain);
 const old=ear.exportState()!;delete old.nerve;delete old.nerveStartSample;ear.importState(old);
 const report=ear.process(tone(),brain);assert.equal(report.auditoryNerve.startedAtEarSample,16000);assert.equal(report.auditoryNerve.afterSamples,16000);
 const before=ear.exportState(),bad=ear.exportState()!;bad.nerve!.sampleCount++;
 assert.throws(()=>ear.importState(bad));assert.deepEqual(ear.exportState(),before);
});
test('self-generated waveform enters ear; feedback changes motor state and next pressure',()=>{
 const on=new VocalFeedbackLoop(),off=new VocalFeedbackLoop(),command=neutralVocalControls();
 const a=on.cycle(command),b=off.cycle(command,false);
 assert.ok(a.nerveSpikes>0);assert.ok(a.injectedCurrentSum>0);assert.equal(b.injectedCurrentSum,0);
 assert.notDeepEqual(a.afterMotor,b.afterMotor);assert.notEqual(a.nextPressureForSameCommand,b.nextPressureForSameCommand);
 assert.deepEqual(a.audio,b.audio); // First output identical; feedback affects next command, not the past.
 const secondA=on.cycle(command),secondB=off.cycle(command,false);assert.notEqual(secondA.appliedPressure,secondB.appliedPressure);
 assert.equal(a.meaningUnderstood,false);assert.equal(a.nerveSimulationMs,1000);assert.equal(a.corticalSimulationMs,1000);
});
test('whole selected loop owners resume exactly; late corrupt state or invalid plant control cannot partially commit',()=>{
 const a=new VocalFeedbackLoop(),b=new VocalFeedbackLoop();a.cycle(neutralVocalControls());
 b.importState(JSON.parse(JSON.stringify(a.exportState())));
 assert.deepEqual(a.cycle(neutralVocalControls()),b.cycle(neutralVocalControls()));
 const before=a.exportState(),bad=a.exportState();bad.motor.feedbackCorrection=Infinity;
 assert.throws(()=>a.importState(bad));assert.throws(()=>a.cycle({...neutralVocalControls(),pressure:NaN}));assert.deepEqual(a.exportState(),before);
});
