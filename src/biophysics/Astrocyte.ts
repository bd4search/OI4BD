/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 5: Astrocyte — গ্লিয়াল হোমরিওস্ট্যাসিস ও এনার্জি কাপলিং ইঞ্জিন
 * 
 * প্রধান কার্যক্রম:
 *   ১. Kir4.1 চ্যানেলের মাধ্যমে বহিঃস্থ পটাশিয়াম বাফারিং (Spatial K+ Buffering)
 *      — অতিরিক্ত স্পাইকিংয়ে [K+]o কে স্বাভাবিক ৩.৫ mM-এ ফিরিয়ে আনে এবং সিজার রোধ করে।
 *   ২. GLT-1/EAAT2 ট্রান্সপোর্টার দ্বারা অতিরিক্ত গ্লুটামেট শোষণ ও গ্লুটামিনে রূপান্তর।
 *   ৩. Astrocyte-to-Neuron Lactate Shuttle (ANLS): নিউরনে এটিপি ঘাটতি দেখা দিলে
 *      গ্লুকোজ হতে ল্যাকটেট তৈরি করে নিউরনের মাইটোকনড্রিয়াতে শক্তি সরবরাহ করা।
 */

import { Mitochondria } from './Mitochondria';

export interface AstrocyteConfig {
  baselineExtracellularKMm: number; // প্রমিত: 3.5 mM
  bufferingRatePerSec: number;       // Kir4.1 বাফারিং হার (s^-1) - প্রমিত: 25.0
  glutamateUptakeRatePerSec: number; // GLT-1 শোষণ হার (s^-1) - প্রমিত: 40.0
  lactateShuttleRatePerSec: number;  // ল্যাকটেট পরিবহন হার - প্রমিত: 5.0
  glutamineConversionRatePerSec: number;
}

export interface AstrocyteState {
  extracellularKMm: number;
  totalPotassiumBuffered: number;
  totalGlutamateAbsorbed: number;
  totalLactateDelivered: number;
  isBufferingActive: boolean;
  lactateShuttleActive: boolean;
  glutaminePoolMm: number;
  sodiumLoadFromGlutamate: number;
}

export class Astrocyte {
  private config: AstrocyteConfig;
  private extracellularKMm: number;
  private totalPotassiumBuffered: number = 0;
  private totalGlutamateAbsorbed: number = 0;
  private totalLactateDelivered: number = 0;
  private isBufferingActive: boolean = true;
  private glutaminePoolMm = 0;
  private sodiumLoadFromGlutamate = 0;

  constructor(customConfig?: Partial<AstrocyteConfig>) {
    this.config = {
      baselineExtracellularKMm: 3.5,
      bufferingRatePerSec: 25.0,
      glutamateUptakeRatePerSec: 40.0,
      lactateShuttleRatePerSec: 5.0,
      glutamineConversionRatePerSec: 8.0,
      ...customConfig,
    };
    this.extracellularKMm = this.config.baselineExtracellularKMm;
  }

  /**
   * বহিঃস্থ পটাশিয়াম [K+]o ঘনত্ব বৃদ্ধি (উচ্চ ফ্রিকোয়েন্সি স্পাইক থেকে নির্গত)
   */
  public accumulateExtracellularPotassium(amountMm: number): void {
    this.extracellularKMm += amountMm;
  }

  /**
   * এক টাইম স্টেপ dt (ms)-এ Kir4.1 পটাশিয়াম বাফারিং
   * d[K+]o/dt = - k_buf * ([K+]o - [K+]o,base)
   */
  public bufferPotassium(dtMs: number): number {
    if (!this.isBufferingActive) return this.extracellularKMm;

    const excessK = this.extracellularKMm - this.config.baselineExtracellularKMm;
    if (excessK > 0) {
      const clearance = excessK * (this.config.bufferingRatePerSec / 1000.0) * dtMs;
      const actualClearance = Math.min(excessK, clearance);
      this.extracellularKMm -= actualClearance;
      this.totalPotassiumBuffered += actualClearance;
    }
    return this.extracellularKMm;
  }

  /**
   * সিন্যাপ্টিক ক্লেফট থেকে অতিরিক্ত গ্লুটামেট শোষণ (GLT-1)
   */
  public absorbSynapticGlutamate(cleftGlutamateMm: number, dtMs: number): number {
    if (cleftGlutamateMm <= 0) return 0;

    const absorbed = cleftGlutamateMm * (this.config.glutamateUptakeRatePerSec / 1000.0) * dtMs;
    const actualAbsorbed = Math.min(cleftGlutamateMm, absorbed);
    this.totalGlutamateAbsorbed += actualAbsorbed;
    this.sodiumLoadFromGlutamate += actualAbsorbed;
    this.glutaminePoolMm += actualAbsorbed;
    return actualAbsorbed;
  }

  /**
   * Astrocyte-to-Neuron Lactate Shuttle (ANLS):
   * নিউরনের মাইটোকনড্রিয়ায় এটিপি স্তর ৮০% এর নিচে নামলে ল্যাকটেট এনার্জি সরবরাহ করে রিচার্জ করা।
   */
  public convertGlutamine(dtMs: number): number {
    const converted = Math.min(this.glutaminePoolMm, this.glutaminePoolMm * (this.config.glutamineConversionRatePerSec / 1000) * dtMs);
    this.glutaminePoolMm -= converted;
    return converted;
  }

  public shuttleLactateToNeuron(mitochondria: Mitochondria, dtMs: number): number {
    const mitoState = mitochondria.getState();
    let delivered = 0;

    if (mitoState.atpPercentage < 80.0) {
      // ল্যাকটেট প্যাকেট ডেলিভারি
      const lactateUnits = (this.config.lactateShuttleRatePerSec / 1000.0) * dtMs * 15.0;
      mitochondria.setAtpLevel(mitoState.currentAtp + lactateUnits);
      this.totalLactateDelivered += lactateUnits;
      delivered = lactateUnits;
    }
    return delivered;
  }

  public setBufferingActive(active: boolean): void {
    this.isBufferingActive = active;
  }

  public getExtracellularKMm(): number {
    return this.extracellularKMm;
  }

  public getState(): AstrocyteState {
    return {
      extracellularKMm: this.extracellularKMm,
      totalPotassiumBuffered: this.totalPotassiumBuffered,
      totalGlutamateAbsorbed: this.totalGlutamateAbsorbed,
      totalLactateDelivered: this.totalLactateDelivered,
      isBufferingActive: this.isBufferingActive,
      lactateShuttleActive: this.totalLactateDelivered > 0,
      glutaminePoolMm: this.glutaminePoolMm,
      sodiumLoadFromGlutamate: this.sodiumLoadFromGlutamate,
    };
  }

  public reset(): void {
    this.extracellularKMm = this.config.baselineExtracellularKMm;
    this.totalPotassiumBuffered = 0;
    this.totalGlutamateAbsorbed = 0;
    this.totalLactateDelivered = 0;
    this.isBufferingActive = true;
    this.glutaminePoolMm = 0;
    this.sodiumLoadFromGlutamate = 0;
  }
}
