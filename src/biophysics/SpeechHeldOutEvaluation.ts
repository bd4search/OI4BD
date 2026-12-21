import { SpeechCtc, speechCharacterErrors, type SpeechCtcCheckpoint } from './SpeechCtc';

export interface SpeechSourceIdentity {
  sourceHash: string;
  // All crops/encodings of one original recording must use the same group.
  recordingGroup: string;
  speakerGroup?: string;
}
export interface HeldOutSpeechExample extends SpeechSourceIdentity {
  frames: number[][];
  transcript: string;
}

function validateIdentity(source: SpeechSourceIdentity) {
  if (!source || !/^[a-f0-9]{64}$/.test(source.sourceHash) ||
      typeof source.recordingGroup !== 'string' || !source.recordingGroup.trim() || source.recordingGroup.length > 200 ||
      (source.speakerGroup !== undefined && (typeof source.speakerGroup !== 'string' ||
        !source.speakerGroup.trim() || source.speakerGroup.length > 200))) {
    throw new Error('Invalid evaluation source identity');
  }
}

export function speechWordErrors(reference: string, prediction: string) {
  // Whitespace separates words; preserve case, punctuation, Bengali marks and digits.
  const words = (text: string) => text.trim() ? text.trim().split(/\s+/u) : [];
  const a = words(reference), b = words(prediction);
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, previous[j] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    previous = next;
  }
  const edits = previous[b.length];
  return { edits, referenceWords: a.length, predictedWords: b.length,
    wordErrorRate: a.length ? edits / a.length : null };
}

/** Frozen-model offline evaluation. Never trains, stores transcripts, or executes predictions. */
export function evaluateHeldOutSpeech(
  checkpoint: SpeechCtcCheckpoint,
  trainingSources: SpeechSourceIdentity[],
  heldOut: HeldOutSpeechExample[],
  options: { requireSpeakerDisjoint?: boolean } = {}
) {
  if (!Array.isArray(trainingSources) || !trainingSources.length || trainingSources.length > 10000 ||
      !Array.isArray(heldOut) || !heldOut.length || heldOut.length > 256 ||
      typeof options !== 'object' || options === null ||
      (options.requireSpeakerDisjoint !== undefined && typeof options.requireSpeakerDisjoint !== 'boolean')) {
    throw new Error('Invalid held-out evaluation manifest');
  }
  [...trainingSources, ...heldOut].forEach(validateIdentity);
  const trainHashes = new Set(trainingSources.map(source => source.sourceHash));
  const trainGroups = new Set(trainingSources.map(source => source.recordingGroup));
  const trainSpeakers = new Set(trainingSources.map(source => source.speakerGroup).filter(s => s !== undefined));
  const seenHashes = new Set<string>();
  const seenGroups = new Set<string>();
  const allSpeakersKnown = [...trainingSources, ...heldOut].every(source => source.speakerGroup !== undefined);
  const speakerDisjoint = allSpeakersKnown && heldOut.every(source => !trainSpeakers.has(source.speakerGroup));
  if (options.requireSpeakerDisjoint && !speakerDisjoint) throw new Error('Speaker-disjoint evaluation requires known, disjoint speakers');
  for (const example of heldOut) {
    if (trainHashes.has(example.sourceHash) || trainGroups.has(example.recordingGroup)) {
      throw new Error('Training/held-out recording overlap');
    }
    if (seenHashes.has(example.sourceHash) || seenGroups.has(example.recordingGroup)) {
      throw new Error('Duplicate held-out recording; crops are not independent test examples');
    }
    seenHashes.add(example.sourceHash); seenGroups.add(example.recordingGroup);
    if (typeof example.transcript !== 'string' || !example.transcript.trim() ||
        Array.from(example.transcript).length > 512) throw new Error('Invalid held-out transcript');
  }
  const model = new SpeechCtc(['?'], 1);
  model.importState(checkpoint);
  let characterEdits = 0, referenceCodePoints = 0, wordEdits = 0, referenceWords = 0;
  let exactMatches = 0, outOfVocabularyCodePoints = 0;
  const alphabet = new Set(checkpoint.alphabet);
  // These anonymous scores intentionally exclude hypotheses, transcripts and identities.
  const examples = heldOut.map(example => {
    const prediction = model.decode(example.frames);
    const characters = speechCharacterErrors(example.transcript, prediction);
    const words = speechWordErrors(example.transcript, prediction);
    const oov = Array.from(example.transcript).filter(character => !alphabet.has(character)).length;
    characterEdits += characters.edits; referenceCodePoints += characters.referenceCodePoints;
    wordEdits += words.edits; referenceWords += words.referenceWords;
    exactMatches += Number(characters.exact); outOfVocabularyCodePoints += oov;
    return { frames: example.frames.length, characters, words, outOfVocabularyCodePoints: oov };
  });
  return {
    schema: 'oi.speech-held-out-evaluation.v1' as const,
    featureDimensions: checkpoint.dimensions,
    trainingSourceCount: trainingSources.length, heldOutRecordingCount: heldOut.length,
    split: { sourceHashDisjoint: true, recordingGroupDisjoint: true,
      speakerDisjoint, allSpeakersKnown,
      authority: 'caller-supplied-manifest-not-independent-provenance-verification' },
    metrics: { characterEdits, referenceCodePoints, characterErrorRate: characterEdits / referenceCodePoints,
      wordEdits, referenceWords, wordErrorRate: wordEdits / referenceWords,
      exactMatches, exactMatchRate: exactMatches / heldOut.length, outOfVocabularyCodePoints },
    examples,
    trainedDuringEvaluation: false, predictionsExecuted: false,
    // A supplied manifest cannot prove all historical model-training sources or tuning choices.
    trainingHistoryIndependentlyVerified: false,
    generalSpeechUnderstandingValidated: false, humanEquivalenceValidated: false
  };
}
