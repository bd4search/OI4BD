import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellularSubstrate } from '../CellularSubstrate';
import { CellMembrane } from '../CellMembrane';
import { PhosphoinositideSynthesis } from '../PhosphoinositideSynthesis';
import { NeuralCircuit } from '../NeuralCircuit';
import { OrganicBrain } from '../OrganicBrain';

const config = { initialPiUm: 50, initialPi4pUm: 5, pi4pCapacityUm: 20, pi4KinasePerMs: .001,
  pip5KinasePerMs: .01, targetPip2Um: 20 };
const close = (actual: number, expected: number) =>
  assert.ok(Math.abs(actual - expected) < 1e-8 * Math.max(1, Math.abs(expected)), `${actual} != ${expected}`);
const recycling = { dagKinasePerMs: .01, cdpDagSynthasePerMs: .01,
  piSynthasePerMs: .01, initialCtpUm: 1, initialInositolUm: 1 };
const regeneration = { cmpKinasePerMs: .01, ndpKinasePerMs: .01,
  ip2PhosphatasePerMs: .01, ip1PhosphatasePerMs: .01 };

test('two kinase stages conserve the supplied lipid and charge one ATP per phosphorylation', () => {
  const substrate = new CellularSubstrate();
  substrate.hydrolyzePip2(15);
  const synthesis = new PhosphoinositideSynthesis(config);
  const before = substrate.getState();
  let first = 0, second = 0;
  for (let i = 0; i < 1000; i++) {
    const result = synthesis.step(substrate, .1);
    first += result.piPhosphorylatedUm;
    second += result.pip2SynthesizedUm;
  }
  const after = substrate.getState();
  const pools = synthesis.exportCheckpoint();
  close(pools.piUm + pools.pi4pUm + after.pip2ConcentrationUm + after.dagConcentrationUm, 75);
  close(before.atpUnits - after.atpUnits, (first + second) * 60.2214076);
  close(after.totalAtpConsumed - before.totalAtpConsumed, before.atpUnits - after.atpUnits);
  assert.ok(after.pip2ConcentrationUm > before.pip2ConcentrationUm);
  assert.ok(after.pip2ConcentrationUm <= config.targetPip2Um);
});

test('precursor depletion and absent ATP limit synthesis without creating lipid', () => {
  const empty = new CellularSubstrate({ baselineAtpUnits: 0 });
  const synthesis = new PhosphoinositideSynthesis(config);
  empty.hydrolyzePip2(20);
  const before = synthesis.exportCheckpoint();
  assert.deepEqual(synthesis.step(empty, 100), { piPhosphorylatedUm: 0, pip2SynthesizedUm: 0, atpUnitsConsumed: 0 });
  assert.deepEqual(synthesis.exportCheckpoint(), before);
  const supplied = new CellularSubstrate();
  supplied.hydrolyzePip2(20);
  const finite = new PhosphoinositideSynthesis({ ...config, initialPiUm: 1, initialPi4pUm: 0 });
  finite.step(supplied, 1e6);
  close(supplied.getState().pip2ConcentrationUm, 1);
  close(finite.step(supplied, 1e6).pip2SynthesizedUm, 0);
  assert.throws(() => synthesis.step(empty, -1));
  assert.deepEqual(synthesis.exportCheckpoint(), before);
});

test('a full PI4P pool prevents unused precursor conversion and ATP drain', () => {
  const substrate = new CellularSubstrate();
  const synthesis = new PhosphoinositideSynthesis({ ...config, pi4pCapacityUm: config.initialPi4pUm });
  const before = substrate.getState();
  const pools = synthesis.exportCheckpoint();
  assert.deepEqual(synthesis.step(substrate, 30000),
    { piPhosphorylatedUm: 0, pip2SynthesizedUm: 0, atpUnitsConsumed: 0 });
  assert.deepEqual(substrate.getState(), before);
  assert.deepEqual(synthesis.exportCheckpoint(), pools);
  assert.throws(() => new PhosphoinositideSynthesis({ ...config, pi4pCapacityUm: 1 }));
});

test('DAG recycling consumes explicit ATP, CTP and inositol and conserves the lipid backbone', () => {
  const substrate = new CellularSubstrate();
  substrate.hydrolyzePip2(1);
  const synthesis = new PhosphoinositideSynthesis({
    ...config, initialPiUm: 0, initialPi4pUm: 0, recycling,
  });
  const before = substrate.getState();
  synthesis.step(substrate, 1e6);
  const state = synthesis.exportCheckpoint(), after = substrate.getState();
  close(after.dagConcentrationUm, 0);
  close(after.pip2ConcentrationUm, 20);
  close(before.atpUnits - after.atpUnits, 3 * 60.2214076);
  close(state.recycling!.ctpUm, 0);
  close(state.recycling!.inositolUm, 0);
  close(state.recycling!.cmpUm, 1);
  close(state.recycling!.pyrophosphateUm, 1);
  synthesis.validateLipidTotal(substrate);
  const restored = new PhosphoinositideSynthesis({ ...config, initialPiUm: 0, initialPi4pUm: 0, recycling });
  restored.importCheckpoint(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored.exportCheckpoint(), state);
});

test('recycling cannot make PI without CTP or inositol', () => {
  for (const missing of ['initialCtpUm', 'initialInositolUm'] as const) {
    const substrate = new CellularSubstrate();
    substrate.hydrolyzePip2(1);
    const synthesis = new PhosphoinositideSynthesis({ ...config, initialPiUm: 0, initialPi4pUm: 0,
      recycling: { ...recycling, [missing]: 0 } });
    synthesis.step(substrate, 1e6);
    close(substrate.getState().pip2ConcentrationUm, 19);
    synthesis.validateLipidTotal(substrate);
  }
});

test('CMP salvage spends two ATP and IP3 dephosphorylation returns its inositol ring', () => {
  const substrate = new CellularSubstrate();
  substrate.hydrolyzePip2(1);
  const synthesis = new PhosphoinositideSynthesis({ ...config, initialPiUm: 0, initialPi4pUm: 0,
    recycling: { ...recycling, regeneration } });
  synthesis.step(substrate, 1e6);
  const before = substrate.getState();
  synthesis.receiveIp3Degradation(substrate.decayIp3(1));
  synthesis.step(substrate, 1e6);
  const checkpoint = synthesis.exportCheckpoint();
  close(before.atpUnits - substrate.getState().atpUnits, 2 * 60.2214076);
  close(checkpoint.recycling!.ctpUm, 1);
  close(checkpoint.recycling!.cmpUm, 0);
  close(checkpoint.recycling!.inositolUm, 1);
  close(checkpoint.regeneration!.ctpRegeneratedUm, 1);
  close(checkpoint.regeneration!.inositolReturnedUm, 1);
  synthesis.validateLipidTotal(substrate);
  synthesis.importCheckpoint(JSON.parse(JSON.stringify(checkpoint)));
});

test('without ATP, phosphate removal proceeds but CMP cannot become CTP', () => {
  const substrate = new CellularSubstrate();
  substrate.hydrolyzePip2(1);
  const synthesis = new PhosphoinositideSynthesis({ ...config, initialPiUm: 0, initialPi4pUm: 0,
    recycling: { ...recycling, regeneration } });
  synthesis.step(substrate, 1e6);
  substrate.consumeAtp(10000);
  synthesis.receiveIp3Degradation(substrate.decayIp3(1));
  synthesis.step(substrate, 1e6);
  const checkpoint = synthesis.exportCheckpoint();
  close(checkpoint.recycling!.ctpUm, 0);
  close(checkpoint.recycling!.cmpUm, 1);
  close(checkpoint.recycling!.inositolUm, 1);
  close(substrate.getState().atpUnits, 0);
  synthesis.validateLipidTotal(substrate);
});

test('real membrane routes IP3 decay into recovery and rejects corrupted regeneration atomically', () => {
  const membraneConfig = { phosphoinositideSynthesis: { ...config, recycling: { ...recycling, regeneration } } };
  const cell = new CellMembrane(membraneConfig);
  cell.setGpcrLigandConcentrationUm(1);
  cell.step(10);
  const checkpoint = cell.exportCheckpoint();
  assert.ok(checkpoint.children.phosphoinositideSynthesis!.regeneration!.ip2Um > 0);
  const copy = new CellMembrane(membraneConfig);
  copy.importCheckpoint(JSON.parse(JSON.stringify(checkpoint)));
  assert.deepEqual(cell.step(1), copy.step(1));
  const before = cell.exportCheckpoint();
  const invalid = structuredClone(before);
  invalid.children.phosphoinositideSynthesis!.regeneration!.ip1Um += 1;
  assert.throws(() => cell.importCheckpoint(invalid), /inositol conservation/);
  assert.deepEqual(cell.exportCheckpoint(), before);
});

test('configured mitochondrial throughput remains fuel limited and uses the common ATP ledger', () => {
  const supplied = new CellMembrane({ metabolicSupply: {
    regenerationRatePerSec: 1000, oxygenDeliveryMoleculesPerMs: 2400, glucoseDeliveryMoleculesPerMs: 400,
  } });
  const restricted = new CellMembrane({ metabolicSupply: {
    regenerationRatePerSec: 1000, oxygenDeliveryMoleculesPerMs: 60, glucoseDeliveryMoleculesPerMs: 10,
  } });
  for (const cell of [supplied, restricted]) cell.getCellularSubstrate().consumeAtp(100);
  const delivery = { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 };
  close(supplied.getMitochondria().advanceMetabolism(100, delivery).atpUnitsGenerated, 100);
  close(restricted.getMitochondria().advanceMetabolism(100, delivery).atpUnitsGenerated, 3);
  const copy = new CellMembrane(supplied.getConfig());
  copy.importCheckpoint(JSON.parse(JSON.stringify(supplied.exportCheckpoint())));
  assert.deepEqual(copy.exportCheckpoint(), supplied.exportCheckpoint());
});

test('many small ATP transfers account for the actual stored amounts without cumulative energy drift', () => {
  const substrate = new CellularSubstrate();
  for (let i = 0; i < 20000; i++) {
    substrate.consumeAtp(1e-8);
    substrate.regenerateAtp(1);
  }
  const state = substrate.getState();
  assert.equal(state.atpUnits, 10000);
  assert.equal(state.totalAtpConsumed, state.totalAtpRegenerated);
  assert.equal(substrate.consumeAtp(1e-20), 1e-20);
  const copy = new CellularSubstrate();
  copy.importCheckpoint(JSON.parse(JSON.stringify(substrate.exportCheckpoint())));
  substrate.consumeAtp(.01);
  copy.consumeAtp(.01);
  assert.deepEqual(copy.exportCheckpoint(), substrate.exportCheckpoint());
});

test('ATP numerical compensation preserves zero-time calls and upgrades legacy membrane checkpoints', () => {
  const cell = new CellMembrane();
  const substrate = cell.getCellularSubstrate();
  substrate.consumeAtp(1e-8);
  const before = cell.exportCheckpoint();
  substrate.consumeAtp(0);
  substrate.regenerateAtp(0);
  cell.step(0);
  assert.deepEqual(cell.exportCheckpoint(), before);
  const legacy = JSON.parse(JSON.stringify(before));
  for (const key of ['atpRoundingUnits', 'atpConsumedRoundingUnits', 'atpRegeneratedRoundingUnits']) {
    delete legacy.children.cellularSubstrate.state[key];
    delete legacy.children.mitochondria.energy[key];
  }
  const restored = new CellMembrane();
  restored.importCheckpoint(legacy);
  assert.equal(restored.exportCheckpoint().children.cellularSubstrate.state.atpRoundingUnits, 0);
  const invalid = structuredClone(before);
  invalid.children.mitochondria.energy.atpRoundingUnits = 1;
  assert.throws(() => cell.importCheckpoint(invalid));
  assert.deepEqual(cell.exportCheckpoint(), before);
});

test('recycling state validation cannot partly restore a membrane or invent lipid', () => {
  const cell = new CellMembrane({ phosphoinositideSynthesis: { ...config, recycling } });
  cell.step(.1);
  const checkpoint = cell.exportCheckpoint();
  const invalid = structuredClone(checkpoint);
  invalid.children.phosphoinositideSynthesis!.recycling!.paUm += 1;
  assert.throws(() => cell.importCheckpoint(invalid), /lipid checkpoint/);
  assert.deepEqual(cell.exportCheckpoint(), checkpoint);
  const copy = new CellMembrane(cell.getConfig());
  copy.importCheckpoint(JSON.parse(JSON.stringify(checkpoint)));
  assert.deepEqual(cell.step(.1), copy.step(.1));
});

test('membrane synthesis checkpoints resume the next event and reject malformed pools atomically', () => {
  const membraneConfig = { phosphoinositideSynthesis: config };
  const cell = new CellMembrane(membraneConfig);
  cell.setGpcrLigandConcentrationUm(1);
  cell.step(2);
  const checkpoint = JSON.parse(JSON.stringify(cell.exportCheckpoint()));
  const restored = new CellMembrane(membraneConfig);
  restored.importCheckpoint(checkpoint);
  assert.deepEqual(cell.step(1), restored.step(1));
  assert.deepEqual(cell.exportCheckpoint(), restored.exportCheckpoint());
  const before = cell.exportCheckpoint();
  checkpoint.children.phosphoinositideSynthesis.piUm = 1000;
  assert.throws(() => cell.importCheckpoint(checkpoint));
  assert.deepEqual(cell.exportCheckpoint(), before);
  cell.reset();
  close(cell.exportCheckpoint().children.phosphoinositideSynthesis!.piUm, config.initialPiUm);
  const legacy = new CellMembrane();
  assert.equal(Object.hasOwn(legacy.exportCheckpoint().children, 'phosphoinositideSynthesis'), false);
  new CellMembrane().importCheckpoint(JSON.parse(JSON.stringify(legacy.exportCheckpoint())));
});

test('the circuit step advances lipid synthesis on its actual membrane owner and shared ATP ledger', () => {
  const circuit = new NeuralCircuit();
  const cell = circuit.addNeuron('sensory', true, undefined, { phosphoinositideSynthesis: config });
  cell.getCellularSubstrate().hydrolyzePip2(10);
  const before = cell.getCellularSubstrateState();
  circuit.step(.1);
  const after = cell.getCellularSubstrateState();
  assert.ok(after.pip2ConcentrationUm > before.pip2ConcentrationUm);
  close(after.timeMs, .1);
  close(after.atpUnits, before.atpUnits + after.totalAtpRegenerated - before.totalAtpRegenerated -
    (after.totalAtpConsumed - before.totalAtpConsumed));
});

test('the root brain advances its configured synthesis owner with cortical and body clocks', () => {
  const brain = new OrganicBrain({ corticalSubstrate: {
    schema: 'oi.cortical-substrate.v1', id: 'lipid-integration-model', revision: '1',
    source: { dataset: 'software regression', species: 'model', region: 'single cortical owner', tissueContext: 'synthetic' },
    allowModelAssumptions: true,
    neurons: [{ id: 'sensory', sourceCellId: 'test-lipid-owner', excitatory: true, subtype: 'Pyramidal',
      membrane: { electricalParameterization: 'area-density', surfaceAreaUm2: 1200,
        specificCapacitanceUfPerCm2: 1, specificLeakConductanceMsPerCm2: .3,
        phosphoinositideSynthesis: { ...config, recycling: { ...recycling, regeneration } },
        metabolicSupply: { regenerationRatePerSec: 1000,
          oxygenDeliveryMoleculesPerMs: 2400, glucoseDeliveryMoleculesPerMs: 400 } },
      evidence: { kind: 'model-assumption', source: 'finite precursor test', conditions: 'specified pools and rates' } }],
    connections: [],
  } });
  const cell = brain.getNeocortex().getNeuron('sensory')!;
  cell.getCellularSubstrate().hydrolyzePip2(10);
  const before = cell.getCellularSubstrateState();
  brain.step(.1, new Map([['sensory', 0]]));
  const after = cell.getCellularSubstrateState();
  assert.ok(after.pip2ConcentrationUm > before.pip2ConcentrationUm);
  assert.equal(brain.getOwnedClockReport().aligned, true);
  close(after.timeMs, brain.getOwnedClockReport().clocksMs.controller);
  assert.ok(cell.exportCheckpoint().children.phosphoinositideSynthesis);
  assert.ok(cell.exportCheckpoint().children.phosphoinositideSynthesis!.recycling!.cmpUm > 0);
  assert.ok(cell.exportCheckpoint().children.phosphoinositideSynthesis!.regeneration!.ip2Um > 0);
});
