/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * নার্নস্ট সমীকরণ (Nernst Equation) ও গোল্ডম্যান-হজকিন-কাটজ (GHK) ভোল্টেজ সমীকরণ
 */

import {
  GAS_CONSTANT_R,
  FARADAY_CONSTANT_F,
  DEFAULT_TEMPERATURE_KELVIN,
  type IonConcentration,
  type PhysiologicalEnvironment,
} from './constants';

/**
 * নার্নস্ট সমীকরণ অনুযায়ী নির্দিষ্ট আয়নের সাম্যাবস্থা বিভব (Equilibrium Potential, mV) গণনা করে:
 * E_ion = (R * T / (z * F)) * ln([ion]_out / [ion]_in) * 1000 mV
 */
export function calculateNernstPotential(
  ion: IonConcentration,
  temperatureKelvin: number = DEFAULT_TEMPERATURE_KELVIN
): number {
  if (![ion.intracellular, ion.extracellular, temperatureKelvin].every(x => Number.isFinite(x) && x > 0) ||
      !Number.isFinite(ion.valence) || ion.valence === 0) {
    throw new Error(`আয়ন ঘনত্ব শূন্য বা ঋণাত্মক হতে পারে না। [in]: ${ion.intracellular}, [out]: ${ion.extracellular}`);
  }

  const factor = (GAS_CONSTANT_R * temperatureKelvin) / (ion.valence * FARADAY_CONSTANT_F);
  const logRatio = Math.log(ion.extracellular) - Math.log(ion.intracellular);
  // ভোল্ট থেকে মিলিভোল্ট (mV) রূপান্তর
  const result = factor * logRatio * 1000.0;
  if (!Number.isFinite(result)) throw new Error('Nernst potential outside representable numeric range');
  return result;
}

export interface MembranePermeabilities {
  /** পটাশিয়াম ভেদ্যতা (আপেক্ষিক রেফারেন্স: 1.0) */
  pK: number;
  /** সোডিয়াম ভেদ্যতা (রেস্টিং অবস্থায় প্রায় 0.04) */
  pNa: number;
  /** ক্লোরাইড ভেদ্যতা (রেস্টিং অবস্থায় প্রায় 0.45) */
  pCl: number;
}

/**
 * রেস্টিং অবস্থায় সাধারণ পারমিয়াবিলিটি অনুপাত
 */
export const DEFAULT_RESTING_PERMEABILITY: MembranePermeabilities = {
  pK: 1.0,
  pNa: 0.04,
  pCl: 0.45,
};

/**
 * গোল্ডম্যান-হজকিন-কাটজ (Goldman-Hodgkin-Katz) ভোল্টেজ সমীকরণ:
 * একাধিক আয়নের আপেক্ষিক ভেদ্যতা ও বহিঃস্থ-অন্তঃস্থ ঘনত্বের ওপর ভিত্তি করে বিশ্রামের বিভব (mV) নির্ণয় করে।
 * 
 * V_rest = (RT/F) * ln( (P_K*[K]_out + P_Na*[Na]_out + P_Cl*[Cl]_in) / 
 *                       (P_K*[K]_in  + P_Na*[Na]_in  + P_Cl*[Cl]_out) )
 * 
 * লক্ষ্য করুন: ক্লোরাইড ঋণাত্মক আয়ন হওয়ায় লবে [Cl]_in এবং হরে [Cl]_out আসে।
 */
export function calculateGHKRestingPotential(
  env: PhysiologicalEnvironment,
  permeabilities: MembranePermeabilities = DEFAULT_RESTING_PERMEABILITY
): number {
  const { K, Na, Cl, temperatureKelvin } = env;
  const { pK, pNa, pCl } = permeabilities;

  if (![temperatureKelvin, K.intracellular, K.extracellular, Na.intracellular,
        Na.extracellular, Cl.intracellular, Cl.extracellular].every(x => Number.isFinite(x) && x > 0) ||
      ![pK, pNa, pCl].every(x => Number.isFinite(x) && x >= 0) ||
      ![pK, pNa, pCl].some(x => x > 0) || K.valence !== 1 || Na.valence !== 1 || Cl.valence !== -1) {
    throw new Error('GHK requires positive finite concentrations/temperature and non-negative monovalent permeabilities');
  }
  // Log-sum-exp avoids overflowing P * concentration or the final ratio.
  const logSum = (concentrations: number[]) => {
    const terms = [pK, pNa, pCl].map((p, i) => p === 0 ? -Infinity : Math.log(p) + Math.log(concentrations[i]));
    const largest = Math.max(...terms);
    return largest + Math.log(terms.reduce((sum, term) => sum + Math.exp(term - largest), 0));
  };
  const logRatio = logSum([K.extracellular, Na.extracellular, Cl.intracellular]) -
    logSum([K.intracellular, Na.intracellular, Cl.extracellular]);

  const factor = (GAS_CONSTANT_R * temperatureKelvin) / FARADAY_CONSTANT_F;
  const result = factor * logRatio * 1000.0;
  if (!Number.isFinite(result)) throw new Error('GHK potential outside representable numeric range');
  return result;
}

/**
 * প্রতিটি আয়নের তড়িৎ-রাসায়নিক ড্রাইভ বল (Electrochemical Driving Force, mV)
 * V_drive = V_m - E_ion
 * ধনাত্মক মান মানে আয়ন বাইরে বের হবার প্রবণতা (ধনাত্মক চার্জ হলে), ঋণাত্মক মানে ভেতরে ঢোকার প্রবণতা।
 */
export function calculateDrivingForce(membranePotentialMv: number, nernstPotentialMv: number): number {
  const result = membranePotentialMv - nernstPotentialMv;
  if (![membranePotentialMv, nernstPotentialMv, result].every(Number.isFinite)) throw new Error('Finite driving force required');
  return result;
}
