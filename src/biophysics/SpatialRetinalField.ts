import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';
import type {ExperienceFeature} from './GrowingAssociativeMemory';

export interface SpatialRetinalConfig {
 width:number;height:number;blurSigmaPixels:number;rodTauMs:number;coneTauMs:number;adaptationTauMs:number;
}
interface SpatialRetinalState {timeMs:number;rods:number[];red:number[];green:number[];blue:number[];adaptation:number[];}
/** Reduced spatial signal model, not anatomical optics or phototransduction.
 * Input is normalized LINEAR RGB, not wavelength-resolved retinal irradiance.
 * RGB channels are cone proxies, NOT measured human L/M/S sensitivities.
 * Blur is a supplied Gaussian PSF, not a cornea/lens/accommodation solution.
 * No OCR, object labels or semantic claims are embedded in these features. */
export class SpatialRetinalField {
 private readonly config:SpatialRetinalConfig;
 private state:SpatialRetinalState;
 constructor(config:Partial<SpatialRetinalConfig>={}){
  this.config={width:8,height:8,blurSigmaPixels:0,rodTauMs:80,coneTauMs:25,adaptationTauMs:100,...config};
  const c=this.config;
  if(Object.keys(c).sort().join()!=='adaptationTauMs,blurSigmaPixels,coneTauMs,height,rodTauMs,width'||
   !Number.isSafeInteger(c.width)||!Number.isSafeInteger(c.height)||c.width<1||c.height<1||c.width*c.height>4096||
   !Number.isFinite(c.blurSigmaPixels)||c.blurSigmaPixels<0||c.blurSigmaPixels>3||
   [c.rodTauMs,c.coneTauMs,c.adaptationTauMs].some(t=>!Number.isFinite(t)||t<1e-6||t>1e12))throw new Error('Invalid spatial retinal configuration');
  this.state=this.fresh();
 }
 private fresh():SpatialRetinalState{
  const zero=()=>new Array(this.config.width*this.config.height).fill(0);
  return {timeMs:0,rods:zero(),red:zero(),green:zero(),blue:zero(),adaptation:zero()};
 }
 getState(){return structuredClone(this.state);}
 exportCheckpoint(){return {schema:'oi.spatial-retinal-field.v1' as const,config:{...this.config},state:this.getState()};}
 importCheckpoint(input:unknown){
  const cp=checkpointTree(input,this.exportCheckpoint());compatibleConfig(cp.config,this.config);
  checkpointRange([cp.state.timeMs]);
  for(const [k,v] of Object.entries(cp.state))if(k!=='timeMs')checkpointRange(v as number[],0,1);
  this.state=cp.state;
 }
 reset(){this.state=this.fresh();}
 private blur(input:number[]){
  const {width:w,height:h,blurSigmaPixels:sigma}=this.config;
  if(sigma===0)return input.slice();
  // Separable, edge-normalized PSF: uniform fields stay uniform at boundaries.
  const radius=Math.ceil(3*sigma),kernel=Array.from({length:radius*2+1},(_,i)=>Math.exp(-.5*((i-radius)/sigma)**2));
  const pass=(src:number[],horizontal:boolean)=>src.map((_,i)=>{
   const x=i%w,y=Math.floor(i/w);let sum=0,weight=0;
   for(let d=-radius;d<=radius;d++){
    const xx=x+(horizontal?d:0),yy=y+(horizontal?0:d);
    if(xx<0||xx>=w||yy<0||yy>=h)continue;
    const k=kernel[d+radius];sum+=src[yy*w+xx]*k;weight+=k;
   }
   return sum/weight;
  });
  return pass(pass(input,true),false);
 }
 step(dtMs:number,linearRgb:ReadonlyArray<number>){
  const size=this.config.width*this.config.height;
  if(!Number.isFinite(dtMs)||dtMs<0||!Number.isFinite(this.state.timeMs+dtMs)||
   !Array.isArray(linearRgb)||linearRgb.length!==size*3||
   Array.from(linearRgb).some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1))throw new Error('Invalid normalized linear-RGB frame or elapsed time');
  if(dtMs===0)return this.readout();
  const channels=[0,1,2].map(k=>this.blur(Array.from({length:size},(_,i)=>linearRgb[i*3+k])));
  const light=channels[0].map((r,i)=>(r+channels[1][i]+channels[2][i])/3);
  const advance=(old:number[],target:number[],tau:number)=>{
   const gain=-Math.expm1(-dtMs/tau);return old.map((v,i)=>v+(target[i]-v)*gain);
  };
  // Engineering saturation and time constants, not human molecular parameters.
  this.state={timeMs:this.state.timeMs+dtMs,
   rods:advance(this.state.rods,light.map(v=>v/(.1+v)),this.config.rodTauMs),
   red:advance(this.state.red,channels[0],this.config.coneTauMs),
   green:advance(this.state.green,channels[1],this.config.coneTauMs),
   blue:advance(this.state.blue,channels[2],this.config.coneTauMs),
   adaptation:advance(this.state.adaptation,light,this.config.adaptationTauMs)};
  return this.readout();
 }
 readout(){
  const {width:w,height:h}=this.config,s=this.state;
  const signal=s.rods.map((r,i)=>(.5*r+(s.red[i]+s.green[i]+s.blue[i])/6)/(1+.35*s.adaptation[i]));
  const difference=signal.map((value,i)=>{
   const x=i%w,y=Math.floor(i/w);let total=0,count=0;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const xx=x+dx,yy=y+dy;
    if((dx===0&&dy===0)||xx<0||xx>=w||yy<0||yy>=h)continue;
    // Sum differences rather than subtracting two large nearly equal sums.
    // A spatially uniform field has exactly zero contrast, including edges.
    total+=value-signal[yy*w+xx];count++;
   }
   return count?total/count:0;
  });
  const on=difference.map(v=>Math.max(0,v)),off=difference.map(v=>Math.max(0,-v));
  const features:ExperienceFeature[]=[];
  for(let i=0;i<signal.length;i++)for(const [kind,v] of [['rod',s.rods[i]],['red',s.red[i]],['green',s.green[i]],['blue',s.blue[i]],['on',on[i]],['off',off[i]]] as const)
   if(v>0)features.push({id:JSON.stringify(['spatial-retina',w,h,i%w,Math.floor(i/w),kind]),activation:v});
  return {timeMs:s.timeMs,width:w,height:h,on,off,features,
   opticDrive:on.reduce((sum,v,i)=>sum+v+off[i],0)/signal.length,
   scope:'normalized-spatial-retinal-proxies-not-human-optics-or-object-understanding' as const,
   humanCalibrated:false as const,semanticUnderstanding:false as const};
 }
}
