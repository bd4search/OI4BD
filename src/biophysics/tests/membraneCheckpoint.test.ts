import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellMembrane } from '../CellMembrane';
import { CellularSubstrate } from '../CellularSubstrate';
import { OrganicBrain } from '../OrganicBrain';
import { IonGates } from '../IonGates';
import { Astrocyte } from '../Astrocyte';
import { Mitochondria } from '../Mitochondria';

function active() {
  const cell = new CellMembrane();
  cell.setGpcrLigandConcentrationUm(1.2);
  cell.injectCurrent(2);
  for (let i = 0; i < 40; i++) cell.step(.02);
  cell.getMitochondria().receiveLactateMolecules(9);
  cell.getMitochondria().advanceMetabolism(.2, { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 });
  return cell;
}
test('membrane JSON checkpoint restores all owned state and exact continuation with active signalling', () => {
  const a = active(), b = new CellMembrane(), cp = JSON.parse(JSON.stringify(a.exportCheckpoint()));
  b.importCheckpoint(cp);
  assert.deepEqual(b.exportCheckpoint(), cp);
  assert.deepEqual(b.getState(), a.getState());
  assert.deepEqual(b.step(0), a.step(0));
  for (let i = 0; i < 100; i++) {
    a.injectCurrent(i % 7 / 10); b.injectCurrent(i % 7 / 10);
    assert.deepEqual(b.step(.02), a.step(.02));
    assert.deepEqual(b.exportCheckpoint(), a.exportCheckpoint());
  }
});
test('manual signalling overrides and passive geometry survive restore', () => {
  for (const mode of ['gq', 'plc', 'passive']) {
    const config = mode === 'passive' ? { activeChannelsEnabled: false, passiveParameters: { capacitanceNf: 1, leakConductanceUs: .3, restingPotentialMv: -65 } } : {};
    const a = new CellMembrane(config), b = new CellMembrane(config);
    if (mode === 'gq') a.setGqReceptorActivation(.7);
    if (mode === 'plc') a.setPhospholipaseCActivation(.6);
    a.step(.1); b.importCheckpoint(a.exportCheckpoint());
    for (let i = 0; i < 20; i++) assert.deepEqual(a.step(.02), b.step(.02));
  }
});
test('corrupt gates, chemicals, duplicate ATP owners, nonfinite values and config fail atomically', () => {
  const cell = active(), before = cell.exportCheckpoint();
  const mutations = [
    (cp: typeof before) => { cp.children.ionGates.m = 1.1; },
    (cp: typeof before) => { cp.children.cellularSubstrate.state.intracellular.Ca = -1; },
    (cp: typeof before) => { cp.children.mitochondria.energy.atpUnits -= 1; },
    (cp: typeof before) => { cp.children.gpcrReceptor.activeFraction = 2; },
    (cp: typeof before) => { cp.runtime.timeMs += 1; },
    (cp: typeof before) => { cp.results.lastPumpResult.atpUnitsConsumed = NaN; },
    (cp: typeof before) => { cp.config.surfaceAreaUm2 += 1; },
  ];
  for (const change of mutations) {
    const cp = structuredClone(before); change(cp);
    assert.throws(() => cell.importCheckpoint(cp));
    assert.deepEqual(cell.exportCheckpoint(), before);
  }
});
test('export/import is detached and two neuron owners cannot share mutable storage', () => {
  const a = active(), b = new CellMembrane(), cp = a.exportCheckpoint();
  b.importCheckpoint(cp);
  const before = b.exportCheckpoint();
  cp.children.cellularSubstrate.state.intracellular.Na = 999;
  cp.results.lastPumpResult.atpUnitsConsumed = 999;
  a.step(.1);
  assert.deepEqual(b.exportCheckpoint(), before);
});
test('substrate rejects impossible charge and gate checkpoint rejects nonfinite channels', () => {
  const substrate = new CellularSubstrate(), cp = substrate.exportCheckpoint();
  cp.state.totalChargePicoCoulombs += 1;
  assert.throws(() => substrate.importCheckpoint(cp));
  const gate = new IonGates(), gc = gate.exportCheckpoint(); gc.params.ENa = Infinity;
  assert.throws(() => gate.importCheckpoint(gc));
});
test('last invalid neuron cannot partially hydrate circuit', () => {
  const circuit = new OrganicBrain().getNeocortex(), before = circuit.exportMembraneCheckpoint(), cp = structuredClone(before);
  cp.neurons[0].checkpoint.runtime.injectedCurrentNanoAmps = 2;
  cp.neurons.at(-1)!.checkpoint.children.gqProtein.activeFraction = -1;
  assert.throws(() => circuit.importMembraneCheckpoint(cp));
  assert.deepEqual(circuit.exportMembraneCheckpoint(), before);
});
test('astrocyte fuel, buffering and transmitter state restore and continue without duplicated transfer', () => {
  const a = new Astrocyte(), b = new Astrocyte(), neuron = new Mitochondria();
  neuron.consumeDirectAtp(3000);
  a.supplyGlucose(3, 1); a.shuttleLactateToNeuron(neuron, .1);
  a.accumulateExtracellularPotassium(.2); a.bufferPotassium(.1);
  a.absorbSynapticGlutamate(.01, .1);
  b.importCheckpoint(JSON.parse(JSON.stringify(a.exportCheckpoint())));
  assert.deepEqual(a.exportCheckpoint(), b.exportCheckpoint());
  for (let i = 0; i < 100; i++) {
    a.supplyGlucose(.1, .7); b.supplyGlucose(.1, .7);
    assert.equal(a.bufferPotassium(.1), b.bufferPotassium(.1));
    assert.equal(a.convertGlutamine(.1), b.convertGlutamine(.1));
    assert.deepEqual(a.exportCheckpoint(), b.exportCheckpoint());
  }
});
test('corrupt glial carbon state cannot partly restore neurons or overwrite glia', () => {
  const circuit = new OrganicBrain().getNeocortex(), before = circuit.exportMembraneCheckpoint();
  const cp = structuredClone(before); cp.neurons[0].checkpoint.runtime.injectedCurrentNanoAmps = 4;
  cp.astrocyte.state.lactatePoolMolecules += 1;
  assert.throws(() => circuit.importMembraneCheckpoint(cp));
  assert.deepEqual(circuit.exportMembraneCheckpoint(), before);
});
