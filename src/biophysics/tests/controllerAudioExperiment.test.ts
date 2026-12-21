import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicEar} from '../OrganicEar';
import {OrganicBrain} from '../OrganicBrain';

const tone=(length=512)=>Float32Array.from({length},(_,n)=>.5*Math.sin(2*Math.PI*440*n/16000));

test('disposable ear advances actual controller, circuit, body and every cortical membrane by the audio interval',()=>{
 const ear=new OrganicEar(),liveBrain=new OrganicBrain();
 const liveBefore=liveBrain.exportCorticalMembraneCheckpoint();
 const result=ear.processControllerExperiment(tone(513)); // final partial 1/16 ms frame
 assert.equal(result.afterClocks.aligned,true);
 for(const t of Object.values(result.afterClocks.clocksMs))assert.ok(Math.abs(t-513/16)<1e-6);
 assert.equal(result.afterBody.timeMs,513/16);
 assert.equal(result.report.controllerCoupling?.steps,33);
 assert.ok(result.report.controllerCoupling!.requestedCurrentIntegralNaMs>0);
 assert.notDeepEqual(result.afterBody,result.beforeBody);
 assert.ok(result.report.cells.every(c=>Math.abs(c.afterTimeMs-c.beforeTimeMs-513/16)<1e-6));
 assert.equal(ear.exportState(),undefined);
 assert.ok(Object.values(liveBrain.getOwnedClockReport().clocksMs).every(t=>t===0));
 assert.deepEqual(liveBrain.exportCorticalMembraneCheckpoint(),liveBefore);
 assert.equal(result.liveAccountModified,false);
 assert.equal(result.fullRecoveryAvailable,false);
 assert.equal(result.energyConservationValidated,false);
 assert.equal(result.allOwnersAudited,false);
 assert.equal(result.report.meaningUnderstood,false);
});

test('nerve/route/cortical cuts remove requested input without freezing the body clock',()=>{
 const active=new OrganicEar().processControllerExperiment(tone());
 for(const option of [{nerveConnected:false},{routingCut:0},{connected:false}]){
  const result=new OrganicEar().processControllerExperiment(tone(),option);
  assert.ok(result.report.auditoryNerve.totalSpikes>0);
  assert.equal(result.report.controllerCoupling!.requestedCurrentIntegralNaMs,0);
  assert.equal(result.afterClocks.aligned,true);
  assert.equal(result.afterBody.timeMs,32);
  assert.ok(result.report.cells.some((c,i)=>Math.abs(c.afterMv-active.report.cells[i].afterMv)>1e-8));
 }
});

test('disposable runs are deterministic and do not consume an existing ear checkpoint',()=>{
 const ear=new OrganicEar();
 ear.process(tone(16000),new OrganicBrain(),{timingMode:'legacy-compressed'});
 const before=ear.exportState();
 const a=ear.processControllerExperiment(tone(192)),b=ear.processControllerExperiment(tone(192));
 assert.deepEqual(a,b);
 assert.deepEqual(ear.exportState(),before);
});

test('invalid or over-budget audio cannot mutate caller ear state',()=>{
 const ear=new OrganicEar();
 for(const samples of [tone(1601),new Float32Array(),new Float32Array([NaN])]){
  assert.throws(()=>ear.processControllerExperiment(samples));
  assert.equal(ear.exportState(),undefined);
 }
 assert.throws(()=>ear.processControllerExperiment(tone(),{routingCut:4}));
 assert.equal(ear.exportState(),undefined);
 assert.throws(()=>ear.process(tone(512),new OrganicBrain()),/1 to 20 seconds/);
});
