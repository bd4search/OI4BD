import { CellularSubstrate } from '../CellularSubstrate';

export interface CellularSubstrateVerification {
  passed: boolean;
  checks: Array<{
    name: string;
    passed: boolean;
    actual: string;
  }>;
}

export function verifyCellularSubstrate(): CellularSubstrateVerification {
  const cell = new CellularSubstrate();

  const initial = cell.getState();

  cell.applyIonFlux('Na', 0.01, -0.01);
  cell.consumeAtp(25);
  cell.regenerateAtp(10);
  cell.setMembranePotential(-55);
  cell.step(0.1);

  const after = cell.getState();

  const checks = [
    {
      name: 'Initial physiological membrane potential',
      passed: initial.membranePotentialMv === -65,
      actual: `${initial.membranePotentialMv} mV`,
    },
    {
      name: 'Ion concentrations remain non-negative',
      passed:
        Object.values(after.intracellular).every((v) => v >= 0) &&
        Object.values(after.extracellular).every((v) => v >= 0),
      actual: JSON.stringify({
        intracellular: after.intracellular,
        extracellular: after.extracellular,
      }),
    },
    {
      name: 'ATP remains bounded',
      passed: after.atpUnits >= 0 && after.atpUnits <= after.atpCapacity,
      actual: `${after.atpUnits}/${after.atpCapacity}`,
    },
    {
      name: 'Membrane state can evolve independently of stale snapshots',
      passed: after.membranePotentialMv === -55,
      actual: `${after.membranePotentialMv} mV`,
    },
    {
      name: 'Time advances',
      passed: after.timeMs > initial.timeMs,
      actual: `${after.timeMs} ms`,
    },
  ];

  return {
    passed: checks.every((check) => check.passed),
    checks,
  };
}
