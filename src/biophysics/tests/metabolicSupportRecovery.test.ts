import assert from 'node:assert/strict';
import {test} from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {CellularEnergyIntegrationEngine} from '../CellularEnergyIntegrationEngine';
import {MitochondrialQualityControlEngine} from '../MitochondrialQualityControlEngine';
import {MetabolicFailureRecoveryEngine} from '../MetabolicFailureRecoveryEngine';
import {NeurovascularCouplingEngine} from '../NeurovascularCouplingEngine';
import {OxygenGlucoseDynamicsEngine} from '../OxygenGlucoseDynamicsEngine';
import {MetabolicStressRecoveryEngine} from '../MetabolicStressRecoveryEngine';
import {NeuralCircuit} from '../NeuralCircuit';
import {NeuralCircuit67to69} from '../NeuralCircuit67to69';
import {OrganicBrain} from '../OrganicBrain';
const json=<T>(value:T):T=>JSON.parse(JSON.stringify(value));
const equal=(a:unknown,b:unknown)=>assert.ok(isDeepStrictEqual(a,b),'Metabolic support state mismatch');
const energy=(dtMs:number,stress:boolean)=>({dtMs,spikeRateHz:stress?90:3,synapticReleaseEvents:stress?18:1,
  calciumLoad:stress?80:2,atpPercentage:stress?15:95,oxygenAvailability:stress?.1:1,glucoseAvailability:stress?.2:1,lactateSupport:.3});
const quality=(dtMs:number,stress:boolean)=>({dtMs,atpPercentage:stress?10:95,membranePotentialFraction:stress?.1:.9,rosFraction:stress?.9:.1,metabolicDemand:stress?.9:.1});
const failure=(dtMs:number,stress:boolean)=>({dtMs,atpPercentage:stress?10:95,oxygenAvailability:stress?.1:1,glucoseAvailability:stress?.1:1,calciumLoad:stress?.9:.1,mitochondrialCapacity:stress?.1:1});
const vascular=(dtMs:number,stress:boolean)=>({dtMs,neuronalActivity:.8,synapticDemand:.6,calciumDemand:.7,astrocyteSupport:.4,metabolicDemand:.8,
  oxygenAvailability:stress?.1:1,glucoseAvailability:stress?.1:1,inflammation:stress?.8:.1,carbonDioxideSignal:.6,attentionGain:1.2});
const oxygen=(dtMs:number,stress:boolean)=>({dtMs,cerebralBloodFlow:.5,oxygenDelivery:stress?.1:.9,glucoseDelivery:stress?.1:.9,
  neuronalActivity:.8,synapticDemand:.6,calciumDemand:.7,astrocyteSupport:.4,mitochondrialCapacity:stress?.2:1,metabolicReserve:stress?.1:.8});
const stressInput=(dtMs:number,stress:boolean)=>({dtMs,energeticSufficiency:stress?.1:.9,metabolicDebt:stress?.8:.1,hypoxicStress:stress?.9:.1,
  calciumStress:stress?.8:.1,vascularStress:stress?.8:.1,oxygenAvailability:stress?.1:1,glucoseAvailability:stress?.1:1,
  mitochondrialCapacity:stress?.2:1,inflammatoryLeak:stress?.8:.1,neuronalActivity:.8});
const cases=[
  {create:()=>new CellularEnergyIntegrationEngine(),drive:energy},
  {create:()=>new MitochondrialQualityControlEngine(),drive:quality},
  {create:()=>new MetabolicFailureRecoveryEngine(),drive:failure},
  {create:()=>new NeurovascularCouplingEngine(),drive:vascular},
  {create:()=>new OxygenGlucoseDynamicsEngine(),drive:oxygen},
  {create:()=>new MetabolicStressRecoveryEngine(),drive:stressInput},
];
for(const {create,drive} of cases){
  test(create().constructor.name+': JSON restore preserves stress history and next recovery trajectory',()=>{
    const a=create(),b=create();b.importCheckpoint(json(a.exportCheckpoint()));
    for(let i=0;i<30;i++)a.step(drive(3,true) as any);
    b.importCheckpoint(json(a.exportCheckpoint()));equal(a.exportCheckpoint(),b.exportCheckpoint());
    for(let i=0;i<40;i++)equal(a.step(drive([0,.03,.7,2][i%4],i%4===0) as any),b.step(drive([0,.03,.7,2][i%4],i%4===0) as any));
    b.reset();equal(b.exportCheckpoint(),create().exportCheckpoint());
  });
  test(create().constructor.name+': malformed and nonfinite state rejects without mutation; imports are detached',()=>{
    const o=create();o.step(drive(7,true) as any);const before=o.exportCheckpoint();
    for(const mutate of [(cp:any)=>{cp.schema='future';},(cp:any)=>{cp.extra=1;},(cp:any)=>{cp.state.extra=1;},
      (cp:any)=>{delete cp.state[Object.keys(cp.state)[0]];},
      ...[-1,2,NaN,Infinity].map(value=>(cp:any)=>{cp.state[Object.keys(cp.state)[0]]=value;})]){
      const bad=json(before);mutate(bad);assert.throws(()=>o.importCheckpoint(bad));equal(o.exportCheckpoint(),before);
    }
    const detached=json(before);o.importCheckpoint(detached);
    (detached.state as any)[Object.keys(detached.state)[0]]=999;equal(o.exportCheckpoint(),before);
  });
}

test('restored mitophagy lag affects next healthyFraction without inventing new ATP',()=>{
  const low=new MitochondrialQualityControlEngine(),high=new MitochondrialQualityControlEngine();
  const cp=high.exportCheckpoint();cp.state.mitophagyFraction=1;high.importCheckpoint(cp);
  assert.ok(high.step(quality(1,false)).healthyFraction<low.step(quality(1,false)).healthyFraction);
  assert.equal('atpUnits' in cp.state,false);
});

test('retained failure/recovery lag survives restore and affects the next circuit result',()=>{
  const low=new NeuralCircuit(),high=new NeuralCircuit();low.addNeuron('a');high.addNeuron('a');
  low.step(.1);high.step(.1);const cp=json(high.exportEnergyRegulatorCheckpoint());
  cp.failure.state.failureFraction=1;cp.failure.state.recoveryFraction=0;high.importEnergyRegulatorCheckpoint(cp);
  const a=low.step(.1),b=high.step(.1);
  assert.ok(b.metabolicFailureRecovery.failureFraction>a.metabolicFailureRecovery.failureFraction);
  assert.ok(b.metabolicFailureRecovery.recoveryFraction<a.metabolicFailureRecovery.recoveryFraction);
});

test('energy group binds exact immutable subtype identities and validates last owner before any write',()=>{
  const c=new NeuralCircuit();c.addNeuron('a');c.step(.1);const before=c.exportEnergyRegulatorCheckpoint();
  const bad=json(before);bad.energy.state.stressFraction=.8;bad.failure.state.failureFraction=2;
  assert.throws(()=>c.importEnergyRegulatorCheckpoint(bad));equal(c.exportEnergyRegulatorCheckpoint(),before);
  const wrongSubtype=json(before);wrongSubtype.subtypes[0].profile.axonalGain=3;
  assert.throws(()=>c.importEnergyRegulatorCheckpoint(wrongSubtype));equal(c.exportEnergyRegulatorCheckpoint(),before);
  const other=new NeuralCircuit();other.addNeuron('a',false,'PVInterneuron');other.step(.1);
  assert.throws(()=>other.importEnergyRegulatorCheckpoint(before));
  for(const mutate of [(cp:any)=>{cp.subtypes[0].id='foreign';},(cp:any)=>{cp.subtypes.push(cp.subtypes[0]);},
    (cp:any)=>{cp.anchorTimeMs+=1;},(cp:any)=>{cp.wholeCircuitContinuation=true;},(cp:any)=>{cp.extra=1;}]){
    const invalid=json(before);mutate(invalid);assert.throws(()=>c.importEnergyRegulatorCheckpoint(invalid));equal(c.exportEnergyRegulatorCheckpoint(),before);
  }
});

test('routing checkpoint restores lagged vascular delivery that reaches actual next cellular fuel',()=>{
  const low=new NeuralCircuit67to69(),high=new NeuralCircuit67to69();
  for(const [c,flow] of [[low,0],[high,1]] as const){
    c.addNeuron('a');c.step(.1);const cp=c.exportMetabolicRoutingCheckpoint();
    cp.vascular.state.cerebralBloodFlow=flow;c.importMetabolicRoutingCheckpoint(json(cp));
  }
  const a=low.step(.1).neuronMetabolism.a,b=high.step(.1).neuronMetabolism.a;
  assert.ok(b.deliveredOxygenMolecules>a.deliveredOxygenMolecules);
  assert.ok(b.deliveredGlucoseMolecules>a.deliveredGlucoseMolecules);
});

test('routing group rejects late invalid stress, missing members and foreign anchors atomically',()=>{
  const c=new NeuralCircuit67to69();c.addNeuron('a');c.step(.1);const before=c.exportMetabolicRoutingCheckpoint();
  for(const mutate of [(cp:any)=>{cp.vascular.state.cerebralBloodFlow=0;cp.stress.state.failureRisk=2;},
    (cp:any)=>{cp.anchorTimeMs+=1;},(cp:any)=>{delete cp.oxygenGlucose;},(cp:any)=>{cp.extra=0;}]){
    const bad=json(before);mutate(bad);assert.throws(()=>c.importMetabolicRoutingCheckpoint(bad));equal(c.exportMetabolicRoutingCheckpoint(),before);
  }
  c.getMetabolicStress().step(stressInput(10,true));c.importMetabolicRoutingCheckpoint(json(before));equal(c.exportMetabolicRoutingCheckpoint(),before);
});

test('current selected bundle restores all six regulators, refuses incomplete v4, and has no partial commit on late routing error',()=>{
  const brain=new OrganicBrain();brain.step(.1);const before=json(brain.captureSelectedPhysicalCheckpoint());
  assert.equal(before.schema,'oi.selected-physical-owners.v10');
  brain.getNeocortex().getMitochondrialQualityControl().step(quality(30,true));
  brain.getNeocortex().getMetabolicStress().step(stressInput(30,true));
  brain.restoreSelectedPhysicalCheckpoint(json(before));equal(json(brain.captureSelectedPhysicalCheckpoint()),before);
  const bad=json(before);bad.metabolicSupport.regulators.energy.state.stressFraction=.8;
  bad.metabolicSupport.routing.stress.state.failureRisk=2;
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(bad));equal(json(brain.captureSelectedPhysicalCheckpoint()),before);
  const old:any=json(before);old.schema='oi.selected-physical-owners.v4';delete old.metabolicSupport;
  assert.throws(()=>brain.restoreSelectedPhysicalCheckpoint(old),/explicit migration/);
  equal(json(brain.captureSelectedPhysicalCheckpoint()),before);
  assert.throws(()=>new OrganicBrain().restoreSelectedPhysicalCheckpoint(before),/anchor/);
});

test('owner inventory classifies new energy/routing roots but never declares whole-circuit closure',()=>{
  const brain=new OrganicBrain();const m=brain.getNeocortex().getRecoveryOwnerManifest();
  for(const id of ['cellularEnergy','mitochondrialQualityControl','metabolicFailureRecovery','neurovascular','oxygenGlucose','metabolicStress']){
    const field=m.fields.find(row=>row.id===id)!;assert.ok(field.checkpointApi.export&&field.checkpointApi.validate&&field.checkpointApi.import);
    assert.equal(m.uncoveredFieldIds.includes(id),false);
  }
  assert.equal(m.wholeCircuitContinuation,false);assert.ok(m.uncoveredFieldIds.includes('cognitiveWorkspace'));
});
