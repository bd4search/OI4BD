/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * মৌলিক জৈব-পদার্থবিজ্ঞান সংক্রান্ত ধ্রুবক (Fundamental Biophysical Constants)
 */

// গ্যাস ধ্রুবক R (J / (mol · K))
export const GAS_CONSTANT_R = 8.314462618;

// ফ্যারাডে ধ্রুবক F (Coulombs / mol)
export const FARADAY_CONSTANT_F = 96485.33212;

// শারীরবৃত্তীয় তাপমাত্রা (Physiological Temperature in Kelvin, 37°C)
export const DEFAULT_TEMPERATURE_KELVIN = 310.15;

// থার্মাল ভোল্টেজ ফ্যাক্টর RT/F (in Volts) = ~0.02672 V (~26.72 mV)
export const THERMAL_VOLTAGE_RT_OVER_F = (GAS_CONSTANT_R * DEFAULT_TEMPERATURE_KELVIN) / FARADAY_CONSTANT_F;

export interface IonConcentration {
  /** এক্সট্রাসেলুলার ঘনত্ব (mM বা mmol/L) */
  extracellular: number;
  /** ইন্ট্রাসেলুলার ঘনত্ব (mM বা mmol/L) */
  intracellular: number;
  /** আয়নের যোজ্যতা বা চার্জ (যেমন Na+ = +1, K+ = +1, Cl- = -1, Ca2+ = +2) */
  valence: number;
  /** নাম */
  name: string;
}

export interface PhysiologicalEnvironment {
  K: IonConcentration;
  Na: IonConcentration;
  Cl: IonConcentration;
  Ca: IonConcentration;
  temperatureKelvin: number;
}

/**
 * সুস্থ স্তন্যপায়ী নিউরনের আদর্শ শারীরবৃত্তীয় আয়ন ঘনত্ব (mM)
 */
export const DEFAULT_PHYSIOLOGICAL_ENV: PhysiologicalEnvironment = {
  K: {
    name: 'পটাশিয়াম (K⁺)',
    extracellular: 4.0,   // [K+]_out: ~3.5 - 5.0 mM
    intracellular: 140.0, // [K+]_in: ~135 - 145 mM
    valence: 1,
  },
  Na: {
    name: 'সোডিয়াম (Na⁺)',
    extracellular: 145.0, // [Na+]_out: ~140 - 150 mM
    intracellular: 12.0,  // [Na+]_in: ~10 - 15 mM
    valence: 1,
  },
  Cl: {
    name: 'ক্লোরাইড (Cl⁻)',
    extracellular: 110.0, // [Cl-]_out: ~105 - 115 mM
    intracellular: 10.0,  // [Cl-]_in: ~5 - 15 mM
    valence: -1,
  },
  Ca: {
    name: 'ক্যালসিয়াম (Ca²⁺)',
    extracellular: 2.0,    // [Ca2+]_out: ~1.5 - 2.5 mM
    intracellular: 0.0001, // [Ca2+]_in: ~100 nM (0.0001 mM)
    valence: 2,
  },
  temperatureKelvin: DEFAULT_TEMPERATURE_KELVIN,
};
