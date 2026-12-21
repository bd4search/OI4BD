import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicBodySystemEngine,type OrganicBodySystemInput} from '../OrganicBodySystemEngine';
import {NeurovascularUnit} from '../NeurovascularUnit';
import {OrganicBrain} from '../OrganicBrain';
const input=():OrganicBodySystemInput=>({dtMs:10,activity:.2,stress:.1,energyIntake:.3,fluidIntake:.2,
 autonomicOutput:.1,endocrineOutput:-.1,respiratoryDrive:.2,temperatureDrive:.1,sleep:0});

test('invalid organ-body drives reject before clock, nutrient proxy or organ state can change',()=>{
 const body=new OrganicBodySystemEngine();body.step(input());const before=body.exportCheckpoint();
 for(const key of Object.keys(input()) as Array<keyof OrganicBodySystemInput>)for(const value of [NaN,Infinity,undefined]){
  assert.throws(()=>body.step({...input(),[key]:value} as OrganicBodySystemInput));
  assert.deepEqual(body.exportCheckpoint(),before);
 }
 assert.throws(()=>body.step({...input(),dtMs:0,energyIntake:NaN}));assert.deepEqual(body.exportCheckpoint(),before);
 assert.deepEqual(body.step({...input(),dtMs:0}),before.state);
});

test('vascular zero-time call preserves accepted imported flow and all hidden state exactly',()=>{
 const vessel=new NeurovascularUnit(),cp=vessel.exportCheckpoint();
 // Accepted legacy dynamics need not satisfy the next positive-step steady
 // diameter/flow formula. Zero elapsed time must not silently project them.
 cp.runtime.currentCBF=60;vessel.importCheckpoint(cp);
 const before=vessel.exportCheckpoint(),reported=vessel.getState();
 assert.deepEqual(vessel.step(1,.8,0),reported);assert.deepEqual(vessel.exportCheckpoint(),before);
 assert.equal(reported.cerebralBloodFlowMlPerMin,60);
 const detached=vessel.getState();detached.cerebralBloodFlowMlPerMin=0;
 assert.equal(vessel.getState().cerebralBloodFlowMlPerMin,60);
 for(const args of [[NaN,.1,0],[1,NaN,0],[1,.1,-1]]){
  assert.throws(()=>vessel.step(...args as [number,number,number]));assert.deepEqual(vessel.exportCheckpoint(),before);
 }
});

test('vascular positive-time continuation is reproducible after checkpoint and reset stays canonical',()=>{
 const a=new NeurovascularUnit(),b=new NeurovascularUnit();a.step(.8,.2,2);b.importCheckpoint(a.exportCheckpoint());
 for(const dt of [.01,.1,1])assert.deepEqual(a.step(.6,.1,dt),b.step(.6,.1,dt));
 b.reset();assert.deepEqual(b.exportCheckpoint(),new NeurovascularUnit().exportCheckpoint());
});

test('controller rejects malformed body frame before any clock, energy, network history or organ can advance',()=>{
 const brain=new OrganicBrain();brain.step(.1);const before=brain.captureSelectedPhysicalCheckpoint(),report=brain.exportState().state;
 for(const body of [null,[],{energyIntake:NaN},{fluidIntake:Infinity},{temperatureDrive:'not-a-number'}]){
  assert.throws(()=>brain.step(.1,new Map(),0,.8,{},{},body),/body frame/);
  assert.deepEqual(brain.captureSelectedPhysicalCheckpoint(),before);assert.deepEqual(brain.exportState().state,report);
 }
 // Preserve the previous explicitly converted numeric input compatibility.
 brain.step(.1,new Map(),0,.8,{},{},{energyIntake:'0.2'});assert.equal(brain.getOwnedClockReport().aligned,true);
});
