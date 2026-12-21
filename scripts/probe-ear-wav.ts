import fs from 'node:fs';
import crypto from 'node:crypto';
import {OrganicBrain} from '../src/biophysics/OrganicBrain';
import {LinguisticCortex} from '../src/biophysics/LinguisticCortex';
import {OrganicCognitiveLanguageEngine} from '../src/biophysics/OrganicCognitiveLanguageEngine';

// Isolated fixture probe. No network, production registry, raw-audio copy or ASR.
// Supports only integer PCM16 mono WAV, unlike the production browser decoder.
const [source,output]=process.argv.slice(2);if(!source||!output)throw new Error('Provide WAV source and new report path');
const bytes=fs.readFileSync(source);
if(bytes.length>8*1024**2||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE')throw new Error('Invalid WAV');
let format=0,channels=0,rate=0,bits=0,data:Buffer|undefined;
for(let p=12;p+8<=bytes.length;){
 const length=bytes.readUInt32LE(p+4),tag=bytes.toString('ascii',p,p+4);
 if(p+8+length>bytes.length)throw new Error('Truncated chunk');
 if(tag==='fmt '){if(length<16)throw new Error('Short format');format=bytes.readUInt16LE(p+8);channels=bytes.readUInt16LE(p+10);rate=bytes.readUInt32LE(p+12);bits=bytes.readUInt16LE(p+22);}
 if(tag==='data')data=bytes.subarray(p+8,p+8+length);
 p+=8+length+(length%2);
}
if(format!==1||channels!==1||bits!==16||![16000,24000,48000].includes(rate)||!data||data.length%2)throw new Error('Probe supports mono PCM16 at 16/24/48 kHz only');
const originalSeconds=data.length/2/rate;if(originalSeconds<1||originalSeconds>600)throw new Error('Duration bounds');
const count=Math.min(Math.floor(data.length/2*16000/rate),320000),samples=new Float32Array(count);
// Windowed-sinc antialias resampling, 64-tap neighborhood. Boundary zero padding.
const cutoff=.94*Math.min(1,16000/rate),sinc=(x:number)=>Math.abs(x)<1e-12?1:Math.sin(Math.PI*x)/(Math.PI*x);
for(let i=0;i<count;i++){
 const position=i*rate/16000,center=Math.floor(position);let sum=0,weights=0;
 for(let j=center-31;j<=center+32;j++){
  const distance=position-j;if(Math.abs(distance)>32)continue;
  const weight=cutoff*sinc(cutoff*distance)*(.5+.5*Math.cos(Math.PI*distance/32));
  weights+=weight;if(j>=0&&j<data.length/2)sum+=data.readInt16LE(j*2)/32768*weight;
 }
 samples[i]=Math.max(-1,Math.min(1,sum/weights));
}
const brain=new OrganicBrain(),cognitive=new OrganicCognitiveLanguageEngine(new LinguisticCortex(brain));
const report=cognitive.processAudio(samples,crypto.createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex'));
const result={schema:'oi.isolated-wav-chat-probe.v1',sourceSha256:crypto.createHash('sha256').update(bytes).digest('hex'),
 originalSeconds,analyzedSeconds:count/16000,sourceRate:rate,sourceChannels:channels,
 decoder:'isolated-pcm16-wav-64tap-windowed-sinc-not-browser-codec',
 userDescription:'female voice supplied by user; not inferred',
 productionAccountChanged:false,storedRawAudio:false,externalServices:false,
 speakerCategoryInferred:false,transcriptionPerformed:false,meaningUnderstood:false,
 report,followupReply:cognitive.processIncomingMessage('কি শুনলে?').brainReply};
fs.writeFileSync(output,JSON.stringify(result,null,2),{flag:'wx',mode:0o600});
console.log(JSON.stringify({originalSeconds,analyzedSeconds:count/16000,connected:report.earBrainConnection.connected,
 signalDetected:!report.features.silence,dialogueProduced:report.dialogue.schema==='oi.audio-dialogue.v1',
 speakerCategoryInferred:false,transcriptionPerformed:false,productionAccountChanged:false}));
