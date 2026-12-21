import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {decodeAudioForAnalysis} from '../src/utils/audioDecodeClient';
import {safeAudioDebugReport} from '../src/utils/audioDebugReport';
import {OrganicBrain} from '../src/biophysics/OrganicBrain';
import {LinguisticCortex} from '../src/biophysics/LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../src/biophysics/OrganicCognitiveLanguageEngine';
import {VocalFeedbackLoop} from '../src/biophysics/VocalFeedbackLoop';
import {neutralVocalControls} from '../src/biophysics/ReducedVocalTract';
import {encodeDemoWav} from './speechWav';
const [source,output]=process.argv.slice(2);
if(!source||!output||!path.isAbsolute(output)||fs.existsSync(output))throw new Error('Provide WAV and NEW absolute local report folder');
if(fs.statSync(source).size>8*1024**2)throw new Error('Input limit');
const bytes=fs.readFileSync(source),decoded=await decodeAudioForAnalysis(Uint8Array.from(bytes).buffer);
const brain=new OrganicBrain(),cognitive=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain));
const report=cognitive.processAudio(decoded.samples,crypto.createHash('sha256').update(decoded.pcm).digest('hex'));
const restoredBrain=new OrganicBrain(),restored=new OrganicCognitiveLanguageEngine(new LinguisticCortex(restoredBrain));
restored.importState(JSON.parse(JSON.stringify(cognitive.exportState())));
restoredBrain.getNeocortex().importMembraneCheckpoint(JSON.parse(JSON.stringify(brain.getNeocortex().exportMembraneCheckpoint())));
const hash=crypto.createHash('sha256').update(decoded.pcm).digest('hex');
const next=cognitive.processAudio(decoded.samples,hash),nextRestored=restored.processAudio(decoded.samples,hash);
assert.deepEqual(next.earBrainConnection,nextRestored.earBrainConnection);
const on=new VocalFeedbackLoop(),off=new VocalFeedbackLoop(),command=neutralVocalControls();
const summarize=({audio,...rest}:ReturnType<VocalFeedbackLoop['cycle']>)=>rest;
const first=on.cycle(command),cut=off.cycle(command,false),second=on.cycle(command),secondCut=off.cycle(command,false);
assert.notEqual(second.appliedPressure,secondCut.appliedPressure);
const result={schema:'oi.nerve-vocal-probe.v1',createdAt:new Date().toISOString(),
 sourceSha256:crypto.createHash('sha256').update(bytes).digest('hex'),decoder:decoded.metadata.decoder,byteRateWarning:decoded.metadata.byteRateWarning,
 metadata:decoded.metadata,audio:safeAudioDebugReport({...report,metadata:decoded.metadata}),nerve:report.earBrainConnection.auditoryNerve,
 earAndMembraneRestoredExactly:true,loop:{first:summarize(first),cut:summarize(cut),second:summarize(second),secondCut:summarize(secondCut)},
 productionRegistryOpened:false,trainedFromThisProbe:false,transcriptionPerformed:false,meaningUnderstood:false,humanEquivalenceValidated:false};
fs.mkdirSync(output);fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2),{flag:'wx',mode:0o600});
fs.writeFileSync(path.join(output,'vocal-feedback-demo.wav'),encodeDemoWav(second.audio).wav,{flag:'wx',mode:0o600});
console.log(JSON.stringify({decoder:result.decoder,byteRateWarning:result.byteRateWarning,seconds:decoded.metadata.analyzedSeconds,
 nerveSpikes:result.nerve.totalSpikes,nerveSimulationMs:result.nerve.simulationMs,corticalSimulationMs:report.earBrainConnection.cellSimulationMs,
 earAndMembraneRestoredExactly:true,nextPressureConnected:second.appliedPressure,nextPressureCut:secondCut.appliedPressure,meaningUnderstood:false}));
