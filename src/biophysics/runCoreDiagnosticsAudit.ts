/** Capability acceptance is separate from passing diagnostic-software regressions. */
import { run100msMembraneSimulation } from './testRunner';
import { run150msActionPotentialSimulation } from './testRunnerActionPotential';
import { runSaltatoryConductionSimulation } from './testRunnerSaltatory';
import { runMembraneVerificationSuite } from './tests/verification';
import { CellMembrane } from './CellMembrane';
import { validateCorticalCable } from './CorticalCableValidation';

const passive = run100msMembraneSimulation();
const action = run150msActionPotentialSimulation();
const cableValidation = validateCorticalCable();
const axon = cableValidation.active;
const legacyAxon = runSaltatoryConductionSimulation();
const suite = runMembraneVerificationSuite();
const energyCell = new CellMembrane();
energyCell.getCellularSubstrate().consumeAtp(9000);
const energyState = energyCell.getCellularSubstrateState(), energyView = energyCell.getMitochondria().getState();
const geometryCell = new CellMembrane({ electricalParameterization: 'area-density', activeChannelsEnabled: false });
const geometryState = geometryCell.getState();
const checks = [
  { name: 'passive RC analytic agreement', passed: passive.passedRestingStability && passive.passedDepolarization && passive.passedPassiveDecay },
  { name: 'active spike, repolarization and ATP ledger', passed: action.passedSpikeThreshold && action.passedRepolarization && action.passedEnergyDrain },
  { name: 'measured terminal axon propagation', passed: axon.passedSaltatoryConduction },
  { name: 'measured myelination acceleration', passed: axon.passedVelocityAcceleration },
  ...cableValidation.checks.filter(c => !c.name.startsWith('measured canonical') && !c.name.startsWith('unchanged')),
  { name: 'shared ATP ownership and fatigue feedback', passed: energyState.atpUnits === energyView.currentAtp &&
    energyState.totalAtpConsumed === energyView.totalAtpConsumed && energyView.isExhausted && energyView.kineticSpeedFactor < 1 },
  { name: 'explicit membrane area-density parameterization', passed: Math.abs(geometryState.capacitance - .012) < 1e-12 &&
    Math.abs(geometryState.leakConductance - .0036) < 1e-12 && geometryCell.getCellularSubstrate().getConfig().capacitanceNanoFarads === geometryState.capacitance },
];
const { logOutput: _log, ...axonMetrics } = axon;
const passed = checks.every(c => c.passed) && suite.every(c => c.passed);
console.log(JSON.stringify({
  generatedAt: new Date().toISOString(), passed, phase: passed ? '2-software-accepted' : '2-in-progress', checks,
  acceptanceScope: 'Phase 2 reduced-model software engineering only; not human-brain or empirical biological acceptance',
  biologicalValidationPassed: false,
  passive: { baselineMv: passive.baselineRestingMv, pulseEndMv: passive.maxDepolarizedMv, decayEndMv: passive.finalDecayMv,
    expectedPulseEndMv: passive.expectedPulseEndMv, expectedDecayEndMv: passive.expectedDecayEndMv },
  action: { peakMv: action.peakVoltageMv, atpConsumedUnits: action.totalAtpConsumed,
    energyScope: 'Gross substrate consumption over the full 150 ms trial, including baseline; not isolated per-spike ATP molecules.' },
  axon: axonMetrics,
  cableValidation: { schema: cableValidation.schema, scope: cableValidation.scope, checks: cableValidation.checks,
    controls: cableValidation.controls, convergence: cableValidation.convergence },
  legacyFixture: { profile: legacyAxon.profile, speedupRatio: legacyAxon.speedupRatio,
    passedVelocityAcceleration: legacyAxon.passedVelocityAcceleration,
    disposition: 'Retained unchanged reproduction fixture; replaced by the explicitly named geometry-informed canonical profile, not relabeled as passing.' },
  energyOwnership: { source: 'CellularSubstrate', atpUnits: energyState.atpUnits, mitochondrialViewAtpUnits: energyView.currentAtp,
    kineticSpeedFactor: energyView.kineticSpeedFactor, legacyAttachedPumpEstimatorDisabled: true },
  geometry: { defaultParameterization: energyCell.getState().electricalParameterization,
    densityMode: { surfaceAreaUm2: geometryCell.getConfig().surfaceAreaUm2, capacitanceNf: geometryState.capacitance, leakConductanceUs: geometryState.leakConductance },
    anatomicalValidationPassed: false },
  liveVerification: { profile: axon.profile, passed: suite.filter(c => c.passed).length, total: suite.length, failures: suite.filter(c => !c.passed) },
  limitations: [
    'Geometry-informed HH hybrid: source geometry and nodal sodium density, but inherited HH kinetics, K/leak/myelin assumptions; not source-model replication or empirical human calibration.',
    'Terminal voltage is measured from the last compartment; synthetic spike queue and AIS override are removed.',
    'Measured acceleration is reported unchanged; the existing >=2x acceptance gate is not relaxed.',
    'Membrane, mitochondrial compatibility API, synaptic costs and glial support share one normalized ATP ledger; rates are not biological ATP-molecule calibration.',
    'Legacy soma remains explicitly lumped-reference by default; area-density mode is opt-in and not anatomically validated.',
    'Soma/axon boundary charge is reciprocal with <=0.1 ms circuit substeps, but the partitioned voltage solve remains lagged.',
    'No human-brain-equivalence or consciousness acceptance is established.',
  ],
}, null, 2));
if (!passed) process.exitCode = 1;
