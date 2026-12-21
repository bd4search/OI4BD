// Local corpus reader only: no codecs, network or pretrained speech model.
export function decodeTrainingWav(bytes:Buffer,options:{allowInconsistentByteRate?:boolean}={}){
 if(bytes.length<44||bytes.length>8*1024**2||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE'||bytes.readUInt32LE(4)+8!==bytes.length)throw new Error('Invalid/truncated WAV');
 let format=0,channels=0,rate=0,bits=0,data:Buffer|undefined,seenFormat=false;
 const warnings:string[]=[];
 for(let p=12;p+8<=bytes.length;){
  const length=bytes.readUInt32LE(p+4),tag=bytes.toString('ascii',p,p+4);
  if(p+8+length>bytes.length)throw new Error('Truncated WAV chunk');
  if(tag==='fmt '){if(seenFormat||length<16)throw new Error('Invalid WAV format');seenFormat=true;format=bytes.readUInt16LE(p+8);channels=bytes.readUInt16LE(p+10);rate=bytes.readUInt32LE(p+12);bits=bytes.readUInt16LE(p+22);
   if(bytes.readUInt16LE(p+20)!==2)throw new Error('Invalid mono PCM16 layout');
   if(bytes.readUInt32LE(p+16)!==rate*2){
    if(!options.allowInconsistentByteRate)throw new Error('Inconsistent WAV byte rate');
    warnings.push('declared-byte-rate-inconsistent-duration-derived-from-pcm-layout-original-unchanged');
   }}
  if(tag==='data'){if(data)throw new Error('Duplicate WAV data');data=bytes.subarray(p+8,p+8+length);}
  p+=8+length+(length%2);
 }
 if(format!==1||channels!==1||bits!==16||![16000,24000,48000].includes(rate)||!data||data.length%2)throw new Error('Training reader supports mono PCM16 at 16/24/48 kHz only');
 const seconds=data.length/2/rate;if(seconds<1||seconds>20)throw new Error('Training pairs must be 1–20 seconds; no silent truncation of transcript alignment');
 const count=Math.floor(data.length/2*16000/rate),samples=new Float32Array(count),cutoff=.94*Math.min(1,16000/rate);
 const sinc=(x:number)=>Math.abs(x)<1e-12?1:Math.sin(Math.PI*x)/(Math.PI*x);
 for(let i=0;i<count;i++){
  const position=i*rate/16000,center=Math.floor(position);let sum=0,weights=0;
  for(let j=center-31;j<=center+32;j++){
   const distance=position-j;if(Math.abs(distance)>32)continue;
   const weight=cutoff*sinc(cutoff*distance)*(.5+.5*Math.cos(Math.PI*distance/32));
   weights+=weight;if(j>=0&&j<data.length/2)sum+=data.readInt16LE(j*2)/32768*weight;
  }
  // Windowed interpolation can overshoot. Bound normalized PCM explicitly.
  samples[i]=Math.max(-1,Math.min(1,sum/weights));
 }
 return {samples,seconds,sourceRate:rate,warnings};
}
export function encodeDemoWav(samples:Float32Array,rate=24000){
 if(!samples.length||samples.length>rate*10||samples.some(x=>!Number.isFinite(x)))throw new Error('Invalid demo samples');
 // Explicit peak normalization for listening, not calibrated sound pressure.
 let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));const gain=peak?Math.min(100,.8/peak):1;
 const wav=Buffer.alloc(44+samples.length*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(samples.length*2,40);
 for(let i=0;i<samples.length;i++){const x=samples[i]*gain;if(Math.abs(x)>1)throw new Error('Demo normalization overflow');wav.writeInt16LE(Math.round(x*32767),44+i*2);}
 return {wav,gain,originalPeak:peak};
}
