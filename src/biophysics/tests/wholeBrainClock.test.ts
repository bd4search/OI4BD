import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicBrain} from '../OrganicBrain';
import {OrganicBodySystemEngine} from '../OrganicBodySystemEngine';

const input = (dtMs:number) => ({dtMs,activity:.2,stress:0,energyIntake:0,fluidIntake:0,
  autonomicOutput:0,endocrineOutput:0,respiratoryDrive:.2,temperatureDrive:0,sleep:0});

test('body consumes the requested physical interval, including sub-0.1 ms frames',()=>{
  const body=new OrganicBodySystemEngine();
  for(let i=0;i<10;i++) body.step(input(.01));
  assert.ok(Math.abs(body.getState().timeMs-.1)<1e-12);
});

test('body zero-time is an exact no-op and invalid time cannot mutate state',()=>{
  const body=new OrganicBodySystemEngine(),before=body.getState();
  assert.deepEqual(body.step(input(0)),before);
  for(const dt of [-1,NaN,Infinity]) {
    assert.throws(()=>body.step(input(dt)));
    assert.deepEqual(body.getState(),before);
  }
});

test('whole controller and body consume the same small interval',()=>{
  const brain=new OrganicBrain();
  let state=brain.step(.01);
  for(let i=0;i<9;i++) state=brain.step(.01);
  assert.ok(Math.abs(state.organicBodyState.timeMs-state.timeMs)<1e-12);
  const report=brain.getOwnedClockReport();
  assert.equal(report.aligned,true);
  for(const time of Object.values(report.clocksMs)) assert.ok(Math.abs(time-.1)<1e-10);
  assert.equal(report.allOwnersAudited,false);
  assert.equal(report.humanTimingValidated,false);
});

test('selected-cell advancement is reported as drift without silently catching up other owners',()=>{
  const brain=new OrganicBrain();
  brain.getCorticalRoleNeuron('Sensory_A1')!.step(.2);
  const report=brain.getOwnedClockReport();
  assert.equal(report.aligned,false);
  assert.deepEqual(report.mismatchedOwners,['membrane:Sensory_A1']);
  assert.equal(report.clocksMs.controller,0);
  assert.equal(report.clocksMs.circuit,0);
  assert.equal(report.clocksMs.body,0);
  assert.deepEqual(brain.getOwnedClockReport(),report);
  report.clocksMs.controller=123;
  assert.equal(brain.getOwnedClockReport().clocksMs.controller,0);
  brain.reset();
  assert.equal(brain.getOwnedClockReport().aligned,true);
});

test('subdivision does not multiply body relaxation by the old minimum timestep',()=>{
  const coarse=new OrganicBodySystemEngine(),fine=new OrganicBodySystemEngine();
  coarse.step(input(.1));
  for(let i=0;i<10;i++) fine.step(input(.01));
  // Nonlinear targets are refreshed per frame: this is convergence, not exact partition invariance.
  const a=coarse.getState(),b=fine.getState();
  assert.ok(Math.abs(a.organs.heartRate-b.organs.heartRate)<1e-8);
  assert.ok(Math.abs(a.energyReserve-b.energyReserve)<1e-8);
});
