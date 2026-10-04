/** @license SPDX-License-Identifier: Apache-2.0
 * P0 — developmental and structural plasticity foundation.
 *
 * State is endogenous: maturation, critical-period openness, synaptogenesis,
 * pruning, myelination and homeostatic set-points evolve with biological time.
 */
export type DevelopmentalStage = 'embryonic' | 'neonatal' | 'juvenile' | 'adolescent' | 'adult';

export interface DevelopmentalPlasticityInput {
  dtMs: number;
  biologicalAgeDays: number;
  activityLevel: number;
  trophicSupport: number;
  injurySignal?: number;
  sensoryExperience?: number;
  sleepQuality?: number;
}

export interface DevelopmentalPlasticityState {
  biologicalAgeDays: number;
  stage: DevelopmentalStage;
  neurogenesisDrive: number;
  migrationMaturity: number;
  differentiationMaturity: number;
  synaptogenesisDrive: number;
  pruningDrive: number;
  criticalPeriodOpenness: number;
  myelinationMaturity: number;
  structuralPlasticity: number;
  homeostaticSetPoint: number;
  areaSpecification: number;
  connectomeMaturation: number;
  developmentalIntegration: number;
}

const c = (x: number) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));

export class DevelopmentalPlasticityEngine {
  private state: DevelopmentalPlasticityState = {
    biologicalAgeDays: 0, stage: 'embryonic', neurogenesisDrive: 1,
    migrationMaturity: 0, differentiationMaturity: 0, synaptogenesisDrive: 1,
    pruningDrive: 0, criticalPeriodOpenness: 1, myelinationMaturity: 0,
    structuralPlasticity: 1, homeostaticSetPoint: 0.5, areaSpecification: 0,
    connectomeMaturation: 0, developmentalIntegration: 0,
  };

  public step(input: DevelopmentalPlasticityInput): DevelopmentalPlasticityState {
    if (!Number.isFinite(input.dtMs) || input.dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    const age = Math.max(0, input.biologicalAgeDays);
    const activity = c(input.activityLevel);
    const trophic = c(input.trophicSupport);
    const injury = c(input.injurySignal ?? 0);
    const sensory = c(input.sensoryExperience ?? 0);
    const sleep = c(input.sleepQuality ?? 0.7);

    let stage: DevelopmentalStage;
    if (age < 280) stage = 'embryonic';
    else if (age < 730) stage = 'neonatal';
    else if (age < 4380) stage = 'juvenile';
    else if (age < 7300) stage = 'adolescent';
    else stage = 'adult';

    const maturation = c(Math.log1p(age) / Math.log1p(9000));
    const neurogenesis = c((1 - maturation) * (0.55 + 0.45 * trophic) * (1 - 0.35 * injury));
    const migration = c(Math.min(1, age / 900) * (0.75 + 0.25 * trophic));
    const differentiation = c(Math.min(1, age / 1800) * (0.70 + 0.30 * activity));
    const synaptogenesis = c((1 - 0.55 * maturation) * (0.60 + 0.40 * sensory) * (0.65 + 0.35 * trophic));
    const pruning = c((0.20 + 0.65 * maturation) * (0.45 + 0.55 * activity) * (0.75 + 0.25 * sleep));
    const critical = c((1 - maturation) * (0.70 + 0.30 * sensory));
    const myelin = c(maturation * (0.65 + 0.35 * activity) * (1 - 0.20 * injury));
    const structural = c(0.15 + 0.55 * critical + 0.20 * synaptogenesis + 0.10 * (1 - pruning));
    const setPoint = c(0.45 + 0.20 * sleep + 0.15 * trophic - 0.10 * injury);
    const specification = c(0.35 * migration + 0.35 * differentiation + 0.30 * sensory * maturation);
    const connectome = c(0.35 * specification + 0.25 * myelin + 0.25 * (1 - pruning * 0.5) + 0.15 * maturation);
    const integration = c(0.20 * neurogenesis + 0.15 * migration + 0.15 * differentiation + 0.15 * synaptogenesis + 0.10 * (1 - pruning) + 0.10 * myelin + 0.15 * connectome);

    this.state = {
      biologicalAgeDays: age, stage, neurogenesisDrive: neurogenesis,
      migrationMaturity: migration, differentiationMaturity: differentiation,
      synaptogenesisDrive: synaptogenesis, pruningDrive: pruning,
      criticalPeriodOpenness: critical, myelinationMaturity: myelin,
      structuralPlasticity: structural, homeostaticSetPoint: setPoint,
      areaSpecification: specification, connectomeMaturation: connectome,
      developmentalIntegration: integration,
    };
    return { ...this.state };
  }

  public getState(): DevelopmentalPlasticityState { return { ...this.state }; }
  public reset(): void {
    this.state = {
      biologicalAgeDays: 0, stage: 'embryonic', neurogenesisDrive: 1,
      migrationMaturity: 0, differentiationMaturity: 0, synaptogenesisDrive: 1,
      pruningDrive: 0, criticalPeriodOpenness: 1, myelinationMaturity: 0,
      structuralPlasticity: 1, homeostaticSetPoint: 0.5, areaSpecification: 0,
      connectomeMaturation: 0, developmentalIntegration: 0,
    };
  }
}
