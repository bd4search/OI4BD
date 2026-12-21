import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {CerebrospinalFluid} from '../CerebrospinalFluid';
import {GlymphaticEngine} from '../GlymphaticEngine';
import {NeuromodulatorSystem} from '../NeuromodulatorSystem';
import {BloodBrainBarrier} from '../BloodBrainBarrier';
import {EpendymalCellLayer} from '../EpendymalCellLayer';
import {ExtracellularMatrix} from '../ExtracellularMatrix';
import {NeuralCircuit} from '../NeuralCircuit';
import {OrganicBrain} from '../OrganicBrain';
import {BrainStateControlEngine} from '../BrainStateControlEngine';
import {CorticalMicrocircuitEngine} from '../CorticalMicrocircuitEngine';
import {ThalamocorticalRelayEngine} from '../ThalamocorticalRelayEngine';
import {NeurovascularUnit} from '../NeurovascularUnit';
const json=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Fluid support state mismatch');

test('CSF restores depleted ion sink and pressure/flow without executing a step',()=>{
  const a=new CerebrospinalFluid(),b=new CerebrospinalFluid();
  a.step(9,10);for(let i=0;i<20;i++)a.absorbExcessIons(5);
  assert.ok(a.getState().electrolyteSinkCapacity<100);
  b.importCheckpoint(json(a.exportCheckpoint()));equal(a.getState(),b.getState());
  for(let i=0;i<30;i++){
    equal(a.absorbExcessIons(i%4),b.absorbExcessIons(i%4));
    a.replenishSink(3);b.replenishSink(3);equal(a.step(i%3,.4),b.step(i%3,.4));
  }
});

test('glymphatic hidden peak, sleep, AQP4 and CSF coupling continue after JSON restore',()=>{
  const a=new GlymphaticEngine(),b=new GlymphaticEngine();
  a.depositMetabolicWaste(50);a.setSleepState(true);a.setAquaporin4Polarization(.4);a.coupleToCSF(.13);a.step(100);
  b.importCheckpoint(json(a.exportCheckpoint()));equal(a.getState(),b.getState());
  assert.ok(b.getState().clearanceEfficiencyPercentage>0);
  for(let i=0;i<30;i++){a.step(2);b.step(2);equal(a.getState(),b.getState());}
  assert.ok(b.exportCheckpoint().runtime.peakWasteRecorded>b.getState().wasteLevelUnits);
});

test('restored clearance coupling and neuromodulator levels causally change next actual outputs',()=>{
  const a=new GlymphaticEngine(),b=new GlymphaticEngine();a.depositMetabolicWaste(20);
  const cp=json(a.exportCheckpoint());b.importCheckpoint(cp);b.coupleToCSF(0);
  a.step(10);b.step(10);assert.ok(a.getState().wasteLevelUnits<b.getState().wasteLevelUnits);
  const n=new NeuromodulatorSystem(),m=new NeuromodulatorSystem();n.triggerRewardBurst(3);n.triggerAttentionPulse(2);n.triggerArousalSurge(2);
  m.importCheckpoint(json(n.exportCheckpoint()));assert.ok(m.getLevels().dopamineUm>1);
  assert.ok(m.getExcitabilityGain()>new NeuromodulatorSystem().getExcitabilityGain());
  for(let i=0;i<30;i++)equal(n.step(.7),m.step(.7));
});

for(const [name,create,drive] of [
  ['BBB',()=>new BloodBrainBarrier(),(o:BloodBrainBarrier)=>o.step(.2,.6,.3)],
  ['ependymal',()=>new EpendymalCellLayer(),(o:EpendymalCellLayer)=>o.step(.2,.6,.3)],
  ['ECM',()=>new ExtracellularMatrix(),(o:ExtracellularMatrix)=>o.step(.2,.6,.3)],
] as const)test(name+' reduced owner retains reset and driven states',()=>{
  const a=create(),b=create();b.importCheckpoint(json(a.exportCheckpoint()));
  for(let i=0;i<30;i++)(drive as (o:any)=>unknown)(a);
  b.importCheckpoint(json(a.exportCheckpoint()));equal(a.getState(),b.getState());
  equal((drive as (o:any)=>unknown)(a),(drive as (o:any)=>unknown)(b));
  b.reset();equal(b.exportCheckpoint(),create().exportCheckpoint());
});

for(const create of [()=>new CerebrospinalFluid(),()=>new GlymphaticEngine(),()=>new NeuromodulatorSystem(),
  ()=>new BrainStateControlEngine(),()=>new CorticalMicrocircuitEngine(),()=>new ThalamocorticalRelayEngine(),()=>new NeurovascularUnit(),
  ()=>new BloodBrainBarrier(),()=>new EpendymalCellLayer(),()=>new ExtracellularMatrix()])
test(create().constructor.name+': malformed snapshots reject without mutation; export/import detached',()=>{
  const o=create(),before=o.exportCheckpoint();
  for(const change of [(cp:any)=>{cp.schema='future';},(cp:any)=>{cp.extra=1;},
    (cp:any)=>{const s=cp.runtime??cp.state??cp.levels;s[Object.keys(s).find(k=>typeof s[k]==='number')!]=NaN;},
    (cp:any)=>{const s=cp.runtime??cp.state??cp.levels;delete s[Object.keys(s)[0]];}]){
    const bad=json(before);change(bad);assert.throws(()=>o.importCheckpoint(bad));equal(o.exportCheckpoint(),before);
  }
  const detached=json(before);o.importCheckpoint(detached);
  const s=(detached as any).runtime??(detached as any).state??(detached as any).levels;
  s[Object.keys(s)[0]]=999;equal(o.exportCheckpoint(),before);o.reset();equal(o.exportCheckpoint(),create().exportCheckpoint());
});

test('configuration, impossible peak, flow and negative concentrations fail closed',()=>{
  const g=new GlymphaticEngine();assert.throws(()=>g.importCheckpoint(new GlymphaticEngine({sleepClearanceRate:3}).exportCheckpoint()));
  const cp=g.exportCheckpoint();cp.runtime.wasteLevelUnits=1;assert.throws(()=>g.importCheckpoint(cp));
  const c=new CerebrospinalFluid(),cc=c.exportCheckpoint();cc.state.csfFlowRateMlPerMin=10;assert.throws(()=>c.importCheckpoint(cc));
  const n=new NeuromodulatorSystem(),nc=n.exportCheckpoint();nc.levels.dopamineUm=-1;assert.throws(()=>n.importCheckpoint(nc));
  nc.levels.dopamineUm=0;nc.config.decayTauMs=10;assert.throws(()=>n.importCheckpoint(nc));
});

test('regional controls retain dynamic sleep/burst/tonic enums and gains above one',()=>{
  const a=new BrainStateControlEngine(),b=new BrainStateControlEngine();
  const input={dtMs:1,dopamineUm:1,serotoninUm:1,acetylcholineUm:1,norepinephrineUm:1,thetaPower:1,gammaPower:1,sleepFraction:1};
  a.step(input);b.importCheckpoint(json(a.exportCheckpoint()));equal(a.getState(),b.getState());
  assert.equal(b.getState().state,'sleep');assert.ok(b.getState().signalToNoiseGain>1);
  equal(a.step({...input,sleepFraction:0}),b.step({...input,sleepFraction:0}));
  const relay=new ThalamocorticalRelayEngine(),copy=new ThalamocorticalRelayEngine();
  for(const vm of [-100,-50]){
    relay.step({dtMs:1,sensoryDrive:1,corticothalamicFeedback:1,neuromodulatoryGain:2.5,sleepFraction:vm===-100?1:0,membranePotentialMv:vm});
    copy.importCheckpoint(json(relay.exportCheckpoint()));equal(relay.getState(),copy.getState());
    assert.equal(copy.getState().relayMode,vm===-100?'burst':'tonic');assert.equal(copy.getState().corticothalamicGain,1.75);
  }
  const micro=new CorticalMicrocircuitEngine(),mc=new CorticalMicrocircuitEngine();
  const mi={dtMs:1,pyramidalActivity:1,pvActivity:0,sstActivity:0,vipActivity:1,recurrentExcitation:.5};
  micro.step(mi);mc.importCheckpoint(json(micro.exportCheckpoint()));assert.ok(mc.getState().gainControl>1);
  equal(micro.step(mi),mc.step(mi));
  const bad:any=json(a.exportCheckpoint());bad.state.state='dreamed-up';assert.throws(()=>a.importCheckpoint(bad));
  const rb:any=json(relay.exportCheckpoint());rb.state.relayMode='dreamed-up';assert.throws(()=>relay.importCheckpoint(rb));
});

test('vascular checkpoint preserves retained perfusion, not a stale derived glucose report',()=>{
  const a=new NeurovascularUnit(),b=new NeurovascularUnit();a.step(1,1,2);
  b.importCheckpoint(json(a.exportCheckpoint()));assert.ok(b.getPerfusionGain()>1);
  equal(a.getPerfusionGain(),b.getPerfusionGain());
  for(let i=0;i<30;i++)equal(a.step(i%2,.3,.4),b.step(i%2,.3,.4));
  const bad=json(b.exportCheckpoint());bad.config.baselineCBF=60;assert.throws(()=>b.importCheckpoint(bad));
  const cp=b.exportCheckpoint();cp.runtime.currentCBF=0;assert.throws(()=>b.importCheckpoint(cp));
});

test('circuit support group validates last owner before importing first and binds existing clock',()=>{
  const c=new NeuralCircuit();c.addNeuron('a');c.step(.1);const before=c.exportFluidSupportCheckpoint();
  const bad=json(before);bad.csf.state.electrolyteSinkCapacity=40;bad.ecm.state.hyaluronan=2;
  assert.throws(()=>c.importFluidSupportCheckpoint(bad));equal(c.exportFluidSupportCheckpoint(),before);
  const future=json(before);future.anchorTimeMs+=1;assert.throws(()=>c.importFluidSupportCheckpoint(future));
  c.getCSF().absorbExcessIons(4);c.getNeuromodulatorSystem().triggerRewardBurst(3);
  c.importFluidSupportCheckpoint(json(before));equal(c.exportFluidSupportCheckpoint(),before);
});

test('current selected bundle restores distinct controller/cortex owners; late invalid fluid data cannot partially rewind',()=>{
  const b=new OrganicBrain();b.step(.1);
  b.getCSF().absorbExcessIons(3);b.getNeocortex().getCSF().absorbExcessIons(5);
  b.getGlymphatic().depositMetabolicWaste(10);b.getNeocortex().getGlymphatic().depositMetabolicWaste(20);
  const before=json(b.captureSelectedPhysicalCheckpoint());assert.equal(before.schema,'oi.selected-physical-owners.v10');
  assert.notDeepEqual(before.fluidSupport.controller.csf,before.fluidSupport.cortex.csf);
  b.getCSF().absorbExcessIons(4);b.getNeocortex().getGlymphatic().depositMetabolicWaste(2);
  b.restoreSelectedPhysicalCheckpoint(json(before));equal(json(b.captureSelectedPhysicalCheckpoint()),before);
  const bad=json(before);bad.fluidSupport.cortex.csf.state.electrolyteSinkCapacity=45;
  bad.fluidSupport.controller.neuromodulators.levels.dopamineUm=-1;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(bad));equal(json(b.captureSelectedPhysicalCheckpoint()),before);
  const sleep=json(before);sleep.fluidSupport.controller.glymphatic.runtime.isSleeping=true;
  assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(sleep),/sleep context/);
  for(const schema of ['v1','v2','v3']){
    const old:any=json(before);old.schema='oi.selected-physical-owners.'+schema;delete old.fluidSupport;
    assert.throws(()=>b.restoreSelectedPhysicalCheckpoint(old),/explicit migration/);
  }
  equal(json(b.captureSelectedPhysicalCheckpoint()),before);
});

test('restored vascular perfusion changes next actual cellular fuel, while late invalid vascular state is atomic',()=>{
  const low=new OrganicBrain(),high=new OrganicBrain();
  for(const [brain,flow] of [[low,35],[high,125]] as const){
    brain.step(.1);const cp=json(brain.captureSelectedPhysicalCheckpoint());
    cp.fluidSupport.controller.neurovascular.runtime.currentCBF=flow;
    brain.restoreSelectedPhysicalCheckpoint(cp);
  }
  const a=low.step(.1).cortexState.neuronMetabolism.Sensory_A1;
  const b=high.step(.1).cortexState.neuronMetabolism.Sensory_A1;
  assert.ok(b.deliveredGlucoseMolecules>a.deliveredGlucoseMolecules);
  assert.ok(b.deliveredOxygenMolecules>a.deliveredOxygenMolecules);
  const before=json(high.captureSelectedPhysicalCheckpoint()),bad=json(before);
  bad.fluidSupport.cortex.csf.state.electrolyteSinkCapacity=40;
  bad.fluidSupport.controller.neurovascular.runtime.currentCBF=0;
  assert.throws(()=>high.restoreSelectedPhysicalCheckpoint(bad));
  equal(json(high.captureSelectedPhysicalCheckpoint()),before);
});

test('sleep-context joint recovery preserves both distinct glymphatic owners without catch-up',()=>{
  const brain=new OrganicBrain();brain.step(.1);brain.setSleepState(true);
  brain.getGlymphatic().depositMetabolicWaste(10);brain.getNeocortex().getGlymphatic().depositMetabolicWaste(30);
  const cp=json(brain.captureSelectedPhysicalCheckpoint());
  brain.getGlymphatic().step(1);brain.restoreSelectedPhysicalCheckpoint(cp);
  equal(json(brain.captureSelectedPhysicalCheckpoint()),cp);
  assert.equal(cp.fluidSupport.controller.glymphatic.runtime.isSleeping,true);
  assert.equal(cp.fluidSupport.cortex.glymphatic.runtime.isSleeping,true);
});
