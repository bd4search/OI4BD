/**
 * OI4BD Phase 3 — Phospholipase C / IP3 second-messenger engine
 *
 * Aggregate membrane-signaling model:
 * receptor activation -> PLC activation -> PIP2 hydrolysis -> IP3 + DAG.
 *
 * IP3 is stored in CellularSubstrate and becomes the authoritative input
 * for the downstream IP3 receptor. DAG is tracked as a produced second
 * messenger but no PKC pathway is activated in this batch.
 */

export interface PhospholipaseCConfig {
  maxHydrolysisUmPerMs: number;
  activationHalfSignal: number;
  activationHillCoefficient: number;
  ip3DecayPerMs: number;
}

export interface PhospholipaseCResult {
  receptorActivationSignal: number;
  plcActivationFraction: number;
  pip2BeforeUm: number;
  pip2HydrolyzedUm: number;
  pip2AfterUm: number;
  ip3ProducedUm: number;
  ip3DecayedUm: number;
  ip3AfterUm: number;
  dagProducedUm: number;
  dagAfterUm: number;
}

const DEFAULT_CONFIG: PhospholipaseCConfig = {
  maxHydrolysisUmPerMs: 0.5,
  activationHalfSignal: 0.5,
  activationHillCoefficient: 2,
  ip3DecayPerMs: 0.01,
};

export class PhospholipaseC {
  private readonly config: PhospholipaseCConfig;
  private receptorActivationSignal = 0;
  private lastResult: PhospholipaseCResult;

  constructor(custom?: Partial<PhospholipaseCConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...custom };
    this.validateConfig();
    this.lastResult = this.createEmptyResult();
  }

  public setReceptorActivationSignal(signal: number): void {
    if (!Number.isFinite(signal) || signal < 0 || signal > 1) {
      throw new Error('PLC receptor activation signal must be between 0 and 1');
    }
    this.receptorActivationSignal = signal;
  }

  public getReceptorActivationSignal(): number {
    return this.receptorActivationSignal;
  }

  public getConfig(): PhospholipaseCConfig {
    return { ...this.config };
  }

  public getLastResult(): PhospholipaseCResult {
    return { ...this.lastResult };
  }

  public estimateActivationFraction(signal = this.receptorActivationSignal): number {
    if (!Number.isFinite(signal) || signal < 0 || signal > 1) {
      throw new Error('PLC activation signal must be between 0 and 1');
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
      getState(): {
        pip2ConcentrationUm: number;
        ip3ConcentrationUm: number;
        dagConcentrationUm: number;
      };
      hydrolyzePip2(hydrolyzedUm: number): {
        hydrolyzedPip2Um: number;
        ip3ProducedUm: number;
        dagProducedUm: number;
      };
      decayIp3(decayFraction: number): number;
    },
    dtMs: number,
  ): PhospholipaseCResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('dtMs must be finite and non-negative');
    }

    const before = substrate.getState();
    const plcActivationFraction = this.estimateActivationFraction();
    const requestedHydrolysis =
      this.config.maxHydrolysisUmPerMs *
      plcActivationFraction *
      dtMs;

    const hydrolysis = substrate.hydrolyzePip2(requestedHydrolysis);
    const decayFraction = 1 - Math.exp(-this.config.ip3DecayPerMs * dtMs);
    const ip3DecayedUm = substrate.decayIp3(decayFraction);
    const after = substrate.getState();

    this.lastResult = {
      receptorActivationSignal: this.receptorActivationSignal,
      plcActivationFraction,
      pip2BeforeUm: before.pip2ConcentrationUm,
      pip2HydrolyzedUm: hydrolysis.hydrolyzedPip2Um,
      pip2AfterUm: after.pip2ConcentrationUm,
      ip3ProducedUm: hydrolysis.ip3ProducedUm,
      ip3DecayedUm,
      ip3AfterUm: after.ip3ConcentrationUm,
      dagProducedUm: hydrolysis.dagProducedUm,
      dagAfterUm: after.dagConcentrationUm,
    };

    return this.getLastResult();
  }

  public reset(): void {
    this.receptorActivationSignal = 0;
    this.lastResult = this.createEmptyResult();
  }

  private createEmptyResult(): PhospholipaseCResult {
    return {
      receptorActivationSignal: 0,
      plcActivationFraction: 0,
      pip2BeforeUm: 0,
      pip2HydrolyzedUm: 0,
      pip2AfterUm: 0,
      ip3ProducedUm: 0,
      ip3DecayedUm: 0,
      ip3AfterUm: 0,
      dagProducedUm: 0,
      dagAfterUm: 0,
    };
  }

  private validateConfig(): void {
    const positive = [
      this.config.maxHydrolysisUmPerMs,
      this.config.activationHalfSignal,
      this.config.activationHillCoefficient,
      this.config.ip3DecayPerMs,
    ];
    if (!positive.every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('PLC configuration must contain positive finite values');
    }
  }
}
