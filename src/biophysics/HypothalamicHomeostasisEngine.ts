/**
 * Phase 45 — Hypothalamic homeostatic control.
 * Integrates internal-state error signals into bounded autonomic/endocrine drives.
 */
export interface HypothalamicInput {
  dtMs: number;
  energyAvailability: number;
  glucoseAvailability: number;
  osmolarityFraction: number;
  coreTemperatureFraction: number;
  sleepFraction: number;
  stressDrive: number;
  arousal: number;
}

export interface HypothalamicHomeostasisState {
  arcuateDrive: number;
  preopticThermalDrive: number;
  vmhEnergyDrive: number;
  thirstDrive: number;
  hungerDrive: number;
  thermoregulationDrive: number;
  autonomicOutput: number;
  endocrineOutput: number;
  homeostaticError: number;
  recoveryDrive: number;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

export class HypothalamicHomeostasisEngine {
  private state: HypothalamicHomeostasisState = {
    arcuateDrive: 0, preopticThermalDrive: 0, vmhEnergyDrive: 0,
    thirstDrive: 0, hungerDrive: 0, thermoregulationDrive: 0,
    autonomicOutput: 0, endocrineOutput: 0, homeostaticError: 0, recoveryDrive: 0,
  };

  public step(input: HypothalamicInput): HypothalamicHomeostasisState {
    const energy = clamp01(input.energyAvailability);
    const glucose = clamp01(input.glucoseAvailability);
    const osm = clamp01(input.osmolarityFraction);
    const temp = clamp01(input.coreTemperatureFraction);
    const sleep = clamp01(input.sleepFraction);
    const stress = clamp01(input.stressDrive);
    const arousal = clamp01(input.arousal);

    const hunger = clamp01(0.52 * (1 - energy) + 0.38 * (1 - glucose) + 0.10 * (1 - sleep));
    const thirst = clamp01(0.72 * osm + 0.18 * (1 - energy) + 0.10 * stress);
    const thermal = Math.max(-1, Math.min(1, (0.5 - temp) * 1.7));
    const thermalMagnitude = Math.abs(thermal);
    const arcuate = clamp01(0.55 * hunger + 0.20 * thirst + 0.15 * stress + 0.10 * arousal);
    const vmh = clamp01(0.50 * (1 - energy) + 0.25 * (1 - glucose) + 0.15 * thermalMagnitude + 0.10 * stress);
    const error = clamp01(0.32 * (1 - energy) + 0.28 * (1 - glucose) + 0.20 * osm + 0.20 * thermalMagnitude);

    this.state = {
      arcuateDrive: arcuate,
      preopticThermalDrive: thermal,
      vmhEnergyDrive: vmh,
      thirstDrive: thirst,
      hungerDrive: hunger,
      thermoregulationDrive: thermalMagnitude,
      autonomicOutput: clamp01(0.34 * hunger + 0.24 * thirst + 0.26 * thermalMagnitude + 0.16 * stress),
      endocrineOutput: clamp01(0.38 * arcuate + 0.22 * vmh + 0.20 * thirst + 0.20 * stress),
      homeostaticError: error,
      recoveryDrive: clamp01(0.58 * error + 0.22 * sleep + 0.20 * (1 - stress)),
    };
    return { ...this.state };
  }

  public getState(): HypothalamicHomeostasisState { return { ...this.state }; }
  public reset(): void {
    this.state = {
      arcuateDrive: 0, preopticThermalDrive: 0, vmhEnergyDrive: 0,
      thirstDrive: 0, hungerDrive: 0, thermoregulationDrive: 0,
      autonomicOutput: 0, endocrineOutput: 0, homeostaticError: 0, recoveryDrive: 0,
    };
  }
}
