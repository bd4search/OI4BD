import {AUDIO_LIMITS} from '../biophysics/LocalAudioPerception';
import {decodePcmWav} from './decodePcmWav';
export interface DecodedAudio {
 samples:Float32Array;pcm:Uint8Array<ArrayBuffer>;metadata:{originalDurationSeconds:number;analyzedSeconds:number;originalChannels:number;selectedChannel:number;sampleRate:number;
 selection:string;completeFileAnalyzed:boolean;decoder?:string;byteRateWarning?:boolean};
}
/** Browser codec, with own PCM16 WAV fallback. No cloud, microphone or playback. */
export async function decodeAudioForAnalysis(bytes:ArrayBuffer):Promise<DecodedAudio>{
 if(!bytes.byteLength||bytes.byteLength>AUDIO_LIMITS.encodedBytes)throw new Error('Audio encoded file limit is 8 MiB');
 let decoded:AudioBuffer;
 try{const context=new OfflineAudioContext(1,1,AUDIO_LIMITS.sampleRate);decoded=await context.decodeAudioData(bytes.slice(0));}
 catch(error){
  const prefix=new Uint8Array(bytes,0,Math.min(4,bytes.byteLength));
  if(prefix.length===4&&String.fromCharCode(...prefix)==='RIFF')return decodePcmWav(bytes);
  throw error;
 }
 if(!Number.isFinite(decoded.duration)||decoded.duration<1||decoded.duration>600||decoded.numberOfChannels>8||decoded.sampleRate!==16000)throw new Error('Unsupported decoded audio duration/channels/sample rate');
 const count=Math.min(decoded.length,16000*AUDIO_LIMITS.seconds);
 let selected=0,best=-1;
 for(let channel=0;channel<decoded.numberOfChannels;channel++){
  const data=decoded.getChannelData(channel);let energy=0;for(let i=0;i<count;i++)energy+=data[i]**2;
  if(energy>best){best=energy;selected=channel;}
 }
 const samples=decoded.getChannelData(selected).slice(0,count);
 // Clipping is explicitly bounded for normalized PCM transport; original full
 // file is not uploaded by this helper. MP3/WAV decoding uses the browser codec.
 for(let i=0;i<samples.length;i++)samples[i]=Math.min(1,Math.max(-1,samples[i]));
 const pcm=new Uint8Array(samples.length*4),view=new DataView(pcm.buffer);
 samples.forEach((value,i)=>view.setFloat32(i*4,value,true));
 return {samples,pcm,metadata:{originalDurationSeconds:decoded.duration,analyzedSeconds:count/16000,
  originalChannels:decoded.numberOfChannels,selectedChannel:selected,sampleRate:16000,selection:'first-20-seconds-max-energy-channel',
  completeFileAnalyzed:count===decoded.length,decoder:'browser-codec',byteRateWarning:false}};
}
