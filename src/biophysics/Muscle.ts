/** P1 — skeletal-muscle excitation-contraction substrate. */
export interface MuscleState { timeMs:number; calciumActivation:number; crossBridgeDrive:number; force:number; fatigue:number; proprioceptiveFeedback:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=30)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class Muscle {
 private state:MuscleState={timeMs:0,calciumActivation:0,crossBridgeDrive:0,force:0,fatigue:0,proprioceptiveFeedback:0};
 public step(dtMs:number,endplatePotential:number=0,motorCommand:number=0):MuscleState{
  const e=c(endplatePotential), m=c(motorCommand), ca=c(0.65*e+0.35*m);
  const fatigue=c(this.state.fatigue+dtMs*0.00005*Math.max(0,ca-0.6)-dtMs*0.00003*(1-ca));
  const cross=c(0.75*ca+0.25*m), force=c(cross*(1-0.45*fatigue));
  this.state={timeMs:this.state.timeMs+dtMs,calciumActivation:s(this.state.calciumActivation,ca,dtMs),crossBridgeDrive:s(this.state.crossBridgeDrive,cross,dtMs),force:s(this.state.force,force,dtMs),fatigue,proprioceptiveFeedback:c(0.70*force+0.20*ca+0.10*m)};
  return {...this.state};
 }
 public getState():MuscleState{return {...this.state};}
 public reset():void{this.state={timeMs:0,calciumActivation:0,crossBridgeDrive:0,force:0,fatigue:0,proprioceptiveFeedback:0};}
}
