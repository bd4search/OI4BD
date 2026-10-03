/**
 * OI4BD Phase 6 — GPCR / Gαq nucleotide-cycle engine
 *
 * Aggregate Gαq switch:
 * receptor activation -> GDP/GTP exchange -> active GTP-bound Gαq
 * -> intrinsic/GAP-like GTP hydrolysis -> inactive GDP-bound state.
 *
 * The active fraction is a bounded cellular signaling state, not a claim
 * of isoform-specific human molecular counts.
 */

export interface GqProteinConfig {
  activationHalfSignal: number;
  activationHillCoefficient: number;
  maxActivationPerMs: number;
  gtpHydrolysisPerMs: number;
}

export interface GqProteinResult {
  receptorActivationSignal: number;
  activationFraction: number;
  activeFractionBefore: number;
  gtpLoadingFraction: number;
  gtpHydrolysisFraction: number;
  activeFractionAfter: number;
}

const DEFAULT_CONFIG: GqProteinConfig = {
  activationHalfSignal: 0.5,
  activationHillCoefficient: 2,
  maxActivationPerMs: 8,
  gtpHydrolysisPerMs: 0.08,
};

export class GqProtein {
  private readonly config: GqProteinConfig;
  private receptorActivationSignal = 0;
  private activeFraction = 0;
  private lastResult: GqProteinResult;

  constructor(custom?: Partial<GqProteinConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public setReceptorActivationSignal(signal: number): void {
    if (!Number.isFinite(signal) || signal < 0 || signal > 1) {
      throw new Error('Gq receptor activation signal must be between 0 and 1');
    }
    this.receptorActivationSignal = signal;
  }

  public getReceptorActivationSignal(): number {
    return this.receptorActivationSignal;
  }

  public getActiveFraction(): number {
    return this.activeFraction;
  }

  public getConfig(): GqProteinConfig {
    return { ...this.config };
  }

  public getLastResult(): GqProteinResult {
    return { ...this.lastResult };
  }

  public estimateActivationFraction(signal = this.receptorActivationSignal): number {
    if (!Number.isFinite(signal) || signal < 0 || signal > 1) {
      throw new Error('Gq activation signal must be between 0 and 1');
    }
    const signalPower = Math.pow(signal, this.config.activationHillCoefficient);
    const halfPower = Math.pow(
      this.config.activationHalfSignal,
      this.config.activationHillCoefficient,
    );
    return signalPower / (halfPower + signalPower);
  }

  public step(
    substrate: {
      setGqActiveFraction(value: number): void;
    },
    dtMs: number,
  ): GqProteinResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const activeBefore = this.activeFraction;
    const activationFraction = this.estimateActivationFraction();

    const requestedLoading =
      (1 - this.activeFraction) *
      this.config.maxActivationPerMs *
      activationFraction *
      dtMs;

    const gtpLoadingFraction = Math.min(
      1 - this.activeFraction,
      Math.max(0, requestedLoading),
    );

    this.activeFraction += gtpLoadingFraction;

    const requestedHydrolysis =
      this.activeFraction * this.config.gtpHydrolysisPerMs * dtMs;

    const gtpHydrolysisFraction = Math.min(
      this.activeFraction,
      Math.max(0, requestedHydrolysis),
    );

    this.activeFraction -= gtpHydrolysisFraction;
    this.activeFraction = Math.min(1, Math.max(0, this.activeFraction));

    substrate.setGqActiveFraction(this.activeFraction);

    this.lastResult = {
      receptorActivationSignal: this.receptorActivationSignal,
      activationFraction,
      activeFractionBefore: activeBefore,
      gtpLoadingFraction,
      gtpHydrolysisFraction,
      activeFractionAfter: this.activeFraction,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.receptorActivationSignal = 0;
    this.activeFraction = 0;
    this.lastResult = this.createEmptyResult();
  }

  private createEmptyResult(): GqProteinResult {
    return {
      receptorActivationSignal: 0,
      activationFraction: 0,
      activeFractionBefore: 0,
      gtpLoadingFraction: 0,
      gtpHydrolysisFraction: 0,
      activeFractionAfter: 0,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.activationHalfSignal,
      this.config.activationHillCoefficient,
      this.config.maxActivationPerMs,
      this.config.gtpHydrolysisPerMs,
    ];

    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Gq configuration must contain positive finite values');
    }
  }
}
