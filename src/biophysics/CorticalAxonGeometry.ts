/** Fixed BEFORE candidate evaluation; geometry only, not a replication of channel kinetics.
 * Yu et al. 2008/2009: PMC2664555, model axon geometry: node length 1 um,
 * node diameter .91 um, internodal diameter 1.22 um, internode distance 100 um,
 * cytoplasmic resistivity 150 ohm cm. A 100 um center spacing leaves 99 um
 * insulated length, split into two 49.5 um base regions.
 * The reported nodal Na density is 5000 pS/um2 = 500 mS/cm2. Applying it to
 * BOTH active comparison cables isolates the myelination/geometry comparison.
 * HH kinetics, K density 36 and 50x/60x insulation remain hybrid assumptions,
 * NOT the original paper's kinetics/complete channel distribution.
 */
import type { AxonTractConfig } from './AxonTract';
import { IonGates } from './IonGates';
// Changing Na density requires a new resting current balance; otherwise the
// comparison cable spontaneously fires without a stimulus. This is an explicit
// HYBRID-model leak calibration, not a parameter attributed to the source paper.
const restingGates = new IonGates({ gNa: 500, gK: 36 }, -65);
const balancedLeakReversal = -65 + (restingGates.calculateSodiumCurrent(-65) +
  restingGates.calculatePotassiumCurrent(-65)) / .3;
export const CORTICAL_GEOMETRY_PROFILE: Readonly<Partial<AxonTractConfig>> = Object.freeze({
  segmentLengthMicrons: 50, diameterMicrons: 1.22, nodeDiameterMicrons: .91,
  nodeLengthMicrons: 1, internodeLengthMicrons: 49.5, axialResistivityOhmCm: 150,
  activeSodiumConductanceMsPerCm2: 500,
  activeLeakReversalMv: balancedLeakReversal,
});
