import type { CellularSubstrate } from './CellularSubstrate';
import { checkpointTree, checkpointRange, compatibleConfig } from './checkpointValidation';

/** Finite PI -> PI4P -> PIP2 supply. Concentrations use the cytosolic reference volume. */
export interface PhosphoinositideSynthesisConfig {
  initialPiUm: number;
  initialPi4pUm: number;
  pi4pCapacityUm: number;
  pi4KinasePerMs: number;
  pip5KinasePerMs: number;
  targetPip2Um: number;
  recycling?: {
    dagKinasePerMs: number;
    cdpDagSynthasePerMs: number;
    piSynthasePerMs: number;
    initialCtpUm: number;
    initialInositolUm: number;
    regeneration?: {
      cmpKinasePerMs: number;
      ndpKinasePerMs: number;
      ip2PhosphatasePerMs: number;
      ip1PhosphatasePerMs: number;
    };
  };
}

export class PhosphoinositideSynthesis {
  private readonly config: PhosphoinositideSynthesisConfig;
  private piUm: number;
  private pi4pUm: number;
  private recycling?: { paUm: number; cdpDagUm: number; ctpUm: number;
    inositolUm: number; cmpUm: number; pyrophosphateUm: number };
  private regeneration?: { cdpUm: number; ip2Um: number; ip1Um: number;
    piSynthesizedUm: number; inositolReturnedUm: number; ctpRegeneratedUm: number };

  constructor(config: PhosphoinositideSynthesisConfig) {
    const { recycling, ...kinases } = config ?? {};
    if (!config || !Object.values(kinases).every(value => Number.isFinite(value) && value >= 0) ||
        !['initialPiUm', 'initialPi4pUm', 'pi4pCapacityUm', 'pi4KinasePerMs', 'pip5KinasePerMs', 'targetPip2Um']
          .every(key => Object.hasOwn(config, key))) {
      throw new Error('Finite non-negative phosphoinositide pools and kinase rates required');
    }
    if (!Number.isFinite(config.initialPiUm + config.initialPi4pUm)) {
      throw new Error('Unrepresentable total phosphoinositide pool');
    }
    if (config.initialPi4pUm > config.pi4pCapacityUm) throw new Error('PI4P initial pool exceeds its capacity');
    if (recycling !== undefined && (!recycling ||
        !['dagKinasePerMs', 'cdpDagSynthasePerMs', 'piSynthasePerMs', 'initialCtpUm', 'initialInositolUm']
          .every(key => Object.hasOwn(recycling, key)) ||
        !Object.entries(recycling).filter(([key]) => key !== 'regeneration')
          .every(([, value]) => typeof value === 'number' && Number.isFinite(value) && value >= 0))) {
      throw new Error('Finite recycling rates and explicit CTP/inositol pools required');
    }
    const regeneration = recycling?.regeneration;
    if (regeneration !== undefined && (!regeneration ||
        !['cmpKinasePerMs', 'ndpKinasePerMs', 'ip2PhosphatasePerMs', 'ip1PhosphatasePerMs']
          .every(key => Object.hasOwn(regeneration, key)) ||
        !Object.values(regeneration).every(value => Number.isFinite(value) && value >= 0))) {
      throw new Error('Finite non-negative nucleotide and inositol regeneration rates required');
    }
    if (!Number.isFinite(config.initialPiUm + config.initialPi4pUm +
        (recycling?.initialCtpUm ?? 0) + (recycling?.initialInositolUm ?? 0))) {
      throw new Error('Unrepresentable recycling inventory');
    }
    this.config = structuredClone(config);
    this.piUm = config.initialPiUm;
    this.pi4pUm = config.initialPi4pUm;
    this.reset();
  }

  public exportCheckpoint() {
    return { config: structuredClone(this.config), piUm: this.piUm, pi4pUm: this.pi4pUm,
      ...(this.recycling ? { recycling: { ...this.recycling } } : {}),
      ...(this.regeneration ? { regeneration: { ...this.regeneration } } : {}) };
  }

  public importCheckpoint(input: unknown): void {
    const state = checkpointTree(input, this.exportCheckpoint());
    compatibleConfig(state.config, this.config);
    checkpointRange([state.piUm, state.pi4pUm]);
    checkpointRange([state.pi4pUm], 0, this.config.pi4pCapacityUm);
    const recycledPi = state.regeneration?.piSynthesizedUm ?? state.recycling?.cmpUm ?? 0;
    const initialPool = this.config.initialPiUm + this.config.initialPi4pUm + recycledPi;
    if (state.recycling && this.config.recycling) {
      const r = state.recycling, c = this.config.recycling;
      checkpointRange(Object.values(r));
      if (state.regeneration) checkpointRange(Object.values(state.regeneration));
      const tolerance = 1e-9 * Math.max(1, c.initialCtpUm, c.initialInositolUm);
      if (Math.abs(r.ctpUm + r.cdpDagUm + r.cmpUm + (state.regeneration?.cdpUm ?? 0) - c.initialCtpUm) > tolerance ||
          Math.abs(r.inositolUm + recycledPi - (state.regeneration?.inositolReturnedUm ?? 0) - c.initialInositolUm) > tolerance ||
          Math.abs(r.pyrophosphateUm + r.ctpUm - (state.regeneration?.ctpRegeneratedUm ?? 0) - c.initialCtpUm) > tolerance) {
        throw new Error('Recycling checkpoint violates nucleotide or inositol balance');
      }
    }
    if (!Number.isFinite(initialPool) || !Number.isFinite(state.piUm + state.pi4pUm) ||
        state.piUm + state.pi4pUm > initialPool + 1e-12 * Math.max(1, initialPool)) {
      throw new Error('Phosphoinositide checkpoint exceeds its supplied precursor pool');
    }
    this.piUm = state.piUm;
    this.pi4pUm = state.pi4pUm;
    this.recycling = state.recycling ? { ...state.recycling } : undefined;
    this.regeneration = state.regeneration ? { ...state.regeneration } : undefined;
  }

  public validateLipidTotal(substrate: CellularSubstrate): void {
    const state = substrate.getState(), initial = substrate.getConfig();
    const expected = this.config.initialPiUm + this.config.initialPi4pUm +
      initial.initialPip2ConcentrationUm + initial.initialDagConcentrationUm;
    const actual = this.piUm + this.pi4pUm + (this.recycling?.paUm ?? 0) +
      (this.recycling?.cdpDagUm ?? 0) + state.pip2ConcentrationUm + state.dagConcentrationUm;
    if (!Number.isFinite(actual) || Math.abs(actual - expected) > 1e-8 * Math.max(1, expected)) {
      throw new Error('Membrane lipid checkpoint violates precursor conservation');
    }
    if (this.regeneration && this.recycling && this.config.recycling) {
      const initialInositol = expected - initial.initialDagConcentrationUm + initial.initialIp3ConcentrationUm +
        this.config.recycling.initialInositolUm;
      const actualInositol = this.piUm + this.pi4pUm + state.pip2ConcentrationUm + state.ip3ConcentrationUm +
        this.regeneration.ip2Um + this.regeneration.ip1Um + this.recycling.inositolUm;
      if (!Number.isFinite(actualInositol) || Math.abs(actualInositol - initialInositol) > 1e-8 * Math.max(1, initialInositol)) {
        throw new Error('Membrane checkpoint violates total inositol conservation');
      }
    }
  }

  public reset(): void {
    this.piUm = this.config.initialPiUm;
    this.pi4pUm = this.config.initialPi4pUm;
    const r = this.config.recycling;
    this.recycling = r ? { paUm: 0, cdpDagUm: 0, ctpUm: r.initialCtpUm,
      inositolUm: r.initialInositolUm, cmpUm: 0, pyrophosphateUm: 0 } : undefined;
    this.regeneration = r?.regeneration ? { cdpUm: 0, ip2Um: 0, ip1Um: 0,
      piSynthesizedUm: 0, inositolReturnedUm: 0, ctpRegeneratedUm: 0 } : undefined;
  }

  public receiveIp3Degradation(degradedUm: number): void {
    if (!Number.isFinite(degradedUm) || degradedUm < 0) throw new Error('Invalid IP3 degradation amount');
    if (!this.regeneration) return;
    const next = this.regeneration.ip2Um + degradedUm;
    if (!Number.isFinite(next)) throw new Error('Unrepresentable inositol phosphate pool');
    this.regeneration.ip2Um = next;
  }

  private regeneratePrecursors(substrate: CellularSubstrate, dtMs: number, unitsPerUm: number): number {
    const state = this.regeneration, recycling = this.recycling, rates = this.config.recycling?.regeneration;
    if (!state || !recycling || !rates) return 0;
    const phosphorylatedCmp = Math.min(recycling.cmpUm * -Math.expm1(-rates.cmpKinasePerMs * dtMs),
      substrate.getState().atpUnits / unitsPerUm);
    const nextCdp = state.cdpUm + phosphorylatedCmp;
    if (![nextCdp, recycling.ctpUm + nextCdp, recycling.inositolUm + state.ip1Um + state.ip2Um,
      state.ctpRegeneratedUm + nextCdp, state.inositolReturnedUm + state.ip1Um + state.ip2Um].every(Number.isFinite)) {
      throw new Error('Regeneration pool outside representable range');
    }
    let atp = substrate.consumeAtp(phosphorylatedCmp * unitsPerUm);
    recycling.cmpUm -= phosphorylatedCmp;
    state.cdpUm = nextCdp;
    const regeneratedCtp = Math.min(state.cdpUm * -Math.expm1(-rates.ndpKinasePerMs * dtMs),
      substrate.getState().atpUnits / unitsPerUm);
    atp += substrate.consumeAtp(regeneratedCtp * unitsPerUm);
    state.cdpUm -= regeneratedCtp;
    recycling.ctpUm += regeneratedCtp;
    state.ctpRegeneratedUm += regeneratedCtp;
    const dephosphorylatedIp2 = state.ip2Um * -Math.expm1(-rates.ip2PhosphatasePerMs * dtMs);
    state.ip2Um -= dephosphorylatedIp2;
    state.ip1Um += dephosphorylatedIp2;
    const returnedInositol = state.ip1Um * -Math.expm1(-rates.ip1PhosphatasePerMs * dtMs);
    state.ip1Um -= returnedInositol;
    recycling.inositolUm += returnedInositol;
    state.inositolReturnedUm += returnedInositol;
    return atp;
  }

  public step(substrate: CellularSubstrate, dtMs: number) {
    if (!Number.isFinite(dtMs) || dtMs < 0) throw new Error('Finite non-negative lipid synthesis dt required');
    const unitsPerUm = 6.02214076e23 *
      substrate.getConfig().intracellularVolumeFemtoliters * 1e-21 / 10000;
    if (!Number.isFinite(unitsPerUm) || unitsPerUm <= 0) {
      throw new Error('Phosphoinositide reference volume outside representable range');
    }
    let recyclingAtp = this.regeneratePrecursors(substrate, dtMs, unitsPerUm);
    const r = this.recycling, rates = this.config.recycling;
    if (r && rates) {
      const dagRequest = substrate.getState().dagConcentrationUm * -Math.expm1(-rates.dagKinasePerMs * dtMs);
      // Preflight all potential additions before changing the shared ATP/DAG ledger.
      if (![r.paUm + dagRequest, r.cdpDagUm + r.paUm + dagRequest,
        this.piUm + r.cdpDagUm + r.paUm + dagRequest,
        r.pyrophosphateUm + r.paUm + dagRequest,
        r.cmpUm + r.cdpDagUm + r.paUm + dagRequest,
        (this.regeneration?.piSynthesizedUm ?? 0) + r.cdpDagUm + r.paUm + dagRequest].every(Number.isFinite)) {
        throw new Error('Recycling pool outside representable range');
      }
      const phosphorylated = substrate.phosphorylateDag(dagRequest);
      recyclingAtp += phosphorylated.atpUnitsConsumed;
      r.paUm += phosphorylated.phosphorylatedUm;
      const activated = Math.min(r.paUm * -Math.expm1(-rates.cdpDagSynthasePerMs * dtMs), r.ctpUm);
      r.paUm -= activated;
      r.ctpUm -= activated;
      r.cdpDagUm += activated;
      r.pyrophosphateUm += activated;
      const synthesized = Math.min(r.cdpDagUm * -Math.expm1(-rates.piSynthasePerMs * dtMs), r.inositolUm);
      r.cdpDagUm -= synthesized;
      r.inositolUm -= synthesized;
      r.cmpUm += synthesized;
      this.piUm += synthesized;
      if (this.regeneration) this.regeneration.piSynthesizedUm += synthesized;
    }
    const piPhosphorylatedUm = Math.min(
      this.piUm * -Math.expm1(-this.config.pi4KinasePerMs * dtMs),
      Math.max(0, this.config.pi4pCapacityUm - this.pi4pUm),
      substrate.getState().atpUnits / unitsPerUm,
    );
    const nextPi4p = this.pi4pUm + piPhosphorylatedUm;
    if (!Number.isFinite(nextPi4p)) throw new Error('Phosphoinositide pool outside representable range');
    const pi4kAtp = substrate.consumeAtp(piPhosphorylatedUm * unitsPerUm);
    this.piUm -= piPhosphorylatedUm;
    this.pi4pUm = nextPi4p;
    const request = Math.min(
      this.pi4pUm * -Math.expm1(-this.config.pip5KinasePerMs * dtMs),
      Math.max(0, this.config.targetPip2Um - substrate.getState().pip2ConcentrationUm),
    );
    const produced = substrate.synthesizePip2(request);
    this.pi4pUm -= produced.synthesizedUm;
    return { piPhosphorylatedUm, pip2SynthesizedUm: produced.synthesizedUm,
      atpUnitsConsumed: recyclingAtp + pi4kAtp + produced.atpUnitsConsumed };
  }
}
