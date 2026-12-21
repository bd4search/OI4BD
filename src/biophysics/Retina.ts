/** Reduced scalar light-response model, not a calibrated anatomical retina. */
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';
export interface RetinaState {
  timeMs:number; photoreceptorDrive:number; bipolarDrive:number; ganglionDrive:number;
  ONPathway:number; OFFPathway:number; contrast:number; adaptation:number; opticNerveDrive:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export interface RetinaConfig { adaptationTauMs:number; responseTauMs:number; }
export class Retina {
 private readonly config:RetinaConfig;
 constructor(config:Partial<RetinaConfig>={}){
  // Engineering time constants, not measurements of human rod/cone kinetics.
  this.config={adaptationTauMs:100,responseTauMs:25,...config};
  if(Object.values(this.config).some(x=>!Number.isFinite(x)||x<1e-6||x>1e12))throw new Error('Retinal time constants must be in [1e-6, 1e12] ms');
 }
 private state:RetinaState={timeMs:0,photoreceptorDrive:0,bipolarDrive:0,ganglionDrive:0,ONPathway:0,OFFPathway:0,contrast:0,adaptation:0,opticNerveDrive:0};
 public step(dtMs:number,light:number=0,background:number=0.5):RetinaState{
  if(!Number.isFinite(dtMs)||dtMs<0)throw new Error('dtMs must be finite and non-negative');
  if(!Number.isFinite(light)||!Number.isFinite(background)||!Number.isFinite(this.state.timeMs+dtMs))throw new Error('Retinal input and clock must be finite');
  if(dtMs===0)return this.getState();
  const l=c(light), b=c(background), contrast=c(Math.abs(l-b)*2);
  const ta=this.config.adaptationTauMs,tr=this.config.responseTauMs;
  const ea=Math.exp(-dtMs/ta),er=Math.exp(-dtMs/tr);
  const adaptation=b+(this.state.adaptation-b)*ea;
  const targets=(a:number)=>{
   const photo=l*(1-.35*a),bipolar=.70*photo+.30*contrast;
   const on=.72*bipolar+.28*contrast,off=.72*(1-bipolar)+.28*contrast;
   return {photo,bipolar,on,off,ganglion:.55*on+.25*off+.20*contrast};
  };
  const initial=targets(this.state.adaptation),steady=targets(b),end=targets(adaptation);
  // Exact convolution of a first-order response with the exponentially adapting target.
  // expm1 avoids subtracting nearly equal exponentials; equality has its analytic limit.
  const z=dtMs*(1/tr-1/ta);
  const responseToAdaptation=ta===tr?(er===0?0:dtMs/tr*er):
   Math.abs(z)<.01?er*(dtMs/tr)*(z===0?1:Math.expm1(z)/z):ta/(ta-tr)*(ea-er);
  const advance=(x:number,t0:number,limit:number)=>c(limit+(x-limit)*er+(t0-limit)*responseToAdaptation);
  this.state={timeMs:this.state.timeMs+dtMs,
   photoreceptorDrive:advance(this.state.photoreceptorDrive,initial.photo,steady.photo),
   bipolarDrive:advance(this.state.bipolarDrive,initial.bipolar,steady.bipolar),
   ganglionDrive:advance(this.state.ganglionDrive,initial.ganglion,steady.ganglion),
   ONPathway:end.on,OFFPathway:end.off,contrast,adaptation:c(adaptation),
   opticNerveDrive:advance(this.state.opticNerveDrive,initial.ganglion,steady.ganglion)};
  return {...this.state};
 }
 public getState():RetinaState{return {...this.state};}
 public exportCheckpoint(){return {schema:'oi.scalar-retina.v1' as const,config:{...this.config},state:this.getState()};}
 public validateCheckpoint(input:unknown):ReturnType<Retina['exportCheckpoint']>{
  const cp=checkpointTree(input,this.exportCheckpoint());compatibleConfig(cp.config,this.config);
  const {timeMs,...signals}=cp.state;checkpointRange([timeMs]);checkpointRange(Object.values(signals),0,1);
  return cp;
 }
 public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
 public reset():void{this.state={timeMs:0,photoreceptorDrive:0,bipolarDrive:0,ganglionDrive:0,ONPathway:0,OFFPathway:0,contrast:0,adaptation:0,opticNerveDrive:0};}
}
