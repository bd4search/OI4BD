import fs from 'node:fs';
import path from 'node:path';
import { evaluateHeldOutSpeech } from '../src/biophysics/SpeechHeldOutEvaluation';

// Offline feature-manifest runner. No person registry, server, audio service or training.
export function evaluateSpeechManifest(manifestFile: string, outputFile: string) {
  if (!path.isAbsolute(manifestFile) || !path.isAbsolute(outputFile) || fs.existsSync(outputFile)) {
    throw new Error('Use absolute manifest and NEW report paths; existing reports are never overwritten');
  }
  const stat = fs.statSync(manifestFile);
  if (!stat.isFile() || stat.size < 1 || stat.size > 32 * 1024 ** 2) throw new Error('Invalid manifest size');
  const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
  if (manifest?.schema !== 'oi.speech-held-out-manifest.v1' ||
      manifest?.featureAuthority !== 'caller-supplied-must-match-checkpoint-encoder') {
    throw new Error('Invalid manifest schema or feature authority');
  }
  const report = evaluateHeldOutSpeech(manifest.checkpoint, manifest.trainingSources,
    manifest.heldOut, { requireSpeakerDisjoint: manifest.requireSpeakerDisjoint });
  fs.writeFileSync(outputFile, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  return report;
}

// Restrict the CLI to an explicitly supplied manifest and output. Imports are inert.
import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 4) throw new Error('Usage: evaluate-speech-held-out.ts ABSOLUTE-manifest.json NEW-ABSOLUTE-report.json');
    const report = evaluateSpeechManifest(process.argv[2], process.argv[3]);
    console.log(JSON.stringify({ schema: report.schema, metrics: report.metrics,
      heldOutRecordingCount: report.heldOutRecordingCount, trainedDuringEvaluation: false,
      generalSpeechUnderstandingValidated: false }));
  } catch {
    console.error('Evaluation failed; check manifest, source/speaker separation, feature dimensions and NEW output path. No success claimed; no training performed.');
    process.exitCode = 1;
  }
}
