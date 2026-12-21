import {AuditorySensoryProcessingEngine,type AuditorySensoryState} from './AuditorySensoryProcessingEngine';

export const AUDIO_LIMITS={sampleRate:16000,seconds:20,minimumSeconds:1,encodedBytes:8*1024**2,references:16};
export const audioFeatureRevision='pcm-spectral-autocorrelation-v2';
export type AudioLabel='song'|'voice';
export const audioFeatureNames=['centroidMean','centroidDeviation','flatnessMean','fluxMean','zcrMean','zcrDeviation','pitchStrength','pitchDeviation','voicedFraction','energyModulation','silenceFraction','lowBand','midBand','highBand'] as const;
export interface AcousticFeatures {vector:number[];frames:number;seconds:number;rms:number;peak:number;silence:boolean;}
export interface AudioReference {label:AudioLabel;pcmSha256:string;vector:number[];createdAt:number;}
export interface AudioPerceptionState {version:1;featureRevision:typeof audioFeatureRevision;references:AudioReference[];auditory:AuditorySensoryState;}
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/Math.max(1,xs.length);
const deviation=(xs:number[])=>{const m=mean(xs);return Math.sqrt(mean(xs.map(x=>(x-m)**2)));};

// Iterative radix-2 FFT over a fixed 1024-sample Hann-windowed frame.
function powerSpectrum(samples:Float32Array,offset:number){
 const n=1024,re=new Float64Array(n),im=new Float64Array(n);
 let dc=0;for(let i=0;i<n;i++)dc+=samples[offset+i];dc/=n;
 for(let i=0;i<n;i++)re[i]=(samples[offset+i]-dc)*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));
 for(let i=1,j=0;i<n;i++){
  let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;
  if(i<j)[re[i],re[j]]=[re[j],re[i]];
 }
 for(let size=2;size<=n;size*=2){
  const angle=-2*Math.PI/size;
  for(let start=0;start<n;start+=size)for(let j=0;j<size/2;j++){
   const c=Math.cos(angle*j),s=Math.sin(angle*j),a=start+j,b=a+size/2;
   const r=re[b]*c-im[b]*s,v=re[b]*s+im[b]*c;
   re[b]=re[a]-r;im[b]=im[a]-v;re[a]+=r;im[a]+=v;
  }
 }
 return re.slice(0,n/2+1).map((r,i)=>(r*r+im[i]*im[i])/(n*n));
}
export function validatePcm(samples:Float32Array){
 if(!(samples instanceof Float32Array)||samples.length<AUDIO_LIMITS.sampleRate||samples.length>AUDIO_LIMITS.sampleRate*AUDIO_LIMITS.seconds)throw new Error('Audio must be 1 to 20 seconds of 16 kHz mono PCM');
 for(const x of samples)if(!Number.isFinite(x)||Math.abs(x)>1.00001)throw new Error('Invalid normalized PCM sample');
}
export function extractAcousticFeatures(samples:Float32Array):AcousticFeatures{
 validatePcm(samples);
 const centroids:number[]=[],flatness:number[]=[],flux:number[]=[],zcr:number[]=[],strength:number[]=[],pitch:number[]=[],energy:number[]=[],bands:number[][]=[[],[],[]];
 let previous:Float64Array|undefined,totalEnergy=0,peak=0,sum=0;
 for(const x of samples){totalEnergy+=x*x;sum+=x;peak=Math.max(peak,Math.abs(x));}
 for(let start=0;start+1024<=samples.length;start+=512){
  const power=powerSpectrum(samples,start),total=power.reduce((a,b)=>a+b,0),normalized=power.map(x=>x/(total+1e-15));
  let weighted=0,log=0,crossings=0,rms=0,change=0,dc=0;
  for(let i=0;i<1024;i++)dc+=samples[start+i];dc/=1024;
  for(let k=1;k<power.length;k++){weighted+=k*power[k];log+=Math.log(power[k]+1e-15);}
  centroids.push(total>1e-12?clamp(weighted/(total*512)):0);
  flatness.push(total>1e-12?clamp(Math.exp(log/512)/(total/512+1e-15)):0);
  for(let i=0;i<1024;i++){const x=samples[start+i]-dc;rms+=x*x;if(i&&x*(samples[start+i-1]-dc)<0)crossings++;}
  rms=Math.sqrt(rms/1024);energy.push(rms);zcr.push(crossings/1023);
  if(previous){for(let i=0;i<normalized.length;i++)change+=(normalized[i]-previous[i])**2;flux.push(clamp(Math.sqrt(change)));}previous=normalized;
  let best=0,bestLag=0;
  if(rms>.003){
   for(let lag=40;lag<=200;lag+=2){
    let corr=0,a=0,b=0;
    for(let i=0;i<1024-lag;i+=4){const x=samples[start+i]-dc,y=samples[start+i+lag]-dc;corr+=x*y;a+=x*x;b+=y*y;}
    const score=corr/Math.sqrt(a*b+1e-20);if(score>best){best=score;bestLag=lag;}
   }
  }
  strength.push(clamp(best));if(best>.6&&bestLag)pitch.push(16000/bestLag);
  const cuts=[0,32,128,power.length];for(let b=0;b<3;b++)bands[b].push(total>1e-12?clamp(power.slice(cuts[b],cuts[b+1]).reduce((a,v)=>a+v,0)/total):0);
 }
 const vector=[mean(centroids),deviation(centroids),mean(flatness),mean(flux),mean(zcr),deviation(zcr),mean(strength),
  pitch.length?clamp(deviation(pitch)/400):0,pitch.length/energy.length,clamp(deviation(energy)/(mean(energy)+1e-9)),
  energy.filter(x=>x<.003).length/energy.length,...bands.map(mean)].map(clamp);
 const acRms=Math.sqrt(Math.max(0,totalEnergy/samples.length-(sum/samples.length)**2));
 return {vector,frames:energy.length,seconds:samples.length/16000,rms:acRms,peak,silence:acRms<.001};
}
function similarity(references:AudioReference[],features:AcousticFeatures){
 const labels=new Set(references.map(r=>r.label));
 if(features.silence)return {status:'insufficient-signal',label:null,distance:null,margin:null};
 if(labels.size<2)return {status:'insufficient-references',label:null,distance:null,margin:null};
 const distances=(['song','voice'] as AudioLabel[]).map(label=>({label,distance:Math.min(...references.filter(r=>r.label===label).map(r=>Math.sqrt(mean(r.vector.map((x,i)=>(x-features.vector[i])**2)))))})).sort((a,b)=>a.distance-b.distance);
 const margin=distances[1].distance-distances[0].distance;
 const accepted=distances[0].distance<=.18&&margin>=.025;
 return {status:accepted?'reference-similarity':'uncertain',label:accepted?distances[0].label:null,distance:distances[0].distance,margin};
}
/** Acoustic reference comparison; NOT general song recognition, ASR or semantics. */
export class LocalAudioPerception {
 private state?:AudioPerceptionState;
 public exportState(){return this.state?structuredClone(this.state):undefined;}
 public importState(input:unknown){
  if(input===undefined){this.state=undefined;return;}
  const s=input as AudioPerceptionState;
  if(!s||s.version!==1||s.featureRevision!==audioFeatureRevision||!Array.isArray(s.references)||s.references.length>16)throw new Error('Invalid audio checkpoint');
  const hashes=new Set<string>();
  for(const r of s.references){
   if(!r||!['song','voice'].includes(r.label)||typeof r.pcmSha256!=='string'||!/^[a-f0-9]{64}$/u.test(r.pcmSha256)||hashes.has(r.pcmSha256)||
      !Array.isArray(r.vector)||r.vector.length!==audioFeatureNames.length||r.vector.some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1)||
      !Number.isFinite(r.createdAt)||r.createdAt<0)throw new Error('Invalid audio reference');
   hashes.add(r.pcmSha256);
  }
  const auditory=new AuditorySensoryProcessingEngine();auditory.importState(s.auditory);
  this.state=structuredClone(s);
 }
 public process(samples:Float32Array,pcmSha256:string,label?:AudioLabel){
  if(!/^[a-f0-9]{64}$/u.test(pcmSha256)||label!==undefined&&!['song','voice'].includes(label))throw new Error('Invalid audio label or digest');
  const features=extractAcousticFeatures(samples),references=structuredClone(this.state?.references??[]);
  // Classify BEFORE optional training: never report a just-inserted example as a test success.
  const comparison=similarity(references,features);
  let referenceStatus='not-requested';
  if(label!==undefined){
   if(features.silence)throw new Error('Silent signal cannot be a song/voice reference');
   const old=references.find(r=>r.pcmSha256===pcmSha256);
   if(old&&old.label!==label)throw new Error('Conflicting label for the same PCM');
   if(!old&&references.length>=16)throw new Error('Audio reference capacity reached');
   if(!old)references.push({label,pcmSha256,vector:[...features.vector],createdAt:Date.now()});
   referenceStatus=old?'duplicate':'stored-user-label';
  }
  const auditory=new AuditorySensoryProcessingEngine();if(this.state)auditory.importState(this.state.auditory);
  // Measured waveform features drive this reduced population proxy. It is not
  // connected to the rest of OrganicBrain physiology/ATP or human hearing.
  let previousRms=0;
  for(let start=0;start+1024<=samples.length;start+=512){
   let e=0,sum=0;for(let i=0;i<1024;i++){e+=samples[start+i]**2;sum+=samples[start+i];}
   const rms=Math.sqrt(Math.max(0,e/1024-(sum/1024)**2));
   auditory.step({dtMs:32,soundIntensity:clamp((20*Math.log10(rms+1e-12)+60)/60),frequency:features.vector[0],
    temporalModulation:clamp(Math.abs(rms-previousRms)/(features.peak+1e-9)*4),spatialCue:0,attentionGain:1,corticalFeedback:0});previousRms=rms;
  }
  this.state={version:1,featureRevision:audioFeatureRevision,references,auditory:auditory.getState()};
  return {schema:'oi.audio-perception.v1',featureRevision:audioFeatureRevision,features,comparison,referenceStatus,referenceCount:references.length,
   auditory:auditory.getState(),scope:'local-acoustic-features-and-personal-reference-similarity-not-general-audio-understanding',
   input:'16khz-mono-client-decoded-pcm',referenceLabelAuthority:'user-asserted-not-independent-verification',distanceIsProbability:false,
   storedRawAudio:false,transcriptionPerformed:false,lyricsUnderstood:false,generalSongRecognitionValidated:false,humanEquivalenceValidated:false};
 }
}
