import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {decodeTrainingWav,encodeDemoWav} from './speechWav';
import {OrganicEar} from '../src/biophysics/OrganicEar';
import {OrganicBrain} from '../src/biophysics/OrganicBrain';
import {SpeechCtc,speechCharacterErrors} from '../src/biophysics/SpeechCtc';
import {ReducedVocalTract,neutralVocalControls,vocalSampleRate} from '../src/biophysics/ReducedVocalTract';
import {SpeechMotorControlEngine} from '../src/biophysics/SpeechMotorControlEngine';

// Explicit isolated CLI. Never imports server.ts or opens the person registry.
// Run only with a user-provided audio/transcript manifest and a NEW output folder.
const [manifestFile,outputFolder]=process.argv.slice(2);
if(!manifestFile||!outputFolder)throw new Error('Usage: train-speech-pair.ts manifest.json NEW-private-output-folder');
if(!path.isAbsolute(outputFolder)||fs.existsSync(outputFolder))throw new Error('Output must be a NEW absolute private folder');
const pair=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
if(pair.schema!=='oi.user-speech-pair.v1'||pair.transcriptAuthority!=='user-supplied-not-independently-transcribed'||typeof pair.audioPath!=='string'||!path.isAbsolute(pair.audioPath)||typeof pair.sourceSha256!=='string'||!/^[a-f0-9]{64}$/.test(pair.sourceSha256)||typeof pair.transcript!=='string'||pair.transcript.length<1||pair.transcript.length>1000)throw new Error('Invalid training manifest');
if(fs.statSync(pair.audioPath).size>8*1024**2)throw new Error('Training WAV too large');
const bytes=fs.readFileSync(pair.audioPath),sha=crypto.createHash('sha256').update(bytes).digest('hex');
if(sha!==pair.sourceSha256)throw new Error('Training WAV hash changed');
const decoded=decodeTrainingWav(bytes,{allowInconsistentByteRate:pair.allowInconsistentByteRate===true});
// Preserve original transcript separately. Only repeated whitespace is collapsed;
// no character/diacritic, punctuation, Unicode-normalization or numeric folding.
const transcript:string=pair.transcript;
const target=transcript.trim().replace(/\s+/gu,' '),alphabet=[...new Set(Array.from(target))];
const ear=new OrganicEar().process(decoded.samples,new OrganicBrain(),{captureTrainingFrames:true});
const raw=ear.trainingFrames!;
// Three acoustic frames, zero padding at boundaries; no transcript features.
const frames=raw.map((_,t)=>[-1,0,1].flatMap(offset=>(raw[t+offset]??new Array(16).fill(0)).map(x=>x*4)));
const model=new SpeechCtc(alphabet,48),initial=model.exportState(),before=model.evaluate(frames,target);
const history:number[]=[before];let updates=0;
for(let epoch=0;epoch<160;epoch++){const r=model.trainStep(frames,target,1);history.push(r.after);if(r.updated)updates++;}
const checkpoint=model.exportState(),restored=new SpeechCtc(['?'],1);restored.importState(JSON.parse(JSON.stringify(checkpoint)));
assert.equal(restored.evaluate(frames,target),model.evaluate(frames,target));assert.equal(restored.decode(frames),model.decode(frames));
const weightsChanged=JSON.stringify(initial.weights)!==JSON.stringify(checkpoint.weights);
assert.ok(weightsChanged&&history.at(-1)!<before,'Actual loss-decreasing weight update required');
// Scalar motor-to-sound wiring demonstration; motor inputs supplied by the probe,
// not generated from text or meaning and not connected to the live chat persona.
const motor=new SpeechMotorControlEngine();let motorState=motor.getState();
for(let i=0;i<100;i++)motorState=motor.step({dtMs:10,semanticActivation:0,articulationPlanning:1,auditoryDrive:0,somatosensoryDrive:0,motorReadiness:1,cerebellarCorrection:0,attention:1,predictionGain:0});
const controls={...neutralVocalControls(),pressure:1.5*motorState.feedforwardMotorCommand};
const vocal=new ReducedVocalTract(),rendered=vocal.render(vocalSampleRate*2,controls),demo=encodeDemoWav(rendered);
const heardBack=new OrganicEar().process(decodeTrainingWav(demo.wav).samples,new OrganicBrain());
const result={schema:'oi.speech-vocal-research.v1',createdAt:new Date().toISOString(),
 sourceSha256:sha,transcriptAuthority:pair.transcriptAuthority,pairs:1,seconds:decoded.seconds,frames:frames.length,wavWarnings:decoded.warnings,
 targetCodePoints:Array.from(target).length,alphabetCodePoints:alphabet.length,
 training:{architecture:'48-context-features-linear-softmax-ctc-no-rnn',epochs:160,updates,beforeLoss:before,afterLoss:history.at(-1),weightsChanged,lossHistory:history,checkpointRestoredExactly:true,
  trainingCharacterErrors:speechCharacterErrors(target,model.decode(frames)),
  evaluation:'same-training-pair-only-no-held-out-measurement',generalizationValidated:false,transcriptionValidated:false},
 vocal:{schema:'oi.reduced-vocal-demo.v1',motorSource:'isolated-probe-controls-not-semantic-speech-planning',motorPressure:controls.pressure,sampleRate:vocalSampleRate,seconds:2,peakNormalizationGain:demo.gain,preNormalizationPeak:demo.originalPeak,
  source:'coupled-dimensionless-masses-with-phenomenological-air-drive',tract:'12-section-lossy-pressure-wave-scattering',heardBackRelayPeak:heardBack.peakRelayDrive,heardBackInjectedCurrent:heardBack.summedInjectedCurrentNa,
  meaningfulSpeechGenerated:false,calibratedHumanVocalCord:false},
 productionAccountChanged:false,liveChatSpeechModelChanged:false,externalServices:false,pretrainedWeights:false,rawAudioCopied:false,semanticUnderstandingValidated:false,humanEquivalenceValidated:false};
// Refuse existing folder; do not overwrite or mix training runs. Sensitive model,
// target and prediction stay in this explicitly local output, never DevConsole.
fs.mkdirSync(outputFolder,{recursive:false});
fs.writeFileSync(path.join(outputFolder,'private-training.json'),JSON.stringify({originalTranscript:pair.transcript,trainingTarget:target,greedyTrainingPrediction:model.decode(frames),checkpoint},null,2),{flag:'wx',mode:0o600});
fs.writeFileSync(path.join(outputFolder,'verification.json'),JSON.stringify(result,null,2),{flag:'wx',mode:0o600});
fs.writeFileSync(path.join(outputFolder,'vocal-mechanics-demo.wav'),demo.wav,{flag:'wx',mode:0o600});
const {lossHistory,...trainingSummary}=result.training;
console.log(JSON.stringify({schema:result.schema,training:trainingSummary,vocal:result.vocal,productionAccountChanged:false},null,2));
