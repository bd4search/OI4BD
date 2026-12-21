import assert from 'node:assert/strict';
import {test} from 'node:test';
import {OrganicBrain} from '../OrganicBrain';
import {OrganicBodyStateEngine} from '../OrganicBodyStateEngine';
import {InteroceptiveEncodingEngine} from '../InteroceptiveEncodingEngine';
import {BrainBodyClosedLoopEngine} from '../BrainBodyClosedLoopEngine';
import {WholeOrganismHomeostasisEngine} from '../WholeOrganismHomeostasisEngine';
import {BrainBodyHomeostasisEngine} from '../BrainBodyHomeostasisEngine';
import {WholeSystemHomeostasisEngine} from '../WholeSystemHomeostasisEngine';
import {validateElapsedMs} from '../elapsedTime';

const body={timeMs:0,cardiovascularLoad:.3,respiratoryLoad:.2,oxygenAvailability:.9,
 carbonDioxideLoad:.1,glucoseAvailability:.7,energyReserve:.8,hydration:.8,electrolyteBalance:.9,
 temperatureStability:.9,metabolicDemand:.2,fatigue:.1,recoveryCapacity:.8,bodyHomeostaticError:.2,bodyStateStability:.8};
const intero={timeMs:0,cardiovascularSignal:.2,respiratorySignal:.2,energySignal:.2,hydrationSignal:.2,
 temperatureSignal:.1,electrolyteSignal:.1,fatigueSignal:.1,interoceptivePredictionError:.2,interoceptiveArousal:.2,interoceptiveCoherence:.7};
const loop={timeMs:0,interoceptiveDrive:.2,autonomicDrive:.2,endocrineDrive:.2,homeostaticCorrection:.7,
 bodyResponse:.2,brainBodyCoupling:.7,closedLoopStability:.7,allostaticLoad:.1};
function runner<I extends {dtMs:number}, S extends object>(engine:{step(i:I):S}, input:I) {
 return (dtMs:number)=>engine.step({...input,dtMs});
}
const cases=[
 {name:'body proxy',make:()=>runner(new OrganicBodyStateEngine(),{dtMs:0,activity:.2,stress:.1,energyIntake:0,
 fluidIntake:0,respiratoryDrive:.2,metabolicDemand:.2,temperatureDrive:0,autonomicOutput:.2})},
 {name:'interoception',make:()=>runner(new InteroceptiveEncodingEngine(),{dtMs:0,body,brainHomeostasis:.7,stressSignal:.1,predictionPrecision:.8})},
 {name:'brain-body loop',make:()=>runner(new BrainBodyClosedLoopEngine(),{dtMs:0,body,interoception:intero,
 brainHomeostasis:.7,arousal:.2,autonomicBias:.2,endocrineBias:.2,actionDrive:.2})},
 {name:'organism homeostasis',make:()=>runner(new WholeOrganismHomeostasisEngine(),{dtMs:0,body,interoception:intero,
 loop,brainHomeostasis:.7,metabolicSupport:.7,sleepState:0})},
 {name:'brain homeostasis',make:()=>runner(new BrainBodyHomeostasisEngine(),{dtMs:0,energyAvailability:.7,glucoseAvailability:.7,
 osmolarity:.5,temperature:.5,cardiovascularControl:.5,respiratoryControl:.5,sympatheticOutput:.2,parasympatheticOutput:.5,
 interoceptiveSalience:.2,hypothalamicError:.1,endocrineOutput:.5,cortisol:.2,vasopressin:.2,thyroidAxis:.5,sleepFraction:0,metabolicStress:.2})},
 {name:'system homeostasis',make:()=>runner(new WholeSystemHomeostasisEngine(),{dtMs:0,cellularEnergy:.8,metabolicReserve:.7,
 metabolicStress:.2,homeostaticStability:.8,allostaticLoad:.1,brainBodyFeedback:.2,endocrineBalance:.7,autonomicBalance:.7,
 networkIntegration:.6,networkSegregation:.5,globalStateGain:.6,predictiveError:.2,recoveryState:.7})},
];
for(const {name,make} of cases) {
 test(`${name}: zero time and invalid intervals cannot advance state`,()=>{
  const run=make(),before=run(.01);
  assert.deepEqual(run(0),before);
  for(const dt of [-1,NaN,Infinity]) {
   assert.throws(()=>run(dt));
   assert.deepEqual(run(0),before);
  }
 });
 test(`${name}: small positive interval is not inflated to 0.1 ms`,()=>{
  const small=make()(.01),coarse=make()(.1);
  if('timeMs' in small) assert.equal(small.timeMs,.01);
  assert.notDeepEqual(small,coarse);
 });
}
const analyticControls=[
 {field:'cardiovascularLoad',initial:0,target:.175,tau:500},
 {field:'cardiovascularSignal',initial:0,target:.3,tau:260},
 {field:'interoceptiveDrive',initial:0,target:.2,tau:320},
 {field:'energyHomeostasis',initial:0,target:.74,tau:520},
 {field:'energyBalance',initial:.5,target:1,tau:220},
 {field:'energyStability',initial:0,target:.77,tau:260},
];
cases.forEach(({name,make},index)=>test(`${name}: relaxation agrees with independent elapsed-time equation`,()=>{
 const {field,initial,target,tau}=analyticControls[index];
 const read=(state:object)=>Number((state as Record<string,number>)[field]);
 const coarse=make(),fine=make(),dt=.1;
 const expected=target+(initial-target)*Math.exp(-dt/tau);
 assert.ok(Math.abs(read(coarse(dt))-expected)<1e-14);
 let state=fine(.01);
 for(let i=0;i<9;i++) state=fine(.01);
 assert.ok(Math.abs(read(state)-expected)<1e-14);
}));
test('elapsed-time validation rejects overflow and never imposes a minimum timestep',()=>{
 assert.equal(validateElapsedMs(1e-12),1e-12);
 assert.equal(validateElapsedMs(0),0);
 assert.throws(()=>validateElapsedMs(Number.MAX_VALUE,Number.MAX_VALUE));
 assert.throws(()=>validateElapsedMs(.1,NaN));
});
test('live brain controller and its reported regional clocks share the requested interval',()=>{
 const brain=new OrganicBrain();
 for(const dt of [.01,.02,.07]) {
  const s=brain.step(dt);
  for(const owner of [s.interoceptiveState,s.brainBodyClosedLoopState,s.wholeOrganismHomeostasisState,
   s.cortexState.organicBody,s.cortexState.interoceptiveEncoding,s.cortexState.brainBodyClosedLoop,
   s.cortexState.wholeOrganismHomeostasis]) assert.ok(Math.abs(owner.timeMs-s.timeMs)<1e-9);
 }
});
