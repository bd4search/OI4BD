/**
 * Measured cable-conduction diagnostic. No invented arrival times or speed scale.
 * Distances are micrometres, time milliseconds: um/ms * 0.001 = m/s.
 */
import { AxonTract, type AxonTractConfig } from './AxonTract';
import { finiteStimulus, simulationIntervals } from './SimulationProtocol';
import { CORTICAL_GEOMETRY_PROFILE } from './CorticalAxonGeometry';

export interface NodeSpikeRecord {
  nodeIndex: number;
  positionMicrons: number;
  /** First upward crossing of the declared +20 mV spike threshold. */
  peakTimeMs: number | null;
  peakVoltageMv: number;
  passedSpike: boolean;
}
export interface SaltatoryComparisonReport {
  profile: 'legacy-reduced' | 'custom-reduced' | 'cortical-geometry-hh-hybrid-v1';
  model: { config: AxonTractConfig; physicalLengthMicrons: number; probeCount: number; biologicalValidationPassed: false };
  myelinatedNodes: NodeSpikeRecord[];
  unmyelinatedNodes: NodeSpikeRecord[];
  myelinatedVelocityMps: number | null;
  unmyelinatedVelocityMps: number | null;
  speedupRatio: number | null;
  timeDelayMyelinatedMs: number | null;
  timeDelayUnmyelinatedMs: number | null;
  passedSaltatoryConduction: boolean;
  passedVelocityAcceleration: boolean;
  logOutput: string;
}
export function measureConduction(nodes: NodeSpikeRecord[]): { delayMs: number | null; velocityMps: number | null } {
  if (nodes.length < 2 || nodes.some((n, i) => !n.passedSpike || n.peakTimeMs === null ||
      !Number.isFinite(n.peakTimeMs) || n.peakTimeMs < 0 || !Number.isFinite(n.peakVoltageMv) || n.peakVoltageMv < 20 ||
      !Number.isFinite(n.positionMicrons) ||
      (i > 0 && (n.peakTimeMs <= nodes[i - 1].peakTimeMs! || n.positionMicrons <= nodes[i - 1].positionMicrons)))) {
    return { delayMs: null, velocityMps: null };
  }
  const delayMs = nodes.at(-1)!.peakTimeMs! - nodes[0].peakTimeMs!;
  const distanceUm = nodes.at(-1)!.positionMicrons - nodes[0].positionMicrons;
  return { delayMs, velocityMps: distanceUm / delayMs * 0.001 };
}

export function runSaltatoryConductionSimulation(
  pulseCurrentNa = 0.2, pulseDurationMs = 1.5, simDurationMs = 25, dt = 0.025,
  modelConfig: Partial<AxonTractConfig> = {},
): SaltatoryComparisonReport {
  finiteStimulus(pulseCurrentNa, pulseDurationMs, Math.max(0, simDurationMs - 1));
  const make = (isMyelinated: boolean) => new AxonTract({
    numNodes: 5, internodesPerNode: 2, ...modelConfig, isMyelinated,
  });
  const my = make(true), un = make(false);
  const geometry = my.getGeometry();
  const mySegments = my.getConductionProbeSegments(), unSegments = un.getConductionProbeSegments();
  const initialize = (segments: typeof mySegments): NodeSpikeRecord[] => segments.map((node, i) => ({
    nodeIndex: i, positionMicrons: node.positionMicrons,
    peakTimeMs: null, peakVoltageMv: node.getVoltage(), passedSpike: false,
  }));
  const myelinatedNodes = initialize(mySegments), unmyelinatedNodes = initialize(unSegments);
  const record = (segments: typeof mySegments, records: NodeSpikeRecord[], previous: number[], start: number, end: number) => {
    segments.forEach((node, i) => {
      const voltage = node.getVoltage();
      if (!Number.isFinite(voltage)) throw new Error('Non-finite axon voltage');
      records[i].peakVoltageMv = Math.max(records[i].peakVoltageMv, voltage);
      if (voltage >= 20 && records[i].peakTimeMs === null) {
        records[i].peakTimeMs = previous[i] < 20
          ? start + (end - start) * (20 - previous[i]) / (voltage - previous[i]) : end;
        records[i].passedSpike = true;
      }
    });
  };
  for (const interval of simulationIntervals(simDurationMs, dt, [1, 1 + pulseDurationMs])) {
    const injection = interval.start >= 1 && interval.start < 1 + pulseDurationMs ? pulseCurrentNa : 0;
    my.injectHillockCurrent(injection);
    un.injectHillockCurrent(injection);
    const previousMy = mySegments.map(s => s.getVoltage()), previousUn = unSegments.map(s => s.getVoltage());
    my.step(interval.dt);
    un.step(interval.dt);
    record(mySegments, myelinatedNodes, previousMy, interval.start, interval.end);
    record(unSegments, unmyelinatedNodes, previousUn, interval.start, interval.end);
  }
  const measuredMy = measureConduction(myelinatedNodes), measuredUn = measureConduction(unmyelinatedNodes);
  const speedupRatio = measuredMy.velocityMps !== null && measuredUn.velocityMps !== null
    ? measuredMy.velocityMps / measuredUn.velocityMps : null;
  const passedSaltatoryConduction = measuredMy.velocityMps !== null;
  const passedVelocityAcceleration = speedupRatio !== null && speedupRatio >= 2;
  const metric = (value: number | null, suffix: string) => value === null ? 'not measured' : value.toFixed(4) + suffix;
  const lines = [
    'OI cable-conduction diagnostic: reduced compartment model, not human conduction validation',
    'Spike criterion: +20 mV upward crossing at every active segment in spatial order.',
    'Time means first threshold crossing, not time-to-peak. Missing arrivals stay null.',
    'Actual geometry and channel configuration: ' + JSON.stringify(geometry.config),
    'Physical length: ' + geometry.physicalLengthMicrons + ' um; probe sites are fixed base-region centers, not every numerical sub-compartment.',
    'Cm=1 uF/cm2; conductance densities from configuration. Myelin scales Cm/50 and leak/60; HH hybrid, not empirical human calibration.',
    'Pulse: ' + pulseCurrentNa + ' nA for ' + pulseDurationMs + ' ms. Coupled implicit voltage solve, default max internal dt=0.005 ms.',
    ...myelinatedNodes.map(n => 'myelinated ' + JSON.stringify(n)),
    ...unmyelinatedNodes.map(n => 'unmyelinated ' + JSON.stringify(n)),
    'Myelinated delay: ' + metric(measuredMy.delayMs, ' ms'),
    'Unmyelinated delay: ' + metric(measuredUn.delayMs, ' ms'),
    'Myelinated velocity: ' + metric(measuredMy.velocityMps, ' m/s'),
    'Unmyelinated velocity: ' + metric(measuredUn.velocityMps, ' m/s'),
    'Speedup: ' + metric(speedupRatio, 'x'),
    'Conduction: ' + (passedSaltatoryConduction ? 'PASS' : 'FAIL'),
    'Acceleration >= 2x: ' + (passedVelocityAcceleration ? 'PASS' : 'FAIL / NOT MEASURABLE'),
  ];
  return {
    profile: Object.keys(modelConfig).length ? 'custom-reduced' : 'legacy-reduced',
    model: { config: geometry.config, physicalLengthMicrons: geometry.physicalLengthMicrons,
      probeCount: mySegments.length, biologicalValidationPassed: false },
    myelinatedNodes, unmyelinatedNodes,
    myelinatedVelocityMps: measuredMy.velocityMps, unmyelinatedVelocityMps: measuredUn.velocityMps,
    speedupRatio, timeDelayMyelinatedMs: measuredMy.delayMs, timeDelayUnmyelinatedMs: measuredUn.delayMs,
    passedSaltatoryConduction, passedVelocityAcceleration, logOutput: lines.join('\n'),
  };
}

/** Canonical geometry-informed reduced-model benchmark. Fixed independently sourced
 * geometry/density; no post-hoc threshold or velocity multiplier. Legacy fixture
 * remains available above and is explicitly audited separately.
 */
export function runCorticalConductionSimulation(pulseCurrentNa = .2, pulseDurationMs = 1.5,
  simDurationMs = 25, dt = .01,
  numerics: { spatialSubdivisions?: number; maxSolverStepMs?: number } = {}): SaltatoryComparisonReport {
  if (Object.keys(numerics).some(k => k !== 'spatialSubdivisions' && k !== 'maxSolverStepMs'))
    throw new Error('Canonical profile accepts numerical resolution overrides only');
  const report = runSaltatoryConductionSimulation(pulseCurrentNa, pulseDurationMs, simDurationMs, dt,
    { ...CORTICAL_GEOMETRY_PROFILE, numNodes: 21, ...numerics });
  report.profile = 'cortical-geometry-hh-hybrid-v1';
  report.logOutput = 'Profile: ' + report.profile + '\nGeometry-informed HH hybrid, NOT a replication of the source paper or human brain.\n' + report.logOutput;
  return report;
}
