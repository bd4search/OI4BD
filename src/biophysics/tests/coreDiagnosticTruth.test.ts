import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CellMembrane } from '../CellMembrane';
import { CellularSubstrate } from '../CellularSubstrate';
import { NaKAtpase } from '../NaKAtpase';
import { run100msMembraneSimulation } from '../testRunner';
import { run150msActionPotentialSimulation } from '../testRunnerActionPotential';
import { measureConduction, runSaltatoryConductionSimulation, type NodeSpikeRecord } from '../testRunnerSaltatory';
import { formatDiagnosticMetric } from '../../utils/diagnosticFormatting';

test('passive RC runner agrees with its analytic solution across pulse signs and non-dividing dt', () => {
  for (const current of [0, -0.5, 0.3, 0.5, 1.2]) {
    for (const dt of [0.1, 0.3]) {
      const r = run100msMembraneSimulation(dt, current);
      assert.equal(r.passedRestingStability, true);
      assert.equal(r.passedDepolarization, true);
      assert.equal(r.passedPassiveDecay, true);
      assert.equal(r.records.at(-1)!.timeMs, 100);
      assert.ok(Math.abs(r.maxDepolarizedMv - (-70 + current / 0.05 * (1 - Math.exp(-2.5)))) < 1e-6);
      assert.ok(Math.abs(r.finalDecayMv - r.expectedDecayEndMv) < 1e-6);
    }
  }
});

test('invalid/unbounded diagnostic inputs fail immediately rather than hang or fabricate a trace', () => {
  for (const dt of [NaN, Infinity, 0, -1, 0.000001, 2]) {
    assert.throws(() => run100msMembraneSimulation(dt));
    assert.throws(() => run150msActionPotentialSimulation(10, 2, dt));
    assert.throws(() => runSaltatoryConductionSimulation(15, 1.5, 25, dt));
  }
  assert.throws(() => run100msMembraneSimulation(0.1, NaN));
  assert.throws(() => run150msActionPotentialSimulation(10, -1));
  assert.throws(() => runSaltatoryConductionSimulation(Infinity));
  const membrane = new CellMembrane();
  assert.throws(() => membrane.step(NaN));
  assert.throws(() => membrane.injectCurrent(Infinity));
  assert.equal(membrane.getState().timeMs, 0);
});

test('passive RC parameters are explicit, checked and preserved by reset', () => {
  const passiveParameters = { capacitanceNf: 2, leakConductanceUs: 0.1, restingPotentialMv: -72 };
  const membrane = new CellMembrane({ activeChannelsEnabled: false, passiveParameters });
  assert.equal(membrane.getState().timeConstantTauMs, 20);
  membrane.injectCurrent(1);
  membrane.step(1);
  membrane.reset();
  assert.equal(membrane.getState().membranePotentialMv, -72);
  assert.equal(membrane.getState().leakCurrent, 0);
  assert.throws(() => new CellMembrane({ passiveParameters }));
  assert.throws(() => new CellMembrane({ activeChannelsEnabled: false,
    passiveParameters: { ...passiveParameters, capacitanceNf: 0 } }));
});

test('ATP counters use actual substrate consumption/regeneration and reset coherently', () => {
  const substrate = new CellularSubstrate({ maxAtpUnits: 100, baselineAtpUnits: 80 });
  assert.equal(substrate.consumeAtp(20), 20);
  assert.equal(substrate.regenerateAtp(10), 10);
  const s = substrate.getState();
  assert.equal(s.atpUnits, 70);
  assert.equal(s.totalAtpConsumed, 20);
  assert.equal(s.totalAtpRegenerated, 10);
  assert.equal(substrate.consumeAtp(1000), 70);
  assert.equal(substrate.getState().totalAtpConsumed, 90);
  substrate.reset();
  assert.equal(substrate.getState().atpUnits, 80);
  assert.equal(substrate.getState().totalAtpConsumed, 0);
  assert.equal(substrate.getState().totalAtpRegenerated, 0);
});

test('pump demand converts nA ms into pC before Faraday/Avogadro stoichiometry', () => {
  const substrate = new CellularSubstrate();
  const pump = new NaKAtpase({ activityCouplingFraction: 1, baselineCyclesPerMs: 0 });
  const result = pump.pumpFromIonCurrents(substrate, -1, 0, 1);
  const expected = 1e-12 / 96485.33212 * 6.02214076e23 / 3;
  assert.ok(Math.abs(result.requestedCycles - expected) < expected * 1e-12);
  assert.equal(result.sodiumExportedMolecules, result.completedCycles * 3);
  assert.equal(result.potassiumImportedMolecules, result.completedCycles * 2);
  assert.equal(substrate.getState().totalAtpConsumed, result.atpUnitsConsumed);
});

test('action-potential report reads the authoritative ATP ledger and converges on refinement', () => {
  const a = run150msActionPotentialSimulation(10, 2, 0.05);
  const b = run150msActionPotentialSimulation(10, 2, 0.025);
  assert.equal(a.passedSpikeThreshold, true);
  assert.equal(a.passedEnergyDrain, true);
  assert.ok(a.totalAtpConsumed > 0);
  assert.equal(a.totalAtpConsumed, a.totalCellularAtpConsumed);
  assert.equal(a.records.at(-1)!.atpConsumed, a.totalAtpConsumed);
  assert.equal(a.records.at(-1)!.atpUnits, a.atpAfterSpike);
  assert.ok(Math.abs(10000 - a.totalAtpConsumed - a.atpAfterSpike) < 1e-6);
  assert.ok(Math.abs(a.peakVoltageMv - b.peakVoltageMv) < 2);
  assert.equal(run150msActionPotentialSimulation(0, 0).passedSpikeThreshold, false);
});

test('measured cable velocity uses um/ms to m/s, rejecting missing and noncausal arrivals', () => {
  const nodes: NodeSpikeRecord[] = Array.from({ length: 5 }, (_, i) => ({
    nodeIndex: i, positionMicrons: i * 150, peakTimeMs: 1 + i * 0.75,
    peakVoltageMv: 35, passedSpike: true,
  }));
  assert.deepEqual(measureConduction(nodes), { delayMs: 3, velocityMps: 0.2 });
  assert.equal(measureConduction(nodes.map((n, i) => i === 4 ? { ...n, peakTimeMs: null, passedSpike: false } : n)).velocityMps, null);
  assert.equal(measureConduction(nodes.map(n => ({ ...n, peakTimeMs: 1 }))).velocityMps, null);
  assert.equal(measureConduction([]).velocityMps, null);
});

test('failed cable trials do not invent speedup, latency, terminal success or undefined nodes', () => {
  for (const amplitude of [0, 0.001]) {
    const r = runSaltatoryConductionSimulation(amplitude);
    assert.equal(r.myelinatedNodes.length, 5);
    assert.equal(r.unmyelinatedNodes.length, 13);
    assert.equal(r.speedupRatio, null);
    assert.equal(r.timeDelayMyelinatedMs, null);
    assert.equal(r.passedSaltatoryConduction, false);
    assert.equal(r.passedVelocityAcceleration, false);
    for (const node of [...r.myelinatedNodes, ...r.unmyelinatedNodes]) {
      assert.ok(Number.isFinite(node.peakVoltageMv));
      assert.ok(node.peakTimeMs === null || Number.isFinite(node.peakTimeMs));
    }
    assert.deepEqual(JSON.parse(JSON.stringify(r)), r);
  }
});

test('frontend formatting distinguishes missing measurements from zero', () => {
  assert.equal(formatDiagnosticMetric(null), 'পরিমাপ হয়নি');
  assert.equal(formatDiagnosticMetric(NaN), 'পরিমাপ হয়নি');
  assert.equal(formatDiagnosticMetric(0, 2, ' ms'), '0.00 ms');
  assert.equal(formatDiagnosticMetric(0.2, 3, ' m/s'), '0.200 m/s');
});
