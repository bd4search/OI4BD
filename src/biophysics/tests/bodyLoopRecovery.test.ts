import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicBrain} from '../OrganicBrain';
import {OrganicBodySystemEngine} from '../OrganicBodySystemEngine';
import {InteroceptiveEncodingEngine} from '../InteroceptiveEncodingEngine';
import {BrainBodyClosedLoopEngine} from '../BrainBodyClosedLoopEngine';
import {BrainBodyHomeostasisEngine} from '../BrainBodyHomeostasisEngine';
import {WholeOrganismHomeostasisEngine} from '../WholeOrganismHomeostasisEngine';
import {captureBodyLoop,restoreBodyLoop,type BodyLoopOwners} from '../BodyLoopRecovery';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
const make=():BodyLoopOwners=>({body:new OrganicBodySystemEngine(),interoception:new InteroceptiveEncodingEngine(),
 closedLoop:new BrainBodyClosedLoopEngine(),brainHomeostasis:new BrainBodyHomeostasisEngine(),organism:new WholeOrganismHomeostasisEngine()});
const bodyInput=(dtMs:number)=>({dtMs,activity:.4,stress:.2,energyIntake:.1,fluidIntake:.1,
 autonomicOutput:.2,endocrineOutput:.1,respiratoryDrive:.3,temperatureDrive:.05,sleep:0});

// Only these five actual owners, with prescribed external brain drives. This is
// NOT a replacement controller or a test of whole-brain reconstruction.
function drive(o:BodyLoopOwners,dtMs:number,index:number){
 const b=o.body.getState(),stress=index%7/10;
 const sensed={timeMs:b.timeMs,cardiovascularLoad:b.organs.cardiacOutput,respiratoryLoad:b.organs.ventilation,
  oxygenAvailability:b.organs.oxygenSaturation,carbonDioxideLoad:b.organs.carbonDioxide,glucoseAvailability:b.glucose,
  energyReserve:b.energyReserve,hydration:b.hydration,electrolyteBalance:b.organs.electrolyteBalance,
  temperatureStability:1-Math.abs(b.organs.bodyTemperature-.55),metabolicDemand:b.metabolicDemand,fatigue:b.fatigue,
  recoveryCapacity:1-b.fatigue,bodyHomeostaticError:b.homeostaticError,bodyStateStability:1-b.homeostaticError};
 const n=o.interoception.step({dtMs,body:sensed,brainHomeostasis:.7,stressSignal:stress,predictionPrecision:.8});
 const loop=o.closedLoop.step({dtMs,body:sensed,interoception:n,brainHomeostasis:.7,arousal:stress,
  autonomicBias:.2,endocrineBias:.3,actionDrive:.4});
 o.brainHomeostasis.step({dtMs,energyAvailability:b.energyReserve,glucoseAvailability:b.glucose,
  osmolarity:b.hydration,temperature:b.organs.bodyTemperature,cardiovascularControl:b.organs.cardiacOutput,
  respiratoryControl:b.organs.ventilation,sympatheticOutput:stress,parasympatheticOutput:1-stress,
  interoceptiveSalience:n.interoceptiveArousal,hypothalamicError:b.homeostaticError,endocrineOutput:b.organs.cortisol,
  cortisol:b.organs.cortisol,vasopressin:b.organs.vasopressin,thyroidAxis:b.organs.thyroidDrive,
  sleepFraction:0,metabolicStress:b.inflammatoryLoad});
 o.organism.step({dtMs,body:sensed,interoception:n,loop,brainHomeostasis:.7,metabolicSupport:b.organCoupling,sleepState:0});
 o.body.step({...bodyInput(dtMs),stress,autonomicOutput:loop.autonomicDrive*2-1,endocrineOutput:loop.endocrineDrive*2-1});
 return captureBodyLoop(o,o.body.getState().timeMs);
}

test('five coupled physiology owners continue exactly after JSON restore under the same external drives',()=>{
 const a=make(),b=make();for(let i=0;i<20;i++)drive(a,20,i);
 const cp=json(captureBodyLoop(a,400));restoreBodyLoop(cp,b,400);
 assert.deepEqual(captureBodyLoop(b,400),captureBodyLoop(a,400));
 for(let i=0;i<120;i++)assert.deepEqual(drive(a,[.01,.2,5,20][i%4],i+20),drive(b,[.01,.2,5,20][i%4],i+20));
 cp.body.state.organs.oxygenSaturation=0;assert.notEqual(b.body.getState().organs.oxygenSaturation,0);
});

test('late invalid owner, unknown field and false full-brain claim cannot partially commit',()=>{
 const a=make(),b=make();drive(a,1,3);drive(b,1,1);
 const cp=captureBodyLoop(a,1),before=captureBodyLoop(b,1);
 const late=json(cp);late.organism.state.organismicIntegration=2;
 const extra=json(cp) as any;extra.brainHomeostasis.state.unowned=1;
 const claim=json(cp) as any;claim.allBrainOwnersIncluded=true;
 for(const bad of [late,extra,claim]){assert.throws(()=>restoreBodyLoop(bad,b,1));assert.deepEqual(captureBodyLoop(b,1),before);}
});

test('temporal mismatch is rejected without changing any owner or inventing a controller clock',()=>{
 const a=make();drive(a,.2,2);const cp=captureBodyLoop(a,.2),before=json(cp);
 const mismatch=json(cp);mismatch.closedLoop.state.timeMs+=.1;
 assert.throws(()=>restoreBodyLoop(mismatch,a,.2));
 assert.throws(()=>restoreBodyLoop(cp,a,0));assert.deepEqual(captureBodyLoop(a,.2),before);
});

test('body reset has the same canonical checkpoint shape as a new body',()=>{
 const body=new OrganicBodySystemEngine(),initial=body.exportCheckpoint();body.step(bodyInput(2));body.reset();
 assert.deepEqual(body.exportCheckpoint(),initial);
 const saved=body.exportCheckpoint();body.importCheckpoint(json(saved));saved.state.organs.heartRate=1;
 assert.notEqual(body.getState().organs.heartRate,1);
 const invalid=body.exportCheckpoint() as any;invalid.state.organs.glucose=1;
 assert.throws(()=>body.importCheckpoint(invalid));
});

test('controller can restore its selected body owners at the same cortical clock and refresh its report',()=>{
 const brain=new OrganicBrain();brain.step(.1);const cp=brain.exportBodyLoopCheckpoint();
 const cortical=brain.getNeocortex().exportMembraneCheckpoint();
 brain.getOrganicBody().step(bodyInput(.1)); // selected owner drift, not whole-controller stepping
 assert.equal(brain.getOwnedClockReport().aligned,false);
 brain.importBodyLoopCheckpoint(json(cp));assert.deepEqual(brain.exportBodyLoopCheckpoint(),cp);
 assert.equal(brain.getOwnedClockReport().aligned,true);
 assert.deepEqual(brain.getNeocortex().exportMembraneCheckpoint(),cortical);
 assert.deepEqual(brain.exportState().state.organicBodyState,cp.body.state);
});

test('controller rejects older body state and independently advanced cortical clocks before any mutation',()=>{
 const brain=new OrganicBrain();brain.step(.1);const cp=brain.exportBodyLoopCheckpoint();brain.step(.1);
 const before=brain.exportBodyLoopCheckpoint();assert.throws(()=>brain.importBodyLoopCheckpoint(cp));
 assert.deepEqual(brain.exportBodyLoopCheckpoint(),before);
 brain.getNeocortex().getNeuron('Sensory_A1')!.step(.1);const body=brain.getOrganicBody().exportCheckpoint();
 assert.throws(()=>brain.importBodyLoopCheckpoint(before));assert.throws(()=>brain.exportBodyLoopCheckpoint());
 assert.deepEqual(brain.getOrganicBody().exportCheckpoint(),body);
});

test('clock audit reads actual feedback owner clocks, and a same-anchor bundle can repair their drift',()=>{
 const brain=new OrganicBrain();brain.step(.1);const cp=brain.exportBodyLoopCheckpoint();
 const intero=json(cp.interoception);intero.state.timeMs+=.1;
 brain.getInteroceptiveEncoding().importCheckpoint(intero);
 assert.deepEqual(brain.getOwnedClockReport().mismatchedOwners,['body:interoception']);
 assert.throws(()=>brain.exportBodyLoopCheckpoint());
 brain.importBodyLoopCheckpoint(cp);assert.equal(brain.getOwnedClockReport().aligned,true);
 assert.deepEqual(brain.exportBodyLoopCheckpoint(),cp);
});
