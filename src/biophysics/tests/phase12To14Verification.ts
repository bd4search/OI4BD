/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 12–14 direct verification.
 */

import { PresynapticReleaseMachineryEngine } from '../PresynapticReleaseMachineryEngine';
import { PostsynapticReceptorEngine } from '../PostsynapticReceptorEngine';
import { NeurotransmitterLifecycleEngine } from '../NeurotransmitterLifecycleEngine';
import { SynapticJunction } from '../SynapticJunction';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

export function runPhase12To14Verification(): void {
  const machinery = new PresynapticReleaseMachineryEngine();

  const resting = machinery.step({
    calciumMicroMolar: 0.1,
    dockedFraction: 0.9,
    primedFraction: 0.8,
    superPrimedFraction: 0.4,
    atpMultiplier: 1,
    dtMs: 1,
    fusionRequested: false,
  });

  const highCa = machinery.step({
    calciumMicroMolar: 25,
    dockedFraction: 0.95,
    primedFraction: 0.9,
    superPrimedFraction: 0.6,
    atpMultiplier: 1,
    dtMs: 1,
    fusionRequested: true,
  });

  assert(highCa.releaseProbability > resting.releaseProbability, 'Ca2+ spike must increase release');
  assert(
    highCa.synchronousReleaseProbability > highCa.asynchronousReleaseProbability,
    'high Ca2+ must favor synchronous release',
  );

  machinery.reset();
  const clamp = machinery.step({
    calciumMicroMolar: 1,
    dockedFraction: 0.9,
    primedFraction: 0.8,
    superPrimedFraction: 0.4,
    atpMultiplier: 1,
    dtMs: 0.1,
    fusionRequested: false,
  });
  assert(clamp.releaseProbability < 0.2, 'Complexin-like clamp must suppress inappropriate release');

  const energyEngine = new PresynapticReleaseMachineryEngine();
  const fullAtp = energyEngine.step({
    calciumMicroMolar: 15,
    dockedFraction: 0.9,
    primedFraction: 0.8,
    superPrimedFraction: 0.5,
    atpMultiplier: 1,
    dtMs: 2,
    fusionRequested: true,
  });
  energyEngine.reset();
  const lowAtp = energyEngine.step({
    calciumMicroMolar: 15,
    dockedFraction: 0.9,
    primedFraction: 0.8,
    superPrimedFraction: 0.5,
    atpMultiplier: 0.2,
    dtMs: 2,
    fusionRequested: true,
  });
  assert(fullAtp.releaseProbability > lowAtp.releaseProbability, 'ATP limitation must reduce release competence');

  const ampa = new PostsynapticReceptorEngine('AMPA');
  const ampaState = ampa.step(0.2, -65, 1);
  assert(ampaState.synapticCurrentNa < 0, 'AMPA must generate inward current at negative Vm');

  const nmda = new PostsynapticReceptorEngine('NMDA');
  const nmdaRest = nmda.step(0.2, -70, 1);
  nmda.reset();
  const nmdaDepol = nmda.step(0.2, -20, 1);
  assert(nmdaRest.mgBlockFraction > nmdaDepol.mgBlockFraction, 'NMDA Mg2+ block must be voltage dependent');
  assert(
    Math.abs(nmdaDepol.calciumCurrentNa) > Math.abs(nmdaRest.calciumCurrentNa),
    'NMDA Ca2+ current must rise with depolarization',
  );

  const gabaA = new PostsynapticReceptorEngine('GABA-A');
  const gabaAState = gabaA.step(0.2, -55, 1);
  assert(gabaAState.synapticCurrentNa > 0, 'GABA-A must oppose depolarization above ECl');

  const gabaB = new PostsynapticReceptorEngine('GABA-B');
  const gabaBState = gabaB.step(0.02, -55, 5);
  assert(gabaBState.metabotropicInhibitionFraction > 0, 'GABA-B must activate metabotropic inhibition');

  const lifecycle = new NeurotransmitterLifecycleEngine('Glutamate');
  const released = lifecycle.step(0.1, 3000, 1);
  assert(released.releasedMolecules === 3000, 'released transmitter must enter lifecycle');
  assert(released.cleftConcentrationMm > 0, 'release must increase cleft concentration');
  const cleared = lifecycle.step(5, 0, 1);
  assert(cleared.cleftConcentrationMm < released.cleftConcentrationMm, 'reuptake must lower cleft concentration');
  assert(cleared.recycledPrecursorMolecules > 0, 'reuptake must feed precursor recycling');

  const synapse = new SynapticJunction('Glutamate');
  let peakRelease = 0;
  let peakCleft = 0;
  for (let i = 0; i < 30; i += 1) {
    const state = synapse.step(i < 8 ? 25 : -65, 0.2, 1);
    peakRelease = Math.max(peakRelease, state.fusionProbability);
    peakCleft = Math.max(peakCleft, state.cleftTransmitterMm);
  }
  assert(peakRelease > 0, 'integrated synapse must produce release competence');
  assert(peakCleft > 0, 'integrated synapse must produce cleft transmitter');

  synapse.reset();
  const reset = synapse.getState();
  assert(reset.cleftTransmitterMm === 0, 'reset must clear cleft state');
  assert(reset.releaseMachinery.fusionTriggered === false, 'reset must clear authoritative fusion trigger');
}

runPhase12To14Verification();
console.log('Phase 12-14 verification: PASSED');
