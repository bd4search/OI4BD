/**
 * Phase 43 — Reduced-order olfactory transduction and association engine.
 * Olfactory bulb -> piriform/olfactory association -> limbic/context interface.
 */
export interface OlfactoryInput {
  dtMs: number;
  odorIntensity: number;
  molecularComplexity: number;
  concentration: number;
  familiarity: number;
  trigeminalComponent?: number;
  attentionGain?: number;
}

export interface OlfactoryState {
  receptorDrive: number;
  olfactoryBulbDrive: number;
  mitralTuftedDrive: number;
  anteriorOlfactoryDrive: number;
  piriformAssociationDrive: number;
  odorIdentityStability: number;
  noveltyDrive: number;
  limbicAssociationDrive: number;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export class OlfactoryProcessingEngine {
  private state: OlfactoryState = {
    receptorDrive: 0,
    olfactoryBulbDrive: 0,
    mitralTuftedDrive: 0,
    anteriorOlfactoryDrive: 0,
    piriformAssociationDrive: 0,
    odorIdentityStability: 0,
    noveltyDrive: 0,
    limbicAssociationDrive: 0,
  };

  public step(input: OlfactoryInput): OlfactoryState {
    const attention = clamp01(input.attentionGain ?? 0.5);
    const trigeminal = clamp01(input.trigeminalComponent ?? 0);
    const intensity = clamp01(input.odorIntensity);
    const concentration = clamp01(input.concentration);
    const complexity = clamp01(input.molecularComplexity);
    const familiarity = clamp01(input.familiarity);

    const receptor = clamp01(0.58 * intensity + 0.42 * concentration);
    const bulb = clamp01(receptor * (0.75 + 0.25 * complexity));
    const mitral = clamp01(0.72 * bulb + 0.18 * trigeminal + 0.10 * attention);
    const anterior = clamp01(0.70 * mitral + 0.30 * familiarity);
    const association = clamp01(0.62 * mitral + 0.23 * complexity + 0.15 * attention);
    const stability = clamp01(0.65 * familiarity + 0.35 * association);
    const novelty = clamp01((1 - familiarity) * (0.65 * association + 0.35 * intensity));

    this.state = {
      receptorDrive: receptor,
      olfactoryBulbDrive: bulb,
      mitralTuftedDrive: mitral,
      anteriorOlfactoryDrive: anterior,
      piriformAssociationDrive: association,
      odorIdentityStability: stability,
      noveltyDrive: novelty,
      limbicAssociationDrive: clamp01(0.55 * association + 0.25 * novelty + 0.20 * trigeminal),
    };
    return { ...this.state };
  }

  public getState(): OlfactoryState { return { ...this.state }; }
  public reset(): void {
    this.state = {
      receptorDrive: 0, olfactoryBulbDrive: 0, mitralTuftedDrive: 0,
      anteriorOlfactoryDrive: 0, piriformAssociationDrive: 0,
      odorIdentityStability: 0, noveltyDrive: 0, limbicAssociationDrive: 0,
    };
  }
}
