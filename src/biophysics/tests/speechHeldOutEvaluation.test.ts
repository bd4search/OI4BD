import test from 'node:test';
import assert from 'node:assert/strict';
import { SpeechCtc } from '../SpeechCtc';
import { evaluateHeldOutSpeech, speechWordErrors, type HeldOutSpeechExample } from '../SpeechHeldOutEvaluation';

const hash = (n: number) => n.toString(16).padStart(64, '0');
const training = [{ sourceHash: hash(1), recordingGroup: 'train-recording', speakerGroup: 'train-speaker' }];
function model() {
  const checkpoint = new SpeechCtc(['আ'], 1).exportState();
  checkpoint.weights = [[0, 0], [0, 5]]; // Deterministic single-symbol test fixture, not trained speech.
  return checkpoint;
}
function example(n = 2, transcript = 'আ'): HeldOutSpeechExample {
  return { sourceHash: hash(n), recordingGroup: `held-out-${n}`, speakerGroup: `speaker-${n}`,
    frames: [[0], [0]], transcript };
}
test('frozen checkpoint yields exact measured scores without training or private text in the report', () => {
  const checkpoint = model(), samples = [example()], before = structuredClone({ checkpoint, samples, training });
  const report = evaluateHeldOutSpeech(checkpoint, training, samples, { requireSpeakerDisjoint: true });
  assert.equal(report.metrics.characterErrorRate, 0);
  assert.equal(report.metrics.wordErrorRate, 0);
  assert.equal(report.split.speakerDisjoint, true);
  assert.equal(report.trainedDuringEvaluation, false);
  assert.equal(report.generalSpeechUnderstandingValidated, false);
  assert.deepEqual({ checkpoint, samples, training }, before);
  for (const secret of ['transcript', 'train-recording', 'train-speaker', 'held-out-2', 'speaker-2', 'আ']) {
    assert.equal(JSON.stringify(report).includes(secret), false);
  }
});
test('same bytes, re-encoded crops and duplicate held-out groups are rejected', () => {
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [{ ...example(), sourceHash: hash(1) }]), /overlap/);
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [{ ...example(), recordingGroup: 'train-recording' }]), /overlap/);
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [example(), example()]), /Duplicate/);
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [example(), { ...example(3), recordingGroup: 'held-out-2' }]), /Duplicate/);
});
test('speaker independence cannot be inferred from different recordings or unknown metadata', () => {
  const shared = { ...example(), speakerGroup: 'train-speaker' };
  assert.equal(evaluateHeldOutSpeech(model(), training, [shared]).split.speakerDisjoint, false);
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [shared], { requireSpeakerDisjoint: true }), /speakers/);
  const unknown = { ...example(), speakerGroup: undefined };
  const report = evaluateHeldOutSpeech(model(), training, [unknown]);
  assert.equal(report.split.allSpeakersKnown, false);
  assert.equal(report.split.speakerDisjoint, false);
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [unknown], { requireSpeakerDisjoint: true }));
});
test('aggregate CER and WER use total edits/total references, not average example rates', () => {
  const report = evaluateHeldOutSpeech(model(), training, [example(2, 'আ'), example(3, 'আ আ আ')]);
  assert.equal(report.metrics.characterEdits, 4);
  assert.equal(report.metrics.referenceCodePoints, 6);
  assert.equal(report.metrics.characterErrorRate, 4 / 6);
  assert.equal(report.metrics.wordEdits, 2);
  assert.equal(report.metrics.referenceWords, 4);
  assert.equal(report.metrics.wordErrorRate, .5);
});
test('unseen characters are counted as errors without changing alphabet or suppressing examples', () => {
  const checkpoint = model();
  const report = evaluateHeldOutSpeech(checkpoint, training, [example(2, '১')]);
  assert.equal(report.metrics.characterErrorRate, 1);
  assert.equal(report.metrics.outOfVocabularyCodePoints, 1);
  assert.deepEqual(checkpoint.alphabet, ['আ']);
});
test('word metric preserves Bengali versus ASCII digits, case and punctuation', () => {
  assert.equal(speechWordErrors('১', '1').edits, 1);
  assert.equal(speechWordErrors('Allah', 'allah').edits, 1);
  assert.equal(speechWordErrors('কথা।', 'কথা').edits, 1);
  assert.equal(speechWordErrors('কথা  বলি', 'কথা\nবলি').edits, 0);
  assert.equal(speechWordErrors('আ', 'আ আ আ').wordErrorRate, 2);
  assert.equal(speechWordErrors('', 'আ').wordErrorRate, null);
});
test('blank manifests, transcripts, invalid features and corrupt weights fail closed', () => {
  assert.throws(() => evaluateHeldOutSpeech(model(), [], [example()]));
  assert.throws(() => evaluateHeldOutSpeech(model(), training, []));
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [example(2, ' ')]));
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [{ ...example(), frames: [[NaN]] }]));
  assert.throws(() => evaluateHeldOutSpeech(model(), training, [{ ...example(), frames: [[0, 0]] }]));
  const corrupt = model(); corrupt.weights[0][0] = Infinity;
  assert.throws(() => evaluateHeldOutSpeech(corrupt, training, [example()]));
});
