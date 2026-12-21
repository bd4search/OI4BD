import { OrganicBrain } from '../OrganicBrain';

const brain=new OrganicBrain();

const baseline=brain.step(50,new Map([
  ['Visual_Afferent',2],
  ['Somatosensory_Afferent',2],
]));

const active=brain.step(50,new Map([
  ['Visual_Afferent',9],
  ['Auditory_Afferent',8],
  ['Somatosensory_Afferent',8],
]),0.35,0.95,{},{},{
  energyIntake:0.7,
  fluidIntake:0.6,
  temperatureDrive:0.15,
});

const body=active.organicBodyState;
const organs=body.organs;

const checks=[
  ['brain/body clocks aligned',Math.abs(active.timeMs-body.timeMs)<1e-9],
  ['heart state bounded',organs.heartRate>=0&&organs.heartRate<=1&&organs.cardiacOutput>=0&&organs.cardiacOutput<=1],
  ['lung state bounded',organs.ventilation>=0&&organs.ventilation<=1&&organs.oxygenSaturation>=0&&organs.oxygenSaturation<=1],
  ['kidney state bounded',organs.renalFiltration>=0&&organs.renalFiltration<=1&&organs.electrolyteBalance>=0&&organs.electrolyteBalance<=1],
  ['liver state bounded',organs.hepaticMetabolicCapacity>=0&&organs.hepaticMetabolicCapacity<=1],
  ['pancreas state bounded',organs.pancreaticInsulin>=0&&organs.pancreaticInsulin<=1&&organs.pancreaticGlucagon>=0&&organs.pancreaticGlucagon<=1],
  ['gut state bounded',organs.gutAbsorption>=0&&organs.gutAbsorption<=1&&organs.nutrientAvailability>=0&&organs.nutrientAvailability<=1],
  ['endocrine state bounded',organs.cortisol>=0&&organs.cortisol<=1&&organs.vasopressin>=0&&organs.vasopressin<=1],
  ['interoception active',active.interoceptiveState.interoceptiveArousal>=0],
  ['brain-body loop active',active.brainBodyClosedLoopState.brainBodyCoupling>0],
  ['homeostasis bounded',active.brainBodyHomeostasisState.homeostaticStability>=0&&active.brainBodyHomeostasisState.homeostaticStability<=1],
  ['organism integration bounded',active.wholeOrganismHomeostasisState.organismicIntegration>=0&&active.wholeOrganismHomeostasisState.organismicIntegration<=1],
  ['whole brain body coupling bounded',active.wholeBrainIntegrationState.brainBodyCoupling>=0&&active.wholeBrainIntegrationState.brainBodyCoupling<=1],
  ['body response changes',Math.abs(body.energyReserve-baseline.organicBodyState.energyReserve)>1e-6||Math.abs(body.organs.cardiacOutput-baseline.organicBodyState.organs.cardiacOutput)>1e-6],
];

for(const [name,ok] of checks) if(!ok) throw new Error(`Phase 4 body verification failed: ${name}`);

brain.setSleepState(true);
const sleep=brain.step(50,new Map(),0,0.3);
if(sleep.organicBodyState.timeMs!==sleep.timeMs) throw new Error('Phase 4 sleep body clock drift');
if(sleep.wholeOrganismHomeostasisState.wholeOrganismStability<0||sleep.wholeOrganismHomeostasisState.wholeOrganismStability>1){
  throw new Error('Phase 4 sleep homeostasis out of bounds');
}

brain.reset();
const reset=brain.step(50);
if(reset.timeMs!==50||reset.organicBodyState.timeMs!==50) throw new Error('Phase 4 reset failed');

console.log('PHASE 4 ORGANIC BODY CLOSED-LOOP VERIFICATION: PASS');
console.log(JSON.stringify({
  timeMs:active.timeMs,
  heart:organs.cardiacOutput,
  oxygen:organs.oxygenSaturation,
  glucose:body.glucose,
  hydration:body.hydration,
  fatigue:body.fatigue,
  interoception:active.interoceptiveState.interoceptiveArousal,
  brainBodyCoupling:active.brainBodyClosedLoopState.brainBodyCoupling,
  organismicIntegration:active.wholeOrganismHomeostasisState.organismicIntegration,
},null,2));
