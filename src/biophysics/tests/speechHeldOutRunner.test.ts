import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SpeechCtc } from '../SpeechCtc';
import { evaluateSpeechManifest } from '../../../scripts/evaluate-speech-held-out';

test('offline runner writes only anonymous scores, refuses overwrite and never writes an invalid split', () => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'oi-held-out-test-'));
  try {
    const checkpoint = new SpeechCtc(['আ'], 1).exportState();
    checkpoint.weights = [[0, 0], [0, 5]];
    const manifest = { schema: 'oi.speech-held-out-manifest.v1',
      featureAuthority: 'caller-supplied-must-match-checkpoint-encoder', checkpoint,
      trainingSources: [{ sourceHash: 'a'.repeat(64), recordingGroup: 'private-train' }],
      heldOut: [{ sourceHash: 'b'.repeat(64), recordingGroup: 'private-test', transcript: 'আ', frames: [[0]] }] };
    const input = path.join(folder, 'private-manifest.json'), output = path.join(folder, 'report.json');
    fs.writeFileSync(input, JSON.stringify(manifest));
    assert.equal(evaluateSpeechManifest(input, output).metrics.characterErrorRate, 0);
    const report = fs.readFileSync(output, 'utf8');
    assert.equal(report.includes('private-train'), false);
    assert.equal(report.includes('আ'), false);
    assert.equal(fs.readFileSync(input, 'utf8'), JSON.stringify(manifest));
    assert.throws(() => evaluateSpeechManifest(input, output), /NEW/);
    assert.equal(fs.readFileSync(output, 'utf8'), report);
    manifest.heldOut[0].recordingGroup = 'private-train';
    fs.writeFileSync(input, JSON.stringify(manifest));
    const rejected = path.join(folder, 'must-not-exist.json');
    assert.throws(() => evaluateSpeechManifest(input, rejected), /overlap/);
    assert.equal(fs.existsSync(rejected), false);
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
});
