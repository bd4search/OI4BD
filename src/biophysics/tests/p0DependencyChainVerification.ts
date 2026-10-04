import { Thalamus } from '../Thalamus';
import { CorticalLaminarArchitecture } from '../CorticalLaminarArchitecture';
import { Brainstem } from '../Brainstem';
import { DistributedConnectomeArchitecture } from '../DistributedConnectomeArchitecture';
import { DevelopmentalPlasticityEngine } from '../DevelopmentalPlasticityEngine';

const finite = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
const bounded = (v: number, min = 0, max = 1): boolean => finite(v) && v >= min - 1e-9 && v <= max + 1e-9;

const thalamus = new Thalamus();
const cortex = new CorticalLaminarArchitecture();
const brainstem = new Brainstem();
const connectome = new DistributedConnectomeArchitecture();
const development = new DevelopmentalPlasticityEngine();

let last = 0;
for (let i = 0; i < 2400; i++) {
  const dt = 1;
  const ageDays = 900 + i * 0.05;
  const dev = development.step({
    dtMs: dt, biologicalAgeDays: ageDays, activityLevel: 0.55,
    trophicSupport: 0.85, sensoryExperience: 0.65, sleepQuality: 0.75,
  });
  const stem = brainstem.step({
    dtMs: dt, hypothalamicDrive: 0.45, interoceptiveDrive: 0.35,
    threatDrive: i > 1600 ? 0.45 : 0.15, sensoryDrive: 0.55,
    motorDrive: 0.40, sleepFraction: 0.1, cardiovascularError: 0.1,
    respiratoryError: 0.08, painDrive: 0.05,
  });
  const th = thalamus.step({
    dtMs: dt, visualDrive: 0.55, auditoryDrive: 0.35, somatosensoryDrive: 0.40,
    motorDrive: 0.35, cognitiveDrive: 0.50, limbicDrive: 0.25,
    corticalFeedback: cortex.getState().layer6CorticothalamicOutput,
    brainstemArousal: stem.ascendingArousalDrive,
    neuromodulatoryGain: 1 + stem.locusCoeruleus * 0.5,
    sleepFraction: 0.1,
  });
  const cx = cortex.step({
    dtMs: dt, thalamicSensoryDrive: th.sensoryRelay,
    thalamicHigherOrderDrive: th.higherOrderRelay,
    thalamicMotorDrive: th.motorRelay, associationDrive: 0.50,
    corticalFeedback: th.corticothalamicFeedback,
    neuromodulatoryGain: 1 + stem.locusCoeruleus * 0.5,
    developmentalPlasticity: dev.structuralPlasticity,
  });
  last = connectome.step(dt, {
    Cortex: cx.laminarIntegration, Thalamus: th.thalamicIntegration,
    Brainstem: stem.arousal, Hippocampus: 0.35, BasalGanglia: 0.30,
    Cerebellum: 0.25, Hypothalamus: 0.40, Amygdala: 0.20,
  }, 1 + stem.locusCoeruleus * 0.5, dev.structuralPlasticity).causalClosure;

  for (const value of [
    th.thalamocorticalGate, th.thalamicIntegration, cx.laminarIntegration,
    cx.layer4Entry, cx.layer5Output, cx.layer6CorticothalamicOutput,
    stem.arousal, stem.ascendingArousalDrive, dev.structuralPlasticity,
    dev.connectomeMaturation, last,
  ]) {
    if (!bounded(value)) throw new Error(`P0 boundedness failure: ${value}`);
  }
}

const preReset = last;
thalamus.reset(); cortex.reset(); brainstem.reset(); connectome.reset(); development.reset();
const resetState = thalamus.getState();
if (resetState.thalamocorticalGate !== 0) throw new Error('Thalamus reset failed');
if (preReset <= 0) throw new Error('Distributed connectome never formed causal closure');
if (development.getState().stage !== 'embryonic') throw new Error('Development reset failed');

console.log('P0 dependency chain verification: GREEN');
