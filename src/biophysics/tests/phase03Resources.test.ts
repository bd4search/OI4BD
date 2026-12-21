import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CellularRespiration} from '../CellularRespiration';
import {respirationIntervalBudget} from '../RespirationBudget';
import {NeuralCircuit} from '../NeuralCircuit';
import {NeuralCircuit67to69} from '../NeuralCircuit67to69';
import {GlialMetabolicInteractionEngine} from '../GlialMetabolicInteractionEngine';
import {Mitochondria} from '../Mitochondria';
import {OrganicBrain} from '../OrganicBrain';
import {AstrocytePopulationEngine} from '../AstrocytePopulationEngine';

const supplied={oxygenFraction:1,glucoseFraction:1,oxidativeCapacity:1};
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b)),`${a} != ${b}`);
test('actual circuit glia plus neurons close carbon, shuttle and ATP interval budgets',()=>{
  const c=new NeuralCircuit();for(const id of ['a','b'])c.addNeuron(id).getMitochondria().setAtpLevel(1000);
  const snapshot=()=>{
    const glia=c.getAstrocyte().getState();
    const cells=['a','b'].map(id=>c.getNeuron(id)!.getMitochondria());
    const fuel=cells.map(m=>m.getMetabolicState()),energy=cells.map(m=>m.getState());
    return {carbon:6*glia.glucosePoolMolecules+3*glia.lactatePoolMolecules+fuel.reduce((s,x)=>s+6*x.glucoseMolecules+3*x.lactateMolecules,0),
      glucoseIn:glia.totalGlucoseDeliveredMolecules+fuel.reduce((s,x)=>s+x.deliveredGlucoseMolecules,0),
      co2:fuel.reduce((s,x)=>s+x.carbonDioxideProducedMolecules,0),
      sent:glia.totalLactateDelivered,received:fuel.reduce((s,x)=>s+x.receivedLactateMolecules,0),
      atp:energy.reduce((s,x)=>s+x.currentAtp,0),consumed:energy.reduce((s,x)=>s+x.totalAtpConsumed,0),
      generated:energy.reduce((s,x)=>s+x.totalAtpRegenerated,0)};
  };
  for(let i=0;i<20;i++){
    const a=snapshot();c.setMetabolicDelivery({...supplied,oxygenFraction:i%2,glucoseFraction:i%3/2});c.step(.1+(i%3)*.1);const b=snapshot();
    close(6*(b.glucoseIn-a.glucoseIn),b.carbon-a.carbon+b.co2-a.co2);
    close(b.sent-a.sent,b.received-a.received);
    close(b.atp-a.atp,b.generated-a.generated-(b.consumed-a.consumed));
  }
});
test('population glutamine conversion cannot claim neuronal lactate delivery',()=>{
  const p=new AstrocytePopulationEngine();
  for(let i=0;i<3;i++)assert.equal(p.step({dtMs:1,neuronalActivity:0,glutamateLoad:20,metabolicDemand:1}).totalLactateDelivered,0);
  const quiet=p.step({dtMs:1,neuronalActivity:0,glutamateLoad:0,metabolicDemand:1});
  assert.equal(quiet.metabolicSupport,.65);
});
test('interval budget closes for changing supply, transfer, storage and oxidation',()=>{
  const r=new CellularRespiration();
  for(let i=0;i<100;i++){
    const before=r.getState();
    if(i%7===0)r.receiveLactate(2);
    const dt=.1+i%9;
    r.step(dt,{...supplied,oxygenFraction:i%2,glucoseFraction:i%3/2},.01);
    const b=r.getBudgetSince(before,dt);
    assert.equal(b.closed,true,JSON.stringify(b.residuals));
    assert.equal(b.ratesPerMs.deliveredOxygenMolecules,b.intervalAmounts.deliveredOxygenMolecules/dt);
    assert.deepEqual(b.stockAfter.oxygenMolecules,r.getState().oxygenMolecules);
  }
});
test('interval budget detects phantom fuel and ATP without mutating the owner',()=>{
  const r=new CellularRespiration(),before=r.getState();r.step(1,supplied,.01);
  const after=r.getState();
  for(const key of ['glucoseMolecules','atpUnitsGenerated'] as const){
    const corrupted={...after,[key]:after[key]+1};
    assert.equal(respirationIntervalBudget(before,corrupted,1,10000).closed,false);
  }
  assert.deepEqual(r.getState(),after);
});
test('budget rejects reset boundaries and zero-time changes; unchanged zero time is valid',()=>{
  const r=new CellularRespiration(),empty=r.getState();
  assert.equal(r.getBudgetSince(empty,0).closed,true);
  r.step(1,supplied,.01);const beforeReset=r.getState();
  assert.throws(()=>r.getBudgetSince(empty,0));
  r.reset();assert.throws(()=>r.getBudgetSince(beforeReset,1));
});
test('past glial uptake and lactate delivery do not masquerade as current concentration/flux',()=>{
  const c=new NeuralCircuit();c.addNeuron('n');const a=c.getAstrocyte();
  a.absorbSynapticGlutamate(500,10);
  a.supplyGlucose(10,1);const m=new Mitochondria();m.setAtpLevel(1000);
  assert.ok(a.shuttleLactateToNeuron(m,10)>0);
  const s=c.step(.1);
  assert.ok(a.getState().totalGlutamateAbsorbed>0);
  assert.ok(a.getState().totalLactateDelivered>0);
  assert.equal(s.glialMetabolism.extracellularGlutamate,0);
  assert.equal(s.glialMetabolism.astrocyteSupport,0);
});
test('glial zero time and invalid optional signals preserve state',()=>{
  const g=new GlialMetabolicInteractionEngine(),input={dtMs:1,spikeRateHz:10,atpPercentage:70,glutamateMm:2};
  const before=g.step(input);
  assert.deepEqual(g.step({...input,dtMs:0,glutamateMm:20}),before);
  for(const key of ['glutamateMm','extracellularKMm','astrocyteLactateSupport','oligodendrocyteSupport']){
    assert.throws(()=>g.step({...input,[key]:NaN}));assert.deepEqual(g.getState(),before);
  }
});
test('upstream vascular gain cuts real fuel immediately and rescue restores delivery',()=>{
  const c=new NeuralCircuit67to69();c.addNeuron('n').getMitochondria().setAtpLevel(1000);
  const cut=c.step(.1,new Map(),{vascularFlowGain:0});
  assert.equal(cut.neuronMetabolism.n.deliveredOxygenMolecules,0);
  assert.equal(cut.neuronMetabolism.n.atpUnitsGenerated,0);
  const rescue=c.step(.1,new Map(),{vascularFlowGain:1});
  assert.ok(rescue.neuronMetabolism.n.deliveredOxygenMolecules>0);
  assert.ok(rescue.neuronMetabolism.n.atpUnitsGenerated>0);
  assert.throws(()=>c.step(.1,new Map(),{vascularFlowGain:NaN}));
});
test('outer OrganicBrain NVU reaches actual cellular fuel, not only a display',()=>{
  const low=new OrganicBrain(),high=new OrganicBrain();
  for(const [brain,flow] of [[low,35],[high,125]] as const){
    brain.getNeurovascularUnit().importState({cerebralBloodFlowMlPerMin:flow,capillaryDiameterMicrons:6,
      tightJunctionIntegrityPercentage:100,glucoseDeliveryRateMm:4.5,oxygenSaturationPercentage:98});
  }
  const a=low.step(.1).cortexState.neuronMetabolism.Sensory_A1;
  const b=high.step(.1).cortexState.neuronMetabolism.Sensory_A1;
  assert.ok(b.deliveredGlucoseMolecules>a.deliveredGlucoseMolecules);
  assert.ok(b.deliveredOxygenMolecules>a.deliveredOxygenMolecules);
});
