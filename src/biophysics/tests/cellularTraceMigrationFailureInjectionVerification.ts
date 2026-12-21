import assert from 'node:assert/strict';
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { DocumentLearningEngine } from '../DocumentLearningEngine';

const brain = new OrganicBrain();
const cortex = new LinguisticCortex(brain);
const docs = new DocumentLearningEngine(brain, cortex);

docs.importEngramState([[
  'failure-injection-document',
  {
    title: 'failure-injection-document',
    fileType: 'text/plain',
    factCount: 1,
    learnedAt: new Date(0).toISOString(),
    facts: [{
      conceptId: 'failure_injection_alpha',
      topic: 'alpha beta',
      statement: 'alpha beta recovery test',
      keywords: ['alpha', 'beta'],
      vector: [1, 0, 0, 0, 0, 0, 0, 0],
      synapticWeight: 1,
    }],
  },
]]);

const internal = docs as any;
const hippocampus = internal.hippocampalLearning;
const originalEncode = hippocampus.encode;

hippocampus.encode = function (...args: any[]) {
  originalEncode.apply(this, args);
  throw new Error('INJECTED_FAILURE_AFTER_HIPPOCAMPAL_ENCODING');
};

try {
  assert.throws(
    () => docs.rebuildCellularTracesFromFactsIfEmpty(),
    /INJECTED_FAILURE_AFTER_HIPPOCAMPAL_ENCODING/,
  );
} finally {
  hippocampus.encode = originalEncode;
}

const state = docs.exportCellularLearningState();

assert.equal(state.concepts.length, 0);
assert.equal(state.hippocampus.assemblies.length, 0);
assert.equal(state.hippocampus.synapses.length, 0);
assert.equal(state.hippocampus.distributedEngrams.length, 0);

const retry = docs.rebuildCellularTracesFromFactsIfEmpty();

assert.deepEqual(retry, { rebuilt: true, concepts: 1 });

const recovered = docs.exportCellularLearningState();
assert.equal(recovered.concepts.length, 1);
assert.equal(recovered.hippocampus.assemblies.length, 1);
assert.equal(recovered.hippocampus.distributedEngrams.length, 1);

console.log('FAILURE_ROLLBACK_RESTORED_ORIGINAL_STATE');
console.log('RETRY_REBUILDS_AFTER_ROLLBACK');
console.log('CELLULAR_TRACE_FAILURE_INJECTION: GREEN');
