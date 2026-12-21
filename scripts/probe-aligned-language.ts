import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {decodeAudioForAnalysis} from '../src/utils/audioDecodeClient';import {safeAudioDebugReport} from '../src/utils/audioDebugReport';
import {OrganicBrain} from '../src/biophysics/OrganicBrain';import {LinguisticCortex} from '../src/biophysics/LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../src/biophysics/OrganicCognitiveLanguageEngine';import {runAlignedEar} from '../src/biophysics/runAlignedEar';
import {SpeechCtc,speechCharacterErrors} from '../src/biophysics/SpeechCtc';
const [manifest,output]=process.argv.slice(2);if(!manifest||!output||!path.isAbsolute(output)||fs.existsSync(output))throw new Error('Provide paired manifest and NEW absolute private output folder');
const p=JSON.parse(fs.readFileSync(manifest,'utf8'));if(p.transcriptAuthority!=='user-supplied-not-independently-transcribed'||typeof p.transcript!=='string')throw new Error('User-supplied transcript required');
if(fs.statSync(p.audioPath).size>8*1024**2)throw new Error('Source too large');const bytes=fs.readFileSync(p.audioPath);
assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),p.sourceSha256);
const decoded=await decodeAudioForAnalysis(Uint8Array.from(bytes).buffer),hash=crypto.createHash('sha256').update(decoded.pcm).digest('hex');
const brain=new OrganicBrain(),cognitive=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain)),start=performance.now();
const heard=await cognitive.processAudioAligned(decoded.samples,hash,undefined,input=>runAlignedEar(input));
const elapsedMs=performance.now()-start,review=cognitive.getAudioLanguageReview();assert.equal(review.available,true);
const feedback=cognitive.confirmAudioTranscript({observationId:review.observationId,transcript:p.transcript,confirmed:true});
const state=cognitive.exportState(),pair=state.audioLanguage!.examples[0],model=new SpeechCtc(['?'],54);model.importState(state.audioLanguage!.model);
const frames=pair.frames.map((_,t)=>[-1,0,1].flatMap(d=>pair.frames[t+d]??new Array(18).fill(0))),prediction=model.decode(frames);
const restored=new OrganicCognitiveLanguageEngine(new LinguisticCortex(new OrganicBrain()));restored.importState(JSON.parse(JSON.stringify(state)));
assert.deepEqual(restored.exportState().audioLanguage,state.audioLanguage);
const result={schema:'oi.aligned-language-probe.v1',createdAt:new Date().toISOString(),elapsedMs,seconds:decoded.metadata.analyzedSeconds,
 audio:safeAudioDebugReport({...heard,metadata:decoded.metadata}),learning:feedback.learning,
 trainingCharacterErrors:speechCharacterErrors(pair.transcript!,prediction),speechStateRestoredExactly:true,
 productionRegistryOpened:false,sourceAuthority:p.transcriptAuthority,transcriptionPerformed:false,
 autonomousMeaningUnderstandingValidated:false,wholeBrainClockAligned:false,humanEquivalenceValidated:false};
fs.mkdirSync(output);fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2),{flag:'wx',mode:0o600});
fs.writeFileSync(path.join(output,'private-state.json'),JSON.stringify({state,membranes:brain.getNeocortex().exportMembraneCheckpoint(),prediction}),{flag:'wx',mode:0o600});
console.log(JSON.stringify({elapsedMs,seconds:result.seconds,cellSimulationMs:result.audio.ear.cellSimulationMs,nerveSimulationMs:result.audio.ear.nerve.simulationMs,
 routeSimulationMs:result.audio.ear.routing.simulationMs,learning:result.learning,trainingCharacterErrors:result.trainingCharacterErrors}));
