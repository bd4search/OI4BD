import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { OrganicBrain } from '../OrganicBrain';
import { LinguisticCortex } from '../LinguisticCortex';
import { DocumentLearningEngine } from '../DocumentLearningEngine';

const originalCwd = process.cwd();
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'cellular-trace-migration-'));

try {
  process.chdir(sandbox);
  fs.mkdirSync('data', { recursive: true });

  const brain = new OrganicBrain();
  const cortex = new LinguisticCortex(brain);
  const docs = new DocumentLearningEngine(brain, cortex);
  docs.importEngramState([[
    'isolated-document',
    {
      title: 'isolated-document',
      fileType: 'text/plain',
      factCount: 2,
      learnedAt: new Date(0).toISOString(),
      facts: [
        {
          conceptId: 'migration_fact_alpha',
          topic: 'alpha beta',
          statement: 'alpha beta gamma memory',
          keywords: ['alpha', 'beta'],
          vector: [1, 0, 0, 0, 0, 0, 0, 0],
          synapticWeight: 1,
        },
        {
          conceptId: 'migration_fact_delta',
          topic: 'delta epsilon',
          statement: 'delta epsilon zeta memory',
          keywords: ['delta', 'epsilon'],
          vector: [0, 1, 0, 0, 0, 0, 0, 0],
          synapticWeight: 1,
        },
      ],
    },
  ]]);

  const first = docs.rebuildCellularTracesFromFactsIfEmpty();
  assert.deepEqual(first, { rebuilt: true, concepts: 2 });

  const cellular = docs.exportCellularLearningState();
  assert.equal(cellular.concepts.length, 2);
  assert.equal(cellular.hippocampus.assemblies.length, 2);
  assert.equal(cellular.hippocampus.distributedEngrams.length, 2);

  const second = docs.rebuildCellularTracesFromFactsIfEmpty();
  assert.deepEqual(second, { rebuilt: false, concepts: 0 });
  assert.equal(docs.exportCellularLearningState().hippocampus.assemblies.length, 2);
  console.log('EMPTY_STATE_REBUILD_AND_IDEMPOTENCE_PASS');

  const restartedBrain = new OrganicBrain();
  const restartedCortex = new LinguisticCortex(restartedBrain);
  const restartedDocs = new DocumentLearningEngine(restartedBrain, restartedCortex);
  restartedDocs.importEngramState(docs.exportEngramState());
  restartedDocs.importCellularLearningState(cellular);

  const restored = restartedDocs.exportCellularLearningState();
  assert.equal(restored.hippocampus.assemblies.length, 2);
  assert.equal(restored.hippocampus.distributedEngrams.length, 2);
  const recall = restartedDocs.reconstructKnowledge('alpha beta gamma memory');
  assert.ok(recall, 'restored cellular traces should produce biological recall');
  assert.ok(recall.conceptIds.includes('migration_fact_alpha'));
  console.log('CELLULAR_EXPORT_IMPORT_AND_BIOLOGICAL_RECALL_PASS');

  const malformedBrain = new OrganicBrain();
  const malformedCortex = new LinguisticCortex(malformedBrain);
  const malformedDocs = new DocumentLearningEngine(malformedBrain, malformedCortex);
  malformedDocs.importEngramState([[
    'invalid-document',
    {
      title: 'invalid-document',
      fileType: 'text/plain',
      factCount: 1,
      learnedAt: new Date(0).toISOString(),
      facts: [{
        conceptId: 'invalid-vector',
        topic: 'invalid',
        statement: 'invalid vector',
        keywords: ['invalid'],
        vector: [NaN],
        synapticWeight: 1,
      }],
    },
  ]]);
  assert.deepEqual(
    malformedDocs.rebuildCellularTracesFromFactsIfEmpty(),
    { rebuilt: false, concepts: 0 },
  );
  assert.equal(malformedDocs.exportCellularLearningState().hippocampus.assemblies.length, 0);
  console.log('INVALID_FACT_STATE_REJECTED_WITHOUT_PARTIAL_MUTATION_PASS');

  console.log('CELLULAR_TRACE_MIGRATION_VERIFICATION: GREEN');
} finally {
  process.chdir(originalCwd);
  fs.rmSync(sandbox, { recursive: true, force: true });
}
