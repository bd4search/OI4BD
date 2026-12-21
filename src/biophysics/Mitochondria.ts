/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 2: Mitochondria & Cellular ATP Metabolic Engine
 * 
 * মাইটোকনড্রিয়াল এটিপি শক্তি ব্যবস্থা:
 *   - বেসলাইন এনার্জি পুল (ATP Reservoir)
 *   - Na+/K+ ATPase পাম্পের মাধ্যমে আয়ন পুনঃভারসাম্য বজায় রাখতে এটিপি ক্ষয় (3 Na+ : 2 K+ : 1 ATP)
 *   - সেলুলার রেস্পিরেশনের মাধ্যমে এটিপি পুনরুৎপাদন (Oxidative Phosphorylation)
 *   - অতিরিক্ত স্পাইকিংয়ে মেটাবলিক ক্লান্তি (Metabolic Exhaustion) ও চ্যানেল কাইনেটিক্স মন্থরকরণ।
 */

import { CellularSubstrate, validateEnergyLedger, type EnergyLedgerCheckpoint } from './CellularSubstrate';
import { CellularRespiration, type CellularRespirationConfig, type MetabolicDelivery, type RespirationResult, type RespirationCheckpoint } from './CellularRespiration';

export interface MitochondriaCheckpoint {
  schema: 'oi.mitochondria.v1';
  owner: 'substrate' | 'standalone';
  config: MitochondriaConfig;
  energy: EnergyLedgerCheckpoint;
  respiration: RespirationCheckpoint;
}

export interface MitochondriaConfig {
  /** সর্বোচ্চ এটিপি ধারণক্ষমতা (ইউনিটস) - ডিফল্ট: 10,000 */
  maxAtpCapacity: number;
  /** এটিপি পুনরুৎপাদন হার (ইউনিটস প্রতি সেকেন্ড) - ডিফল্ট: 20.0 */
  regenerationRatePerSec: number;
  /** বেসাল বিপাকীয় খরচ (ইউনিটস প্রতি সেকেন্ড) - ডিফল্ট: 1.0 */
  basalConsumptionPerSec: number;
  /** মেটাবলিক ক্লান্তি থ্রেশহোল্ড অনুপাত - ডিফল্ট: 0.20 (20%) */
  exhaustionThresholdRatio: number;
}

export interface MitochondriaState {
  currentAtp: number;
  maxCapacity: number;
  atpPercentage: number;
  isExhausted: boolean;
  kineticSpeedFactor: number;
  totalAtpConsumed: number;
  totalAtpRegenerated: number;
}

export class Mitochondria {
  private config: MitochondriaConfig;
  private currentAtp: number;
  private totalAtpConsumed: number = 0;
  private totalAtpRegenerated: number = 0;
  private readonly respiration: CellularRespiration;

  constructor(customConfig?: Partial<MitochondriaConfig>, private readonly substrate?: CellularSubstrate,
    respirationConfig?: Partial<Omit<CellularRespirationConfig, 'atpMoleculesPerUnit'>>) {
    if (respirationConfig && Object.hasOwn(respirationConfig, 'atpMoleculesPerUnit')) {
      throw new Error('Respiration uses the shared ATP molecule conversion');
    }
    this.respiration = new CellularRespiration(respirationConfig);
    this.config = {
      maxAtpCapacity: 10000,
      regenerationRatePerSec: 20.0,
      basalConsumptionPerSec: 1.0,
      exhaustionThresholdRatio: 0.20,
      ...customConfig,
    };
    if (Object.values(this.config).some(v => !Number.isFinite(v)) ||
        this.config.maxAtpCapacity <= 0 || this.config.regenerationRatePerSec < 0 ||
        this.config.basalConsumptionPerSec < 0 || this.config.exhaustionThresholdRatio <= 0 ||
        this.config.exhaustionThresholdRatio > 1) throw new Error('Invalid mitochondrial energy configuration');
    if (substrate && customConfig?.maxAtpCapacity !== undefined &&
        customConfig.maxAtpCapacity !== substrate.getState().atpCapacity) throw new Error('Attached ATP capacity belongs to substrate');
    this.currentAtp = this.config.maxAtpCapacity;
  }

  /**
   * অ্যাকশন পটেনশিয়াল এবং আয়ন পাম্পিং চলাকালীন এটিপি ব্যয়
   * Na+/K+ ATPase পাম্প প্রতি ৩টি Na+ বহির্গমন ও ২টি K+ অন্তর্গমনে ১টি ATP খরচ করে।
   * 
   * @param sodiumCurrentNa সক্রিয় সোডিয়াম কারেন্ট (nA)
   * @param potassiumCurrentNa সক্রিয় পটাশিয়াম কারেন্ট (nA)
   * @param dtMs অতিবাহিত সময় (ms)
   */
  public consumeEnergyForIonPumping(
    sodiumCurrentNa: number,
    potassiumCurrentNa: number,
    dtMs: number
  ): number {
    if (this.substrate) throw new Error('Attached membrane uses stoichiometric substrate pumps; legacy pump estimate is disabled');
    if (![sodiumCurrentNa, potassiumCurrentNa, dtMs].every(Number.isFinite) || dtMs < 0)
      throw new Error('Finite currents and non-negative dt required');
    // বেসাল খরচ
    const basalCost = (this.config.basalConsumptionPerSec / 1000.0) * dtMs;

    // আয়ন ফ্লাক্স অনুযায়ী পাম্পিং খরচ (nA × ms = picoCoulombs)
    // Standalone legacy normalized estimate only; not a physical ATP-molecule calibration.
    const activeFluxMagnitude = Math.abs(sodiumCurrentNa) + Math.abs(potassiumCurrentNa);
    const pumpCost = activeFluxMagnitude * 0.12 * dtMs;

    const totalCost = basalCost + pumpCost;
    return this.consumeDirectAtp(totalCost);
  }

  /**
   * মাইটোকনড্রিয়ায় এটিপি পুনরুৎপাদন (Oxidative Phosphorylation)
   * @param dtMs অতিবাহিত সময় (ms)
   */
  public regenerateEnergy(dtMs: number): void {
    // Compatibility fixture: explicitly assumes a perfused supply, not fuel-free ATP creation.
    this.advanceMetabolism(dtMs, { oxygenFraction: 1, glucoseFraction: 1, oxidativeCapacity: 1 });
  }

  public receiveLactateMolecules(molecules: number): number { return this.respiration.receiveLactate(molecules); }
  public getMetabolicState() { return this.respiration.getState(); }
  public exportCheckpoint(): MitochondriaCheckpoint {
    return { schema: 'oi.mitochondria.v1', owner: this.substrate ? 'substrate' : 'standalone',
      config: { ...this.config }, respiration: this.respiration.exportCheckpoint(),
      energy: this.substrate?.exportEnergyCheckpoint() ?? { atpUnits: this.currentAtp,
        atpCapacity: this.config.maxAtpCapacity, totalAtpConsumed: this.totalAtpConsumed,
        totalAtpRegenerated: this.totalAtpRegenerated, metabolicDemandRate: 0 } };
  }
  public validateCheckpoint(input: unknown): MitochondriaCheckpoint {
    if (!input || typeof input !== 'object') throw new Error('Invalid mitochondrial checkpoint');
    const cp = input as MitochondriaCheckpoint;
    if (cp.schema !== 'oi.mitochondria.v1' || cp.owner !== (this.substrate ? 'substrate' : 'standalone') || !cp.config ||
        (Object.keys(this.config) as Array<keyof MitochondriaConfig>).some(key => cp.config[key] !== this.config[key])) {
      throw new Error('Incompatible mitochondrial checkpoint');
    }
    const energy = validateEnergyLedger(cp.energy, this.getState().maxCapacity);
    if (!this.substrate && energy.metabolicDemandRate !== 0) throw new Error('Invalid standalone energy demand');
    const staged = new CellularRespiration(this.respiration.getConfig());
    staged.importCheckpoint(cp.respiration);
    return { schema: cp.schema, owner: cp.owner, config: { ...this.config }, energy, respiration: staged.exportCheckpoint() };
  }
  public importCheckpoint(input: unknown): void {
    const cp = this.validateCheckpoint(input);
    // Both owners have been validated before either is changed. No energy-creation API is used.
    this.respiration.importCheckpoint(cp.respiration);
    if (this.substrate) this.substrate.importEnergyCheckpoint(cp.energy);
    else {
      this.currentAtp = cp.energy.atpUnits;
      this.totalAtpConsumed = cp.energy.totalAtpConsumed;
      this.totalAtpRegenerated = cp.energy.totalAtpRegenerated;
    }
  }
  public advanceMetabolism(dtMs: number, delivery: MetabolicDelivery): RespirationResult {
    if (!Number.isFinite(dtMs) || dtMs < 0) throw new Error('Finite non-negative regeneration dt required');
    const energy = this.getState();
    const budget = Math.min(energy.maxCapacity - energy.currentAtp, this.config.regenerationRatePerSec * (dtMs / 1000));
    const result = this.respiration.step(dtMs, delivery, budget);
    const regen = result.atpUnitsGenerated;
    if (this.substrate) { this.substrate.regenerateAtp(regen); return result; }
    const previous = this.currentAtp;
    this.currentAtp = Math.min(this.config.maxAtpCapacity, this.currentAtp + regen);
    this.totalAtpRegenerated += (this.currentAtp - previous);
    return result;
  }

  /**
   * একটি টাইম স্টেপে বিপাকীয় হালনাগাদ
   */
  public step(sodiumCurrentNa: number, potassiumCurrentNa: number, dtMs: number): void {
    this.consumeEnergyForIonPumping(sodiumCurrentNa, potassiumCurrentNa, dtMs);
    this.regenerateEnergy(dtMs);
  }

  /**
   * চ্যানেলের গতি মন্থরকারী মেটাবলিক ফ্যাক্টর (0.2 থেকে 1.0)
   * পর্যাপ্ত এটিপি থাকলে ১.০ (পূর্ণ গতি), ক্লান্তি শুরু হলে চ্যানেল মন্থর হয়ে পড়ে।
   */
  public getKineticSpeedFactor(): number {
    const energy = this.substrate?.getState();
    const ratio = energy ? energy.atpUnits / energy.atpCapacity : this.currentAtp / this.config.maxAtpCapacity;
    const threshold = this.config.exhaustionThresholdRatio;

    if (ratio >= threshold) {
      return 1.0;
    }
    // থ্রেশহোল্ডের নিচে গেলে গতি কমতে কমতে ০.২ এ নেমে আসে
    const fraction = Math.max(0, ratio / threshold);
    return 0.2 + 0.8 * fraction;
  }

  /**
   * বর্তমান মাইটোকনড্রিয়াল বায়ো-এনার্জেটিক স্টেট
   */
  public getState(): MitochondriaState {
    const energy = this.substrate?.getState();
    const currentAtp = energy?.atpUnits ?? this.currentAtp;
    const maxCapacity = energy?.atpCapacity ?? this.config.maxAtpCapacity;
    const atpPercentage = currentAtp / maxCapacity * 100;
    const isExhausted = currentAtp / maxCapacity < this.config.exhaustionThresholdRatio;

    return {
      currentAtp,
      maxCapacity,
      atpPercentage,
      isExhausted,
      kineticSpeedFactor: this.getKineticSpeedFactor(),
      totalAtpConsumed: energy?.totalAtpConsumed ?? this.totalAtpConsumed,
      totalAtpRegenerated: energy?.totalAtpRegenerated ?? this.totalAtpRegenerated,
    };
  }

  /**
   * সরাসরি নির্দিষ্ট পরিমাণ এটিপি ড্রেন বা যুক্ত করা (পরীক্ষণের জন্য)
   */
  public setAtpLevel(units: number): void {
    if (!Number.isFinite(units)) throw new Error('Finite ATP level required');
    if (this.substrate) {
      const current = this.substrate.getState(), target = Math.max(0, Math.min(current.atpCapacity, units));
      if (target < current.atpUnits) this.substrate.consumeAtp(current.atpUnits - target);
      else this.substrate.regenerateAtp(target - current.atpUnits);
      return;
    }
    this.currentAtp = Math.max(0, Math.min(this.config.maxAtpCapacity, units));
  }

  public consumeDirectAtp(units: number): number {
    if (!Number.isFinite(units) || units < 0) throw new Error('Finite non-negative ATP consumption required');
    if (this.substrate) return this.substrate.consumeAtp(units);
    const actualConsumed = Math.min(this.currentAtp, units);
    this.currentAtp -= actualConsumed;
    this.totalAtpConsumed += actualConsumed;
    return actualConsumed;
  }

  public reset(): void {
    this.respiration.reset();
    if (this.substrate) { this.substrate.resetEnergyState(); return; }
    this.currentAtp = this.config.maxAtpCapacity;
    this.totalAtpConsumed = 0;
    this.totalAtpRegenerated = 0;
  }
}
