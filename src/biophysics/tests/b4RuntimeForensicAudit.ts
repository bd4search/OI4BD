/** @license SPDX-License-Identifier: Apache-2.0
 * B4 forensic runtime audit:
 * distinguishes whole-brain execution cost from slow systems-consolidation cost
 * without imposing a performance threshold.
 */
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { DocumentLearningEngine } from '../DocumentLearningEngine';

type Timing = {
  mode: string;
  heartbeatCount: number;
  requestedDtMs: number;
  brainStepMs: number;
  consolidationMs: number;
  totalRuntimeMs: number;
};

const assert = (ok: boolean, message: string) => {
  if (!ok) throw new Error(message);
};

const createEngine = () => {
  const brain = new OrganicBrain();
  const cortex = new LinguisticCortex(brain);
  return new DocumentLearningEngine(brain, cortex);
};

const engine = createEngine();

const source = [
  'Asthma is a chronic inflammatory airway disorder with variable respiratory symptoms and reversible airflow limitation.',
  'Airway inflammation and bronchial hyperresponsiveness contribute to asthma symptoms.',
].join('\n\n');

await engine.learnDocument('B4 Runtime Forensic Document', source, 'text/plain');

const fullBrainSamples: Timing[] = [];
for (const dtMs of [250, 1000, 2000]) {
  const result = engine.advanceBiologicalRuntime(dtMs, false);
  fullBrainSamples.push(result.runtimeTiming);
  assert(result.runtimeTiming.mode === 'full-organic-brain', 'B4 forensic: wrong full-brain runtime mode');
  assert(result.runtimeTiming.heartbeatCount >= 1, 'B4 forensic: full-brain heartbeat did not execute');
  assert(result.biologicalTimeMs >= dtMs, 'B4 forensic: biological clock did not advance');
}

const systemsSamples: Timing[] = [];
for (const dtMs of [60000, 120000]) {
  const result = engine.advanceSystemsConsolidationRuntime(dtMs, true);
  systemsSamples.push(result.runtimeTiming);
  assert(result.runtimeTiming.mode === 'systems-consolidation-only', 'B4 forensic: wrong consolidation runtime mode');
  assert(result.runtimeTiming.heartbeatCount === 0, 'B4 forensic: consolidation runtime invoked brain heartbeats');
  assert(result.runtimeTiming.brainStepMs === 0, 'B4 forensic: consolidation runtime spent time in brain.step');
  assert(result.biologicalTimeMs >= dtMs, 'B4 forensic: consolidation clock did not advance');
}

const fullBrainStepWork = fullBrainSamples.reduce((sum, sample) => sum + sample.brainStepMs, 0);
const consolidationWork = systemsSamples.reduce((sum, sample) => sum + sample.consolidationMs, 0);
const maxFullBrain = fullBrainSamples.reduce((max, sample) => Math.max(max, sample.totalRuntimeMs), 0);
const maxConsolidation = systemsSamples.reduce((max, sample) => Math.max(max, sample.totalRuntimeMs), 0);

console.log('B4 FORENSIC RUNTIME AUDIT');
console.log(JSON.stringify({
  fullBrainSamples,
  systemsConsolidationSamples: systemsSamples,
  aggregate: {
    fullBrainStepWorkMs: fullBrainStepWork,
    systemsConsolidationWorkMs: consolidationWork,
    maxFullBrainRuntimeMs: maxFullBrain,
    maxSystemsConsolidationRuntimeMs: maxConsolidation,
    fullBrainToConsolidationRuntimeRatio:
      maxConsolidation > 0 ? Number((maxFullBrain / maxConsolidation).toFixed(3)) : null,
  },
}, null, 2));

console.log('B4 forensic mode separation: GREEN');
console.log('B4 forensic whole-brain timing captured: GREEN');
console.log('B4 forensic consolidation-only timing captured: GREEN');
console.log('OI4BD B4 forensic runtime audit: GREEN');
