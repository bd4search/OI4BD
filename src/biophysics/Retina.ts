/** P1 — retinal transduction substrate. */
export interface RetinaState {
  timeMs:number; photoreceptorDrive:number; bipolarDrive:number; ganglionDrive:number;
  ONPathway:number; OFFPathway:number; contrast:number; adaptation:number; opticNerveDrive:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=25)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class Retina {
 private state:RetinaState={timeMs:0,photoreceptorDrive:0,bipolarDrive:0,ganglionDrive:0,ONPathway:0,OFFPathway:0,contrast:0,adaptation:0,opticNerveDrive:0};
 public step(dtMs:number,light:number=0,background:number=0.5):RetinaState{
  if(!Number.isFinite(dtMs)||dtMs<0)throw new Error('dtMs must be finite and non-negative');
  const l=c(light), b=c(background), contrast=c(Math.abs(l-b)*2);
  const adaptation=c(0.85*this.state.adaptation+0.15*b);
  const photo=c(l*(1-0.35*adaptation));
  const bipolar=c(0.70*photo+0.30*contrast);
  const on=c(0.72*bipolar+0.28*contrast);
  const off=c(0.72*(1-bipolar)+0.28*contrast);
  const ganglion=c(0.55*on+0.25*off+0.20*contrast);
  this.state={timeMs:this.state.timeMs+dtMs,photoreceptorDrive:s(this.state.photoreceptorDrive,photo,dtMs),bipolarDrive:s(this.state.bipolarDrive,bipolar,dtMs),ganglionDrive:s(this.state.ganglionDrive,ganglion,dtMs),ONPathway:on,OFFPathway:off,contrast,adaptation,opticNerveDrive:s(this.state.opticNerveDrive,ganglion,dtMs)};
  return {...this.state};
 }
 public getState():RetinaState{return {...this.state};}
 public reset():void{this.state={timeMs:0,photoreceptorDrive:0,bipolarDrive:0,ganglionDrive:0,ONPathway:0,OFFPathway:0,contrast:0,adaptation:0,opticNerveDrive:0};}
}
