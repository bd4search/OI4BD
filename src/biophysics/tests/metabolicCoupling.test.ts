import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellularRespiration, type CellularRespirationState } from '../CellularRespiration';
import { CellularSubstrate } from '../CellularSubstrate';
import { Mitochondria } from '../Mitochondria';
import { Astrocyte } from '../Astrocyte';
import { NeuralCircuit } from '../NeuralCircuit';
import { NeuralCircuit67to69 } from '../NeuralCircuit67to69';
import { OrganicBrain } from '../OrganicBrain';
import { NeurovascularUnit } from '../NeurovascularUnit';
import { NeurovascularCouplingEngine } from '../NeurovascularCouplingEngine';
import { OxygenGlucoseDynamicsEngine } from '../OxygenGlucoseDynamicsEngine';

const supplied = { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 };
const absent = { oxygenFraction: 0, glucoseFraction: 0, oxidativeCapacity: 1 };
function close(a: number, b: number, tolerance = 1e-8) { assert.ok(Number.isFinite(a) && Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b)), `${a} != ${b}`); }
function conserved(s: CellularRespirationState) {
  close(s.deliveredOxygenMolecules, s.oxygenMolecules + s.oxygenConsumedMolecules);
  close(s.deliveredGlucoseMolecules, s.glucoseMolecules + s.glucoseOxidizedMolecules + s.glucoseFermentedMolecules);
  close(s.receivedLactateMolecules + 2 * s.glucoseFermentedMolecules, s.lactateMolecules + s.lactateOxidizedMolecules);
  close(s.oxygenConsumedMolecules, 6 * s.glucoseOxidizedMolecules + 3 * s.lactateOxidizedMolecules);
  close(6 * s.deliveredGlucoseMolecules + 3 * s.receivedLactateMolecules,
    6 * s.glucoseMolecules + 3 * s.lactateMolecules + s.carbonDioxideProducedMolecules);
  close(s.atpUnitsGenerated * 10000,
    30 * s.glucoseOxidizedMolecules + 2 * s.glucoseFermentedMolecules + 14 * s.lactateOxidizedMolecules);
}
test('no supply or oxygen alone cannot create ATP from empty fuel pools', () => {
  for (const d of [absent, { ...absent, oxygenFraction: 1 }]) {
    const r = new CellularRespiration();
    assert.equal(r.step(10, d, 1).atpUnitsGenerated, 0); conserved(r.getState());
  }
});
test('oxygen-supported glucose oxidation produces more ATP than oxygen-free glycolysis', () => {
  const a = new CellularRespiration(), b = new CellularRespiration();
  const normal = a.step(1, supplied, .02), hypoxic = b.step(1, { ...supplied, oxygenFraction: 0 }, .02);
  close(normal.atpUnitsGenerated, .02); close(hypoxic.atpUnitsGenerated, .002);
  assert.equal(hypoxic.oxidativeAtpUnits, 0);
  assert.ok(normal.atpUnitsGenerated > hypoxic.atpUnitsGenerated);
  conserved(a.getState()); conserved(b.getState());
});
test('mitochondrial blockade stops oxidative ATP but preserves bounded glycolysis', () => {
  const r = new CellularRespiration(), result = r.step(1, { ...supplied, oxidativeCapacity: 0 }, .02);
  assert.equal(result.oxidativeAtpUnits, 0); close(result.glycolyticAtpUnits, .002);
  assert.equal(r.getState().oxygenConsumedMolecules, 0); conserved(r.getState());
});
test('finite reserves support temporary flow loss and then deplete without phantom ATP', () => {
  const r = new CellularRespiration(); r.step(1, supplied, 0);
  assert.ok(r.step(1, absent, .02).atpUnitsGenerated > 0);
  for (let i = 0; i < 100; i++) r.step(1, absent, 1);
  assert.equal(r.step(1, absent, 1).atpUnitsGenerated, 0); conserved(r.getState());
});
test('lactate requires oxygen and oxidation accounts for its carbon and net ATP yield', () => {
  const r = new CellularRespiration(); assert.equal(r.receiveLactate(10), 10);
  assert.equal(r.step(1, absent, 1).atpUnitsGenerated, 0);
  const result = r.step(1, { ...absent, oxygenFraction: 1 }, 1);
  close(result.oxidativeAtpUnits, 10 * 14 / 10000); conserved(r.getState());
});
test('carbon, oxygen and ATP balances survive variable steps, delivery and pathway switching', () => {
  const r = new CellularRespiration();
  for (let i = 0; i < 300; i++) {
    if (i % 13 === 0) r.receiveLactate(i % 17);
    r.step((i % 29) / 10, { oxygenFraction: (i % 7) / 6, glucoseFraction: (i % 11) / 10,
      oxidativeCapacity: (i % 5) / 4 }, (i % 23) / 100);
    conserved(r.getState());
    assert.ok(Object.values(r.getState()).every(x => Number.isFinite(x) && x >= 0));
  }
});
test('full ATP headroom prevents fuel oxidation, capacity-limited uptake is explicit', () => {
  const r = new CellularRespiration({ oxygenCapacityMolecules: 60, glucoseCapacityMolecules: 10 });
  r.step(100, supplied, 0); r.step(100, supplied, 0);
  assert.equal(r.getState().deliveredGlucoseMolecules, 10);
  assert.equal(r.getState().deliveredOxygenMolecules, 60);
  assert.equal(r.getState().glucoseOxidizedMolecules, 0); conserved(r.getState());
});
test('zero time and invalid respiration inputs preserve valid chemical state', () => {
  const r = new CellularRespiration(); r.step(1, supplied, .01); const before = r.getState();
  r.step(0, supplied, 1); assert.deepEqual(r.getState(), before);
  for (const value of [NaN, Infinity, -1]) {
    assert.throws(() => r.step(value, supplied, 1));
    assert.throws(() => r.step(1, { ...supplied, oxygenFraction: value }, 1));
    assert.throws(() => r.receiveLactate(value));
    assert.deepEqual(r.getState(), before);
  }
  assert.throws(() => r.step(1, { ...supplied, glucoseFraction: 2 }, 1));
});
test('respiration credits the same authoritative ATP ledger and reset clears chemical reserves', () => {
  const s = new CellularSubstrate({ baselineAtpUnits: 0 }), m = new Mitochondria(undefined, s);
  const result = m.advanceMetabolism(10, supplied);
  close(s.getState().atpUnits, result.atpUnitsGenerated);
  close(s.getState().totalAtpRegenerated, m.getMetabolicState().atpUnitsGenerated);
  close(m.getState().currentAtp, s.getState().atpUnits);
  assert.ok(m.getKineticSpeedFactor() > .2);
  m.reset(); assert.equal(m.getMetabolicState().deliveredGlucoseMolecules, 0);
  assert.equal(m.getMetabolicState().lactateMolecules, 0);
});
test('glia transfers conserved fuel, never free ATP; receiving capacity limits transfer', () => {
  const a = new Astrocyte(), m = new Mitochondria(); m.setAtpLevel(1000);
  assert.equal(a.shuttleLactateToNeuron(m, 100), 0);
  a.supplyGlucose(100, 1); const delivered = a.shuttleLactateToNeuron(m, 100);
  assert.ok(delivered > 0); assert.equal(m.getState().currentAtp, 1000);
  const s = a.getState();
  close(6 * s.totalGlucoseDeliveredMolecules,
    6 * s.glucosePoolMolecules + 3 * s.lactatePoolMolecules + 3 * s.totalLactateDelivered);
  close(m.getMetabolicState().receivedLactateMolecules, delivered);
  assert.equal(m.advanceMetabolism(100, absent).atpUnitsGenerated, 0);
  assert.ok(m.advanceMetabolism(100, { ...absent, oxygenFraction: 1 }).atpUnitsGenerated > 0);
  conserved(m.getMetabolicState());
});
test('base circuit shares finite glial supply fairly and reports actual per-neuron ATP', () => {
  const c = new NeuralCircuit();
  for (const id of ['a', 'b']) c.addNeuron(id).getMitochondria().setAtpLevel(1000);
  const s = c.step(.1);
  close(s.neuronMetabolism.a.receivedLactateMolecules, s.neuronMetabolism.b.receivedLactateMolecules);
  assert.ok(s.neuronMetabolism.a.atpUnitsGenerated > 0);
  for (const id of ['a', 'b']) {
    close(s.neuronAtpLevels[id], c.getNeuron(id)!.getMitochondria().getState().atpPercentage);
    conserved(s.neuronMetabolism[id]);
  }
});
test('vascular flow and arterial substrate interventions causally control circuit ATP production', () => {
  for (const interruption of ['flow', 'substrate'] as const) {
    const normal = new NeuralCircuit67to69(), stopped = new NeuralCircuit67to69();
    normal.addNeuron('n').getMitochondria().setAtpLevel(1000);
    stopped.addNeuron('n').getMitochondria().setAtpLevel(1000);
    const healthy = normal.step(.1, new Map(), { oxygenGlucose: { cerebralBloodFlow: 1 } });
    const starved = stopped.step(.1, new Map(), interruption === 'flow'
      ? { oxygenGlucose: { cerebralBloodFlow: 0 } }
      : { neurovascular: { oxygenAvailability: 0, glucoseAvailability: 0 } });
    assert.ok(healthy.neuronMetabolism.n.atpUnitsGenerated > 0);
    assert.equal(starved.neuronMetabolism.n.atpUnitsGenerated, 0);
    assert.ok(healthy.neuronAtpLevels.n > starved.neuronAtpLevels.n);
  }
});
test('OrganicBrain body-to-cortex route reaches actual neuronal substrate/ATP ledger', () => {
  const brain = new OrganicBrain(); brain.getNeocortex().getNeuron('Sensory_A1')!.getMitochondria().setAtpLevel(1000);
  const state = brain.step(.1);
  const metabolism = state.cortexState.neuronMetabolism.Sensory_A1;
  assert.ok(metabolism.deliveredGlucoseMolecules > 0 && metabolism.atpUnitsGenerated > 0);
  const blocked = new OrganicBrain(); blocked.getNeocortex().getNeuron('Sensory_A1')!.getMitochondria().setAtpLevel(1000);
  const failed = blocked.step(.1, new Map(), 0, 0, {}, {}, {}, {},
    { neurovascular: { oxygenAvailability: 0, glucoseAvailability: 0 } });
  assert.equal(failed.cortexState.neuronMetabolism.Sensory_A1.atpUnitsGenerated, 0);
});
test('vascular diameter response is stable and subdivision-consistent at controller timescales', () => {
  const a = new NeurovascularUnit(), b = new NeurovascularUnit();
  const once = a.step(1, .2, 20); let refined = b.step(1, .2, .1);
  for (let i = 1; i < 200; i++) refined = b.step(1, .2, .1);
  close(once.capillaryDiameterMicrons, refined.capillaryDiameterMicrons);
  assert.ok(once.capillaryDiameterMicrons <= 6 + (.4 + .1) * 3.5);
  assert.throws(() => a.step(NaN, 0, 1));
});
test('food/fluid input reaches the body slot and next-frame cortical fuel supply', () => {
  const fed = new OrganicBrain(), fasted = new OrganicBrain();
  const a = fed.step(5, new Map(), 0, 0, {}, {}, { energyIntake: 1, fluidIntake: 1 });
  const b = fasted.step(5, new Map(), 0, 0, {}, {}, { energyIntake: 0, fluidIntake: 0 });
  assert.ok(a.organicBodyState.glucose > b.organicBodyState.glucose);
  assert.ok(a.organicBodyState.hydration > b.organicBodyState.hydration);
  const fedNext = fed.step(.1), fastedNext = fasted.step(.1);
  assert.ok(fedNext.cortexState.neuronMetabolism.Sensory_A1.deliveredGlucoseMolecules >
    fastedNext.cortexState.neuronMetabolism.Sensory_A1.deliveredGlucoseMolecules);
});
test('legacy regulatory scores reject invalid time and do not advance at zero time', () => {
  const vascular = new NeurovascularCouplingEngine(), oxygen = new OxygenGlucoseDynamicsEngine();
  const v = { dtMs: 0, neuronalActivity: 1, synapticDemand: 1, calciumDemand: 1, astrocyteSupport: 1,
    metabolicDemand: 1, oxygenAvailability: 1, glucoseAvailability: 1, inflammation: 0, carbonDioxideSignal: 0, attentionGain: 1 };
  assert.deepEqual(vascular.step(v), vascular.getState());
  assert.throws(() => vascular.step({ ...v, dtMs: -1 }));
  const o = { dtMs: 0, cerebralBloodFlow: .5, oxygenDelivery: .5, glucoseDelivery: .5,
    neuronalActivity: 1, synapticDemand: 1, calciumDemand: 1, astrocyteSupport: 1, mitochondrialCapacity: 1, metabolicReserve: 1 };
  assert.deepEqual(oxygen.step(o), oxygen.getState());
  assert.throws(() => oxygen.step({ ...o, dtMs: NaN }));
});
