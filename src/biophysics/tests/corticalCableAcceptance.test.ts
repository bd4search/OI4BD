import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AxonTract } from '../AxonTract';
import { CORTICAL_GEOMETRY_PROFILE as profile } from '../CorticalAxonGeometry';
import { runCorticalConductionSimulation as run, runSaltatoryConductionSimulation as legacy } from '../testRunnerSaltatory';

test('fixed cortical geometry and Na density are declared, not fitted to a velocity target', () => {
  assert.equal(profile.nodeLengthMicrons, 1); assert.equal(profile.nodeDiameterMicrons, .91);
  assert.equal(profile.diameterMicrons, 1.22); assert.equal(profile.internodeLengthMicrons, 49.5);
  assert.equal(profile.activeSodiumConductanceMsPerCm2, 500);
  const my = new AxonTract({ ...profile, numNodes: 21 }), un = new AxonTract({ ...profile, numNodes: 21, isMyelinated: false });
  assert.equal(my.getGeometry().physicalLengthMicrons, 2001);
  assert.equal(un.getGeometry().physicalLengthMicrons, 2001);
  assert.deepEqual(my.getNodeSegments().map(s => s.positionMicrons), Array.from({ length: 21 }, (_, i) => i * 100));
});

test('canonical long cable passes unchanged conduction and >=2x gates; old failed fixture remains a failure', () => {
  const r = run();
  assert.equal(r.profile, 'cortical-geometry-hh-hybrid-v1');
  assert.equal(r.passedSaltatoryConduction, true); assert.equal(r.passedVelocityAcceleration, true);
  assert.ok(r.speedupRatio! >= 2); assert.equal(r.model.biologicalValidationPassed, false);
  const original = legacy(); assert.equal(original.passedVelocityAcceleration, false);
  assert.ok(original.speedupRatio! > 1 && original.speedupRatio! < 2);
});

test('zero stimulus is silent for the entire observation window and cannot produce an infinite-speed wave', () => {
  const r = run(0);
  assert.equal(r.passedSaltatoryConduction, false); assert.equal(r.speedupRatio, null);
  for (const n of [...r.myelinatedNodes, ...r.unmyelinatedNodes]) {
    assert.equal(n.peakTimeMs, null); assert.ok(Math.abs(n.peakVoltageMv + 65) < 1e-7);
  }
});

test('Na blockade permits a directly driven local depolarization but cannot deliver a terminal action potential', () => {
  const blocked = legacy(.2, 1.5, 25, .01, { ...profile, numNodes: 21, activeSodiumConductanceMsPerCm2: 0 });
  assert.ok(blocked.myelinatedNodes[0].peakVoltageMv > 20);
  for (const nodes of [blocked.myelinatedNodes, blocked.unmyelinatedNodes]) {
    assert.equal(nodes.at(-1)!.passedSpike, false); assert.equal(nodes.at(-1)!.peakTimeMs, null);
  }
  assert.equal(blocked.passedSaltatoryConduction, false); assert.equal(blocked.speedupRatio, null);
  assert.equal(blocked.profile, 'custom-reduced');
});

test('canonical geometry cannot be silently changed through numerical-resolution options', () => {
  assert.throws(() => run(.2, 1.5, 25, .01, { activeSodiumConductanceMsPerCm2: 1000 } as never));
  assert.throws(() => new AxonTract({ nodeLengthMicrons: NaN }));
  assert.throws(() => new AxonTract({ activeSodiumConductanceMsPerCm2: -1 }));
  assert.throws(() => new AxonTract({ activeLeakReversalMv: Infinity }));
});

test('physical probe sites and conduction measurements converge under temporal/spatial refinement', () => {
  const coarse = run(.2, 1.5, 12, .01, { spatialSubdivisions: 1 });
  const medium = run(.2, 1.5, 12, .01, { spatialSubdivisions: 3 });
  const fine = run(.2, 1.5, 12, .01, { spatialSubdivisions: 5 });
  const temporal = run(.2, 1.5, 12, .01, { spatialSubdivisions: 5, maxSolverStepMs: .0025 });
  coarse.myelinatedNodes.forEach((n, i) => assert.ok(Math.abs(n.positionMicrons - fine.myelinatedNodes[i].positionMicrons) < 1e-8));
  for (const key of ['myelinatedVelocityMps', 'unmyelinatedVelocityMps'] as const) {
    assert.ok(Math.abs(fine[key]! - medium[key]!) < Math.abs(medium[key]! - coarse[key]!));
    assert.ok(Math.abs(fine[key]! / medium[key]! - 1) < .01);
    assert.ok(Math.abs(temporal[key]! / fine[key]! - 1) < .005);
  }
});

test('nonuniform passive cable agrees with an independent dense solve and conserves charge', () => {
  const cable = new AxonTract({ ...profile, numNodes: 3, activeSodiumConductanceMsPerCm2: 0,
    activePotassiumConductanceMsPerCm2: 0, activeLeakReversalMv: -65 });
  const geometries = cable.getGeometry().segments, n = geometries.length, dt = .005, input = .001;
  const c = geometries.map((g, i) => Math.PI * g.diameterMicrons * g.lengthMicrons * 1e-8 * 1000 / (i % 3 === 0 ? 1 : 50));
  const leak = geometries.map((g, i) => Math.PI * g.diameterMicrons * g.lengthMicrons * 1e-8 * 300 / (i % 3 === 0 ? 1 : 60));
  const resistance = geometries.map(g => 150 * (g.lengthMicrons * 1e-4) / (Math.PI * (g.diameterMicrons * 1e-4 / 2) ** 2) * 1e-6);
  const edges = resistance.slice(1).map((r, i) => 2 / (r + resistance[i]));
  const a = Array.from({ length: n }, () => Array(n + 1).fill(0));
  for (let i = 0; i < n; i++) {
    a[i][i] = c[i] / dt + leak[i] + (edges[i - 1] ?? 0) + (edges[i] ?? 0);
    if (i > 0) a[i][i - 1] = -edges[i - 1]; if (i < n - 1) a[i][i + 1] = -edges[i];
    a[i][n] = -65 * (c[i] / dt + leak[i]) + (i === 0 ? input : 0);
  }
  // Independent dense Gauss-Jordan elimination, not the production Thomas solver.
  for (let k = 0; k < n; k++) {
    const pivot = a[k][k]; for (let j = k; j <= n; j++) a[k][j] /= pivot;
    for (let i = 0; i < n; i++) if (i !== k) { const f = a[i][k]; for (let j = k; j <= n; j++) a[i][j] -= f * a[k][j]; }
  }
  cable.injectHillockCurrent(input); cable.step(dt);
  const v = cable.getSegments().map(s => s.getVoltage());
  v.forEach((value, i) => assert.ok(Math.abs(value - a[i][n]) < 1e-9));
  const charge = v.reduce((sum, value, i) => sum + c[i] * (value + 65), 0);
  const expected = dt * (input - v.reduce((sum, value, i) => sum + leak[i] * (value + 65), 0));
  assert.ok(Math.abs(charge - expected) < 1e-12);
});
