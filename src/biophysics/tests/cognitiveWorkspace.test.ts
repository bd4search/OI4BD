import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CognitiveWorkspaceEngine, type CognitiveWorkspaceInput } from '../CognitiveWorkspaceEngine';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'organic-workspace-'));
const statePath = path.join(tempDir, 'workspace.json');
const input: CognitiveWorkspaceInput = {
  dtMs: 100,
  visualDrive: 0.7,
  auditoryDrive: 0.2,
  somatosensoryDrive: 0.1,
  olfactoryDrive: 0,
  internalDrive: 0.4,
  salienceDrive: 0.9,
  goalStrength: 0.8,
  attentionGain: 0.85,
  thalamicRelay: 0.9,
  arousal: 0.8,
  recurrentCorticalDrive: 0.7,
  novelty: 0.8,
  predictionError: 0.7,
  confidenceEstimate: 0.3,
  worldPredictionError: 0.6,
  memoryAccess: 0.4,
  actionOutcome: 0.5,
};

try {
  const firstEngine = new CognitiveWorkspaceEngine(statePath);
  const first = firstEngine.step(input);
  assert.equal(first.stepCount, 1);
  assert(first.attentionSelection > 0);
  assert(first.workingMemory.broadcastReadiness > 0);
  assert(first.uncertainty.epistemicUncertainty > 0);

  const restoredEngine = new CognitiveWorkspaceEngine(statePath);
  const restored = restoredEngine.getState();
  assert.equal(restored.stepCount, first.stepCount);
  assert.deepEqual(restored.workingMemory, first.workingMemory);
  assert.deepEqual(restored.uncertainty, first.uncertainty);

  const second = restoredEngine.step({ ...input, predictionError: 0.1, novelty: 0.1 });
  assert.equal(second.stepCount, 2);
  assert(Number.isFinite(second.uncertainty.decisionConfidence));

  const deterministicA = new CognitiveWorkspaceEngine();
  const deterministicB = new CognitiveWorkspaceEngine();
  const stateA = deterministicA.step(input);
  const stateB = deterministicB.step(input);
  assert.deepEqual(stateA.workingMemory, stateB.workingMemory);
  assert.deepEqual(stateA.uncertainty, stateB.uncertainty);

  console.log('✓ persistent cognitive workspace restores working-memory and uncertainty state');
} finally {
  fs.rmSync(tempDir, { recursive: true, force: true });
}
