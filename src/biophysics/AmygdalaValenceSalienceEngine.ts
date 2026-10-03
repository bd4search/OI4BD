/**
 * Phase 44 — Amygdala valence/salience integration.
 * Models basolateral association and central-output state without a second synaptic graph.
 */
export interface AmygdalaInput {
  dtMs: number;
  sensorySalience: number;
  threatCue: number;
  rewardCue: number;
  uncertainty: number;
  hippocampalContext: number;
  olfactoryAssociation: number;
  dopamineUm: number;
  norepinephrineUm: number;
  serotoninUm: number;
}

export interface AmygdalaState {
  basolateralDrive: number;
  valence: number;
  salience: number;
  threatDrive: number;
  rewardDrive: number;
  uncertaintyDrive: number;
  centralAmygdalaOutput: number;
  autonomicDefenseDrive: number;
  learningGate: number;
  habituation: number;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export class AmygdalaValenceSalienceEngine {
  private state: AmygdalaState = {
    basolateralDrive: 0, valence: 0, salience: 0, threatDrive: 0,
    rewardDrive: 0, uncertaintyDrive: 0, centralAmygdalaOutput: 0,
    autonomicDefenseDrive: 0, learningGate: 0, habituation: 0,
  };

  public step(input: AmygdalaInput): AmygdalaState {
    const da = clamp01(input.dopamineUm / 1.0);
    const ne = clamp01(input.norepinephrineUm / 0.7);
    const serotonin = clamp01(input.serotoninUm / 0.5);
    const threat = clamp01(input.threatCue);
    const reward = clamp01(input.rewardCue);
    const uncertainty = clamp01(input.uncertainty);
    const sensory = clamp01(input.sensorySalience);
    const context = clamp01(input.hippocampalContext);
    const olfactory = clamp01(input.olfactoryAssociation);

    const salience = clamp01(0.34 * sensory + 0.22 * threat + 0.16 * reward + 0.14 * uncertainty + 0.14 * ne);
    const threatDrive = clamp01(0.48 * threat + 0.20 * uncertainty + 0.14 * sensory + 0.10 * olfactory + 0.08 * ne);
    const rewardDrive = clamp01(0.48 * reward + 0.24 * da + 0.14 * olfactory + 0.14 * context);
    const valence = Math.max(-1, Math.min(1, rewardDrive - threatDrive));
    const basolateral = clamp01(0.42 * salience + 0.22 * context + 0.18 * olfactory + 0.18 * (0.5 + 0.5 * valence));
    const habituation = clamp01(this.state.habituation + input.dtMs * (0.002 * (1 - uncertainty) - 0.003 * uncertainty));
    const central = clamp01(0.52 * basolateral + 0.28 * threatDrive + 0.20 * rewardDrive - 0.12 * habituation);

    this.state = {
      basolateralDrive: basolateral,
      valence,
      salience,
      threatDrive,
      rewardDrive,
      uncertaintyDrive: uncertainty,
      centralAmygdalaOutput: central,
      autonomicDefenseDrive: clamp01(0.70 * threatDrive + 0.20 * central + 0.10 * ne),
      learningGate: clamp01(0.45 * salience + 0.25 * uncertainty + 0.20 * da + 0.10 * (1 - habituation)),
      habituation,
    };
    return { ...this.state };
  }

  public getState(): AmygdalaState { return { ...this.state }; }
  public reset(): void {
    this.state = {
      basolateralDrive: 0, valence: 0, salience: 0, threatDrive: 0,
      rewardDrive: 0, uncertaintyDrive: 0, centralAmygdalaOutput: 0,
      autonomicDefenseDrive: 0, learningGate: 0, habituation: 0,
    };
  }
}
