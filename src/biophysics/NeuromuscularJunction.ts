/** P1 — motor-neuron to skeletal-muscle chemical transmission substrate. */
export interface NeuromuscularJunctionState { timeMs:number; acetylcholineRelease:number; endplatePotential:number; transmissionReliability:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=12)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class NeuromuscularJunction {
 private state:NeuromuscularJunctionState={timeMs:0,acetylcholineRelease:0,endplatePotential:0,transmissionReliability:1};
 public step(dtMs:number,motorNeuronDrive:number=0,calciumDrive:number=0.5):NeuromuscularJunctionState{
  const m=c(motorNeuronDrive), ca=c(calciumDrive), release=c(0.75*m+0.25*ca);
  const epp=c(release*(0.70+0.30*ca));
  this.state={timeMs:this.state.timeMs+dtMs,acetylcholineRelease:s(this.state.acetylcholineRelease,release,dtMs),endplatePotential:s(this.state.endplatePotential,epp,dtMs),transmissionReliability:c(0.95-0.20*Math.max(0,m-0.9))};
  return {...this.state};
 }
 public getState():NeuromuscularJunctionState{return {...this.state};}
 public reset():void{this.state={timeMs:0,acetylcholineRelease:0,endplatePotential:0,transmissionReliability:1};}
}
