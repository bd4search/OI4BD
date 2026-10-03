/**
 * OI4BD Phase 1 — Cytosolic Ca2+ buffer kinetics
 *
 * একটি aggregate cytosolic Ca2+-binding buffer-এর reversible
 * binding/unbinding reaction model করে:
 *
 *   Ca2+ + B <-> CaB
 *
 * Buffering free Ca2+ transient-এর amplitude ও time-course সীমিত করে,
 * কিন্তু Ca2+ ধ্বংস বা তৈরি করে না। তাই bound/free Ca2+ একই cytosolic
 * compartment-এর মোট Ca2+ conservation বজায় রাখে।
 */

import type { CellularSubstrate } from './CellularSubstrate';

export interface CalciumBufferingConfig {
  totalBufferSitesMm: number;
  calciumDissociationConstantMm: number;
  calciumBindingRatePerMmMs: number;
  calciumUnbindingRatePerMs: number;
}

export interface CalciumBufferingResult {
  bindingRequestedMm: number;
  bindingCompletedMm: number;
  unbindingRequestedMm: number;
  unbindingCompletedMm: number;
  netBoundCalciumDeltaMm: number;
  freeCalciumDeltaMm: number;
  bufferOccupancyFraction: number;
  bufferPowerKappa: number;
}

export class CalciumBuffering {
  private readonly config: CalciumBufferingConfig;

  constructor(custom?: Partial<CalciumBufferingConfig>) {
    this.config = {
      totalBufferSitesMm: 0.02,
      calciumDissociationConstantMm: 0.0005,
      calciumBindingRatePerMmMs: 100,
      calciumUnbindingRatePerMs: 0.05,
      ...custom,
    };

    if (
      this.config.totalBufferSitesMm <= 0 ||
      this.config.calciumDissociationConstantMm <= 0 ||
      this.config.calciumBindingRatePerMmMs < 0 ||
      this.config.calciumUnbindingRatePerMs < 0
    ) {
      throw new Error('calcium buffer parameters must be non-negative and capacities/constants positive');
    }

    for (const value of Object.values(this.config)) {
      if (!Number.isFinite(value)) {
        throw new Error('calcium buffer parameters must be finite');
      }
    }
  }

  public getConfig(): CalciumBufferingConfig {
    return { ...this.config };
  }

  public step(
    substrate: CellularSubstrate,
    dtMs: number,
  ): CalciumBufferingResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) {
      throw new Error('calcium buffer dt must be finite and non-negative');
    }

    const state = substrate.getState();
    const freeCa = state.intracellular.Ca;
    const boundCa = state.cytosolicCalciumBufferBoundMm;
    const freeSites = Math.max(
      0,
      this.config.totalBufferSitesMm - boundCa,
    );

    const bindingRequestedMm =
      this.config.calciumBindingRatePerMmMs * freeCa * freeSites * dtMs;
    const unbindingRequestedMm =
      this.config.calciumUnbindingRatePerMs * boundCa * dtMs;

    const bindingCompletedMm = Math.min(
      bindingRequestedMm,
      freeCa,
      freeSites,
    );
    const unbindingCompletedMm = Math.min(
      unbindingRequestedMm,
      boundCa + bindingCompletedMm,
    );

    const netBoundCalciumDeltaMm =
      bindingCompletedMm - unbindingCompletedMm;

    if (netBoundCalciumDeltaMm > 0) {
      substrate.bindCytosolicCalciumToBuffer(netBoundCalciumDeltaMm);
    } else if (netBoundCalciumDeltaMm < 0) {
      substrate.releaseCalciumFromCytosolicBuffer(
        -netBoundCalciumDeltaMm,
      );
    }

    const after = substrate.getState();
    const occupancy =
      this.config.totalBufferSitesMm > 0
        ? after.cytosolicCalciumBufferBoundMm /
          this.config.totalBufferSitesMm
        : 0;
    const ca = after.intracellular.Ca;
    const kappa =
      this.config.totalBufferSitesMm *
      this.config.calciumDissociationConstantMm /
      ((ca + this.config.calciumDissociationConstantMm) ** 2);

    return {
      bindingRequestedMm,
      bindingCompletedMm,
      unbindingRequestedMm,
      unbindingCompletedMm,
      netBoundCalciumDeltaMm,
      freeCalciumDeltaMm: -netBoundCalciumDeltaMm,
      bufferOccupancyFraction: occupancy,
      bufferPowerKappa: kappa,
    };
  }
}
