/** Reduced, molecule-accounted respiration, not a full TCA/ETC reaction network.
 * Glucose oxidation: G + 6 O2 -> 6 CO2 + 6 H2O, selected yield 30 ATP.
 * Fermentation: G -> 2 lactate, 2 ATP; lactate-equivalent oxidation:
 * L + 3 O2 -> 3 CO2 + 3 H2O, selected yield 14 ATP (proton/water pools not tracked).
 * The selected yields are modeling assumptions, not a calibration to human cells.
 */
import { respirationIntervalBudget } from './RespirationBudget';

export interface MetabolicDelivery {
  oxygenFraction: number;
  glucoseFraction: number;
  oxidativeCapacity: number;
}
export interface CellularRespirationConfig {
  oxygenCapacityMolecules: number;
  glucoseCapacityMolecules: number;
  lactateCapacityMolecules: number;
  oxygenDeliveryMoleculesPerMs: number;
  glucoseDeliveryMoleculesPerMs: number;
  atpMoleculesPerUnit: number;
}
export interface CellularRespirationState {
  oxygenMolecules: number;
  glucoseMolecules: number;
  lactateMolecules: number;
  deliveredOxygenMolecules: number;
  deliveredGlucoseMolecules: number;
  receivedLactateMolecules: number;
  oxygenConsumedMolecules: number;
  glucoseOxidizedMolecules: number;
  glucoseFermentedMolecules: number;
  lactateOxidizedMolecules: number;
  carbonDioxideProducedMolecules: number;
  atpUnitsGenerated: number;
}
export interface RespirationResult {
  oxidativeAtpUnits: number;
  glycolyticAtpUnits: number;
  atpUnitsGenerated: number;
}
export interface RespirationCheckpoint {
  schema: 'oi.cellular-respiration.v1';
  config: CellularRespirationConfig;
  state: CellularRespirationState;
}
const empty = (): CellularRespirationState => ({ oxygenMolecules: 0, glucoseMolecules: 0, lactateMolecules: 0,
  deliveredOxygenMolecules: 0, deliveredGlucoseMolecules: 0, receivedLactateMolecules: 0,
  oxygenConsumedMolecules: 0, glucoseOxidizedMolecules: 0, glucoseFermentedMolecules: 0,
  lactateOxidizedMolecules: 0, carbonDioxideProducedMolecules: 0, atpUnitsGenerated: 0 });

export class CellularRespiration {
  private state = empty();
  private readonly config: CellularRespirationConfig;
  constructor(custom: Partial<CellularRespirationConfig> = {}) {
    this.config = { oxygenCapacityMolecules: 6000000, glucoseCapacityMolecules: 1000000,
      lactateCapacityMolecules: 2000000, oxygenDeliveryMoleculesPerMs: 60,
      glucoseDeliveryMoleculesPerMs: 10, atpMoleculesPerUnit: 10000, ...custom };
    if (!Object.values(this.config).every(x => Number.isFinite(x) && x > 0)) throw new Error('Positive finite respiration configuration required');
  }
  public getState(): CellularRespirationState { return { ...this.state }; }
  public getConfig(): CellularRespirationConfig { return { ...this.config }; }
  /** Separate stocks, interval amounts and rates without changing checkpoints. */
  public getBudgetSince(before: CellularRespirationState, elapsedMs: number) {
    return respirationIntervalBudget(before, this.getState(), elapsedMs, this.config.atpMoleculesPerUnit);
  }
  /** Detached owner checkpoint; not a checkpoint of the neuron or whole brain. */
  public exportCheckpoint(): RespirationCheckpoint {
    return { schema: 'oi.cellular-respiration.v1', config: this.getConfig(), state: this.getState() };
  }
  /** Validate everything before commit. No stepping, ATP credit, or partial restore. */
  public importCheckpoint(input: unknown): void {
    const fail = () => { throw new Error('Invalid or incompatible respiration checkpoint'); };
    if (!input || typeof input !== 'object') return fail();
    const checkpoint = input as Partial<RespirationCheckpoint>;
    if (checkpoint.schema !== 'oi.cellular-respiration.v1' || !checkpoint.config || !checkpoint.state) return fail();
    for (const key of Object.keys(this.config) as Array<keyof CellularRespirationConfig>) {
      if (checkpoint.config[key] !== this.config[key]) return fail();
    }
    const next = empty();
    for (const key of Object.keys(next) as Array<keyof CellularRespirationState>) {
      const value = checkpoint.state[key];
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return fail();
      next[key] = value;
    }
    const c = this.config;
    if (next.oxygenMolecules > c.oxygenCapacityMolecules || next.glucoseMolecules > c.glucoseCapacityMolecules ||
        next.lactateMolecules > c.lactateCapacityMolecules) return fail();
    const equal = (a: number, b: number) => Number.isFinite(a) && Number.isFinite(b) &&
      Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    if (!equal(next.deliveredOxygenMolecules, next.oxygenMolecules + next.oxygenConsumedMolecules) ||
        !equal(next.deliveredGlucoseMolecules, next.glucoseMolecules + next.glucoseOxidizedMolecules + next.glucoseFermentedMolecules) ||
        !equal(next.receivedLactateMolecules + 2 * next.glucoseFermentedMolecules, next.lactateMolecules + next.lactateOxidizedMolecules) ||
        !equal(next.oxygenConsumedMolecules, 6 * next.glucoseOxidizedMolecules + 3 * next.lactateOxidizedMolecules) ||
        !equal(next.carbonDioxideProducedMolecules, next.oxygenConsumedMolecules) ||
        !equal(next.atpUnitsGenerated * c.atpMoleculesPerUnit,
          30 * next.glucoseOxidizedMolecules + 2 * next.glucoseFermentedMolecules + 14 * next.lactateOxidizedMolecules)) return fail();
    this.state = next;
  }
  public reset(): void { this.state = empty(); }
  public static validateDelivery(input: MetabolicDelivery): void {
    if (![input.oxygenFraction, input.glucoseFraction, input.oxidativeCapacity].every(x => Number.isFinite(x) && x >= 0 && x <= 1)) {
      throw new Error('Metabolic delivery/capacity fractions must be finite and within [0, 1]');
    }
  }
  /** Fuel transfer only. Receiving lactate never creates ATP without subsequent respiration. */
  public receiveLactate(molecules: number): number {
    if (!Number.isFinite(molecules) || molecules < 0) throw new Error('Finite non-negative lactate transfer required');
    const accepted = Math.min(molecules, this.config.lactateCapacityMolecules - this.state.lactateMolecules);
    const total = this.state.receivedLactateMolecules + accepted;
    if (!Number.isFinite(total)) throw new Error('Lactate accounting overflow');
    this.state.lactateMolecules += accepted; this.state.receivedLactateMolecules = total;
    return accepted;
  }
  /** atpBudgetUnits is already capped by both ATP headroom and mitochondrial rate. */
  public step(dtMs: number, delivery: MetabolicDelivery, atpBudgetUnits: number): RespirationResult {
    CellularRespiration.validateDelivery(delivery);
    if (![dtMs, atpBudgetUnits].every(x => Number.isFinite(x) && x >= 0)) throw new Error('Finite non-negative respiration time/budget required');
    if (dtMs === 0) return { oxidativeAtpUnits: 0, glycolyticAtpUnits: 0, atpUnitsGenerated: 0 };
    const next = { ...this.state }, c = this.config;
    const deliveredOxygen = Math.min(c.oxygenCapacityMolecules - next.oxygenMolecules, c.oxygenDeliveryMoleculesPerMs * delivery.oxygenFraction * dtMs);
    const deliveredGlucose = Math.min(c.glucoseCapacityMolecules - next.glucoseMolecules, c.glucoseDeliveryMoleculesPerMs * delivery.glucoseFraction * dtMs);
    next.oxygenMolecules += deliveredOxygen; next.glucoseMolecules += deliveredGlucose;
    next.deliveredOxygenMolecules += deliveredOxygen; next.deliveredGlucoseMolecules += deliveredGlucose;
    let budget = atpBudgetUnits * c.atpMoleculesPerUnit;
    if (!Number.isFinite(budget)) throw new Error('Respiration ATP budget overflow');
    // Prefer transferred lactate when present, but do not assume an obligatory in-vivo shuttle.
    let oxidativeBudget = budget * delivery.oxidativeCapacity;
    const lactateOxidized = Math.min(next.lactateMolecules, next.oxygenMolecules / 3, oxidativeBudget / 14);
    next.lactateMolecules = Math.max(0, next.lactateMolecules - lactateOxidized);
    next.oxygenMolecules = Math.max(0, next.oxygenMolecules - lactateOxidized * 3);
    budget = Math.max(0, budget - lactateOxidized * 14);
    oxidativeBudget = Math.max(0, oxidativeBudget - lactateOxidized * 14);
    const glucoseOxidized = Math.min(next.glucoseMolecules, next.oxygenMolecules / 6, oxidativeBudget / 30);
    next.glucoseMolecules = Math.max(0, next.glucoseMolecules - glucoseOxidized);
    next.oxygenMolecules = Math.max(0, next.oxygenMolecules - glucoseOxidized * 6);
    budget = Math.max(0, budget - glucoseOxidized * 30);
    const fermented = Math.min(next.glucoseMolecules, budget / 2, (c.lactateCapacityMolecules - next.lactateMolecules) / 2);
    next.glucoseMolecules = Math.max(0, next.glucoseMolecules - fermented);
    next.lactateMolecules += fermented * 2;
    const oxidativeAtpUnits = (lactateOxidized * 14 + glucoseOxidized * 30) / c.atpMoleculesPerUnit;
    const glycolyticAtpUnits = fermented * 2 / c.atpMoleculesPerUnit;
    const atpUnitsGenerated = oxidativeAtpUnits + glycolyticAtpUnits;
    next.oxygenConsumedMolecules += lactateOxidized * 3 + glucoseOxidized * 6;
    next.carbonDioxideProducedMolecules += lactateOxidized * 3 + glucoseOxidized * 6;
    next.glucoseOxidizedMolecules += glucoseOxidized; next.glucoseFermentedMolecules += fermented;
    next.lactateOxidizedMolecules += lactateOxidized; next.atpUnitsGenerated += atpUnitsGenerated;
    if (!Object.values(next).every(x => Number.isFinite(x) && x >= 0) ||
        atpUnitsGenerated > atpBudgetUnits + 32 * Number.EPSILON * Math.max(1, atpBudgetUnits)) throw new Error('Invalid respiration accounting');
    this.state = next;
    return { oxidativeAtpUnits, glycolyticAtpUnits, atpUnitsGenerated };
  }
}
