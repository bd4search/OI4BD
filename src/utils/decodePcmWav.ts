// Browser-independent PCM16 WAV fallback. No speech/meaning inference.
export function decodePcmWav(bytes:ArrayBuffer){
 const v=new DataView(bytes),tag=(p:number)=>String.fromCharCode(...new Uint8Array(bytes,p,4));
 if(bytes.byteLength<44||bytes.byteLength>8*1024**2||tag(0)!=='RIFF'||tag(8)!=='WAVE'||v.getUint32(4,true)+8!==bytes.byteLength)throw new Error('Invalid PCM WAV');
 let channels=0,rate=0,block=0,byteRate=0,dataOffset=-1,dataBytes=0,seen=false;
 for(let p=12;p<bytes.byteLength;){
  if(p+8>bytes.byteLength)throw new Error('Truncated WAV chunk');
  const n=v.getUint32(p+4,true),id=tag(p);if(p+8+n>bytes.byteLength)throw new Error('Truncated WAV data');
  if(id==='fmt '){
   if(seen||n<16||v.getUint16(p+8,true)!==1||v.getUint16(p+22,true)!==16)throw new Error('Unsupported WAV encoding');seen=true;
   channels=v.getUint16(p+10,true);rate=v.getUint32(p+12,true);byteRate=v.getUint32(p+16,true);block=v.getUint16(p+20,true);
  }
  if(id==='data'){if(dataOffset!==-1)throw new Error('Duplicate WAV data');dataOffset=p+8;dataBytes=n;}
  p+=8+n+n%2;if(p>bytes.byteLength)throw new Error('Missing WAV padding');
 }
 if(!seen||channels<1||channels>8||rate<8000||rate>96000||block!==channels*2||dataOffset<0||dataBytes%block)throw new Error('Unsupported WAV layout');
 const sourceFrames=dataBytes/block,duration=sourceFrames/rate;
 if(duration<1||duration>600)throw new Error('Unsupported WAV duration');
 const used=Math.min(sourceFrames,rate*20),count=Math.min(320000,Math.floor(used*16000/rate));let selected=0,best=-1;
 for(let c=0;c<channels;c++){let energy=0;for(let i=0;i<used;i++){const x=v.getInt16(dataOffset+i*block+c*2,true)/32768;energy+=x*x;}if(energy>best){best=energy;selected=c;}}
 const samples=new Float32Array(count),cutoff=.94*Math.min(1,16000/rate),sinc=(x:number)=>Math.abs(x)<1e-12?1:Math.sin(Math.PI*x)/(Math.PI*x);
 for(let i=0;i<count;i++){
  const position=i*rate/16000,center=Math.floor(position);let sum=0,weightSum=0;
  for(let j=center-31;j<=center+32;j++){
   const d=position-j;if(Math.abs(d)>32)continue;const w=cutoff*sinc(cutoff*d)*(.5+.5*Math.cos(Math.PI*d/32));weightSum+=w;
   if(j>=0&&j<sourceFrames)sum+=w*v.getInt16(dataOffset+j*block+selected*2,true)/32768;
  }
  samples[i]=Math.max(-1,Math.min(1,sum/weightSum));
 }
 const pcm=new Uint8Array(samples.length*4),out=new DataView(pcm.buffer);samples.forEach((x,i)=>out.setFloat32(i*4,x,true));
 return {samples,pcm,metadata:{originalDurationSeconds:duration,analyzedSeconds:count/16000,originalChannels:channels,selectedChannel:selected,sampleRate:16000,
  selection:'first-20-seconds-max-energy-channel',completeFileAnalyzed:sourceFrames<=rate*20,decoder:'own-pcm16-wav-fallback',byteRateWarning:byteRate!==rate*block}};
}
