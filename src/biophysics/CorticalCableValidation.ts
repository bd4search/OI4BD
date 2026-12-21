/** Reproducible SOFTWARE capability evidence, not empirical biological calibration. */
import { CORTICAL_GEOMETRY_PROFILE } from './CorticalAxonGeometry';
import { runCorticalConductionSimulation as run, runSaltatoryConductionSimulation as legacy } from './testRunnerSaltatory';

export function validateCorticalCable() {
  const active = run(), resting = run(0);
  const blocked = legacy(.2, 1.5, 25, .01, { ...CORTICAL_GEOMETRY_PROFILE, numNodes: 21, activeSodiumConductanceMsPerCm2: 0 });
  const medium = run(.2, 1.5, 12, .01, { spatialSubdivisions: 3 });
  const fine = run(.2, 1.5, 12, .01, { spatialSubdivisions: 5 });
  const finerTime = run(.2, 1.5, 12, .01, { spatialSubdivisions: 5, maxSolverStepMs: .0025 });
  const comparison = (a: number | null, b: number | null) =>
    a !== null && b !== null && a > 0 && b > 0 ? Math.abs(a / b - 1) : null;
  const spatialErrors = [comparison(fine.myelinatedVelocityMps, medium.myelinatedVelocityMps),
    comparison(fine.unmyelinatedVelocityMps, medium.unmyelinatedVelocityMps)];
  const temporalErrors = [comparison(finerTime.myelinatedVelocityMps, fine.myelinatedVelocityMps),
    comparison(finerTime.unmyelinatedVelocityMps, fine.unmyelinatedVelocityMps)];
  const checks = [
    { name: 'measured canonical terminal propagation', passed: active.passedSaltatoryConduction },
    { name: 'unchanged >=2x acceleration target', passed: active.passedVelocityAcceleration },
    { name: 'zero-input rest is silent', passed: [...resting.myelinatedNodes, ...resting.unmyelinatedNodes].every(n =>
      !n.passedSpike && n.peakTimeMs === null && Math.abs(n.peakVoltageMv + 65) < 1e-7) },
    { name: 'sodium blockade prevents terminal AP despite local electrode depolarization', passed:
      blocked.myelinatedNodes[0].passedSpike && !blocked.myelinatedNodes.at(-1)!.passedSpike &&
      !blocked.unmyelinatedNodes.at(-1)!.passedSpike && blocked.speedupRatio === null },
    { name: 'spatial convergence below 1 percent', passed: spatialErrors.every(e => e !== null && e < .01) },
    { name: 'temporal convergence below 0.5 percent', passed: temporalErrors.every(e => e !== null && e < .005) },
  ];
  return { schema: 'oi.cortical-cable-software-validation.v1', profile: active.profile,
    scope: 'geometry-informed reduced HH hybrid; not source-model replication or empirical human validation',
    checks, passed: checks.every(c => c.passed), active,
    controls: { zeroInputTerminalPeakMv: resting.myelinatedNodes.at(-1)!.peakVoltageMv,
      sodiumBlockedTerminalPeakMv: blocked.myelinatedNodes.at(-1)!.peakVoltageMv,
      sodiumBlockedLocalPeakMv: blocked.myelinatedNodes[0].peakVoltageMv },
    convergence: { spatialRelativeErrors: spatialErrors, temporalRelativeErrors: temporalErrors,
      fineVelocitiesMps: [fine.myelinatedVelocityMps, fine.unmyelinatedVelocityMps] },
    biologicalValidationPassed: false };
}
