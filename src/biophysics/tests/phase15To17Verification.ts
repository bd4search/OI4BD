/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Phase 15–17 direct verification.
 */

import { RetrogradeSignalingEngine } from '../RetrogradeSignalingEngine';
import { SynapticPlasticityEngine } from '../SynapticPlasticityEngine';
import { HomeostaticSynapticScalingEngine } from '../HomeostaticSynapticScalingEngine';
import { SynapticJunction } from '../SynapticJunction';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function testRetrograde(): void {
  const engine = new RetrogradeSignalingEngine();
  const baseline = engine.step({
    postsynapticCalciumMicroMolar: 0.05,
    postsynapticGqActiveFraction: 0,
    dtMs: 1,
  });
  const active = engine.step({
    postsynapticCalciumMicroMolar: 5,
    postsynapticGqActiveFraction: 0.8,
    dtMs: 20,
  });
  assert(active.twoAgFraction > baseline.twoAgFraction, 'postsynaptic activity must increase 2-AG state');
  assert(active.cb1SuppressionFraction > 0, '2-AG must activate CB1-like presynaptic suppression');
  assert(active.totalPresynapticReleaseSuppression > 0, 'retrograde signal must modulate release');

  engine.reset();
  const reset = engine.getState();
  assert(reset.twoAgFraction === 0 && reset.noFraction === 0, 'retrograde reset must clear messenger state');
}

function testLtpLtd(): void {
  const engine = new SynapticPlasticityEngine();
  const baseline = engine.getWeight();

  const ltp = engine.step({
    nmdaCalciumMicroMolar: 8,
    postsynapticCalciumMicroMolar: 8,
    retrogradeSuppression: 0,
    dtMs: 100,
  });
  assert(ltp.direction === 'potentiation', 'high NMDA Ca2+ must induce LTP');
  assert(ltp.weight > baseline, 'LTP must increase synaptic weight');
  assert(ltp.ampaGain > 1, 'LTP must increase AMPA gain');

  engine.reset();
  const ltdStart = engine.getWeight();
  const ltd = engine.step({
    nmdaCalciumMicroMolar: 1.2,
    postsynapticCalciumMicroMolar: 1.2,
    retrogradeSuppression: 0,
    dtMs: 200,
  });
  assert(ltd.direction === 'depression', 'intermediate Ca2+ must induce LTD');
  assert(ltd.weight < ltdStart, 'LTD must reduce synaptic weight');

  engine.reset();
  const stable = engine.step({
    nmdaCalciumMicroMolar: 0.05,
    postsynapticCalciumMicroMolar: 0.05,
    retrogradeSuppression: 0,
    dtMs: 100,
  });
  assert(stable.direction === 'stable', 'very low Ca2+ must not force Hebbian change');
}

function testHomeostasis(): void {
  const engine = new HomeostaticSynapticScalingEngine();
  const silent = engine.step(0, 2000);
  assert(silent.direction === 'upscale', 'low activity must trigger homeostatic upscaling');
  assert(silent.scaleFactor > 1, 'low activity must increase scale factor');

  engine.reset();
  const hyperactive = engine.step(30, 2000);
  assert(hyperactive.direction === 'downscale', 'high activity must trigger downscaling');
  assert(hyperactive.scaleFactor < 1, 'high activity must decrease scale factor');

  engine.reset();
  const repeated = engine.step(30, 2000);
  const second = engine.step(30, 2000);
  assert(second.scaleFactor < repeated.scaleFactor, 'persistent high activity must continue downscaling');
}

function testIntegratedSynapse(): void {
  const synapse = new SynapticJunction('Glutamate', {
    receptorType: 'NMDA',
  });

  let maxWeight = 1;
  for (let i = 0; i < 50; i += 1) {
    // NMDA-dependent LTP requires coincident postsynaptic depolarization.
    synapse.getPostsynapticSpine().setMembranePotential(-20);
    const state = synapse.step(25, 1, 1, 10);
    maxWeight = Math.max(maxWeight, state.synapticPlasticity.weight);
  }
  assert(maxWeight > 1, 'integrated NMDA synapse must permit activity-dependent potentiation');

  const retrograde = synapse.getRetrogradeSignalingEngine();
  assert(retrograde.getState().twoAgFraction >= 0, 'integrated synapse must expose retrograde state');

  synapse.reset();
  const reset = synapse.getState();
  assert(reset.synapticPlasticity.weight === 1, 'integrated reset must restore synaptic weight');
  assert(reset.homeostaticScaling.scaleFactor === 1, 'integrated reset must restore homeostatic scale');
  assert(reset.retrogradeSignaling.twoAgFraction === 0, 'integrated reset must clear retrograde state');
}

testRetrograde();
testLtpLtd();
testHomeostasis();
testIntegratedSynapse();

console.log('Phase 15-17 verification: PASSED');
