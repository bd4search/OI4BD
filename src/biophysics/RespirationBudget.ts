import type { CellularRespirationState } from './CellularRespiration';

/** Read-only audit between two snapshots of ONE owner, with no reset/import in
 * between. Molecules are model amounts, possibly fractional. The external
 * reservoir and glial ATP/proton/water chemistry are outside this boundary. */
export function respirationIntervalBudget(before: CellularRespirationState, after: CellularRespirationState,
  elapsedMs: number, atpMoleculesPerUnit: number) {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || !Number.isFinite(atpMoleculesPerUnit) || atpMoleculesPerUnit <= 0)
    throw new Error('Invalid resource budget time or ATP scale');
  const stocks = ['oxygenMolecules','glucoseMolecules','lactateMolecules'] as const;
  const delta = {} as CellularRespirationState;
  for (const key of Object.keys(before) as (keyof CellularRespirationState)[]) {
    if (![before[key],after[key]].every(v => Number.isFinite(v) && v >= 0)) throw new Error('Invalid resource budget snapshot');
    delta[key] = after[key] - before[key];
    if (!stocks.includes(key as typeof stocks[number]) && delta[key] < 0) throw new Error('Resource counter rewound: reset/import boundary');
    if (elapsedMs === 0 && delta[key] !== 0) throw new Error('Resource transfer with zero elapsed time');
  }
  const d = delta;
  const residuals = {
    oxygenMolecules: d.deliveredOxygenMolecules - d.oxygenConsumedMolecules - d.oxygenMolecules,
    glucoseMolecules: d.deliveredGlucoseMolecules - d.glucoseOxidizedMolecules - d.glucoseFermentedMolecules - d.glucoseMolecules,
    lactateMolecules: d.receivedLactateMolecules + 2*d.glucoseFermentedMolecules - d.lactateOxidizedMolecules - d.lactateMolecules,
    oxygenStoichiometryMolecules: d.oxygenConsumedMolecules - 6*d.glucoseOxidizedMolecules - 3*d.lactateOxidizedMolecules,
    carbonAtoms: 6*d.deliveredGlucoseMolecules + 3*d.receivedLactateMolecules - 6*d.glucoseMolecules - 3*d.lactateMolecules - d.carbonDioxideProducedMolecules,
    carbonDioxideMolecules: d.carbonDioxideProducedMolecules - d.oxygenConsumedMolecules,
    atpMolecules: d.atpUnitsGenerated*atpMoleculesPerUnit - 30*d.glucoseOxidizedMolecules - 2*d.glucoseFermentedMolecules - 14*d.lactateOxidizedMolecules,
  };
  // Snapshot subtraction loses precision for old, large counters. Include that
  // scale, not only the small interval delta, in the declared roundoff bound.
  const tolerance = 128 * Number.EPSILON * Math.max(1,
    30*Math.max(...Object.values(before),...Object.values(after)),
    before.atpUnitsGenerated*atpMoleculesPerUnit, after.atpUnitsGenerated*atpMoleculesPerUnit);
  if (!Number.isFinite(tolerance) || Object.values(residuals).some(v=>!Number.isFinite(v))) throw new Error('Resource budget overflow');
  return {
    schema: 'oi.respiration-interval-budget.v1' as const, elapsedMs,
    boundary: 'single-respiration-owner-external-reservoir-not-whole-body' as const,
    stockBefore: Object.fromEntries(stocks.map(k=>[k,before[k]])),
    stockAfter: Object.fromEntries(stocks.map(k=>[k,after[k]])),
    intervalAmounts: {...d},
    ratesPerMs: Object.fromEntries(Object.entries(d).map(([k,v])=>[k,elapsedMs===0?0:v/elapsedMs])),
    residuals, tolerance, closed: Object.values(residuals).every(v=>Math.abs(v)<=tolerance),
    humanCalibrated: false as const,
  };
}
