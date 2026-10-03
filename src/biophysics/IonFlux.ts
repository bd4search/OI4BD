/**
 * OI4BD Phase 1 — Electrochemical ion-flux primitives.
 *
 * উদ্দেশ্য:
 * 1. concentration state থেকে Nernst potential নির্ণয়।
 * 2. membrane voltage ও reversal potential থেকে driving force।
 * 3. current থেকে sign-aware qualitative compartment flux তৈরি করার
 *    জন্য reusable primitive দেওয়া।
 *
 * এখানে current-to-concentration conversion-এর geometry-aware অংশটি
 * পরবর্তী compartment engine-এ যুক্ত হবে; এই module শুধু units ও signs
 * এক জায়গায় ধরে রাখে।
 */

import {
  calculateNernstPotential,
  calculateDrivingForce,
} from './nernstGHK';
import type { IonConcentration } from './constants';

export interface IonFluxResult {
  ion: string;
  reversalPotentialMv: number;
  drivingForceMv: number;
  currentNa: number;
  inwardPositive: boolean;
}

export function calculateIonElectrochemistry(
  ion: IonConcentration,
  membranePotentialMv: number,
  currentNa: number,
): IonFluxResult {
  const reversalPotentialMv = calculateNernstPotential(ion);
  const drivingForceMv = calculateDrivingForce(
    membranePotentialMv,
    reversalPotentialMv,
  );

  return {
    ion: ion.name,
    reversalPotentialMv,
    drivingForceMv,
    currentNa,
    // Conventional current sign: negative current for inward
    // positive-charge movement under the present membrane convention.
    inwardPositive: currentNa < 0,
  };
}
