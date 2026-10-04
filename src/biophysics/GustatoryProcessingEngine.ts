export interface GustatoryProcessingState {
  sweetDrive:number; saltyDrive:number; sourDrive:number; bitterDrive:number; umamiDrive:number;
  tasteIntensity:number; palatability:number; aversiveTasteDrive:number;
  insularTasteDrive:number; nucleusTractusSolitariusDrive:number; gustatoryPredictionError:number;
}
export interface GustatoryProcessingInput {
  dtMs:number; sweet:number; salty:number; sour:number; bitter:number; umami:number;
  trigeminalChemosensory:number; attentionGain:number; prediction:number; satiety:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=70)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class GustatoryProcessingEngine {
 private state:GustatoryProcessingState={sweetDrive:0,saltyDrive:0,sourDrive:0,bitterDrive:0,umamiDrive:0,tasteIntensity:0,palatability:0,aversiveTasteDrive:0,insularTasteDrive:0,nucleusTractusSolitariusDrive:0,gustatoryPredictionError:0};
 public step(i:GustatoryProcessingInput):GustatoryProcessingState {
  const dt=Math.max(.1,i.dtMs), a=c(i.attentionGain);
  const inputs=[i.sweet,i.salty,i.sour,i.bitter,i.umami].map(c);
  this.state.sweetDrive=s(this.state.sweetDrive,inputs[0]*(.65+.35*a),dt);
  this.state.saltyDrive=s(this.state.saltyDrive,inputs[1]*(.65+.35*a),dt);
  this.state.sourDrive=s(this.state.sourDrive,inputs[2]*(.65+.35*a),dt);
  this.state.bitterDrive=s(this.state.bitterDrive,inputs[3]*(.65+.35*a),dt);
  this.state.umamiDrive=s(this.state.umamiDrive,inputs[4]*(.65+.35*a),dt);
  const intensity=c((this.state.sweetDrive+this.state.saltyDrive+this.state.sourDrive+this.state.bitterDrive+this.state.umamiDrive)/2.5);
  const pal=c(.35*this.state.sweetDrive+.30*this.state.umamiDrive+.20*this.state.saltyDrive-.35*this.state.bitterDrive-.20*this.state.sourDrive);
  this.state.tasteIntensity=s(this.state.tasteIntensity,intensity,dt);
  this.state.palatability=s(this.state.palatability,(pal+1)/2,dt);
  this.state.aversiveTasteDrive=s(this.state.aversiveTasteDrive,c(.70*this.state.bitterDrive+.30*this.state.sourDrive+.20*i.trigeminalChemosensory),dt);
  this.state.nucleusTractusSolitariusDrive=s(this.state.nucleusTractusSolitariusDrive,c(this.state.tasteIntensity*(.7+.3*a)),dt);
  this.state.insularTasteDrive=s(this.state.insularTasteDrive,c(this.state.nucleusTractusSolitariusDrive*.65+this.state.palatability*.20+(1-c(i.satiety))*.15),dt);
  this.state.gustatoryPredictionError=s(this.state.gustatoryPredictionError,Math.abs(this.state.tasteIntensity-c(i.prediction)),dt);
  return this.getState();
 }
 public getState():GustatoryProcessingState{return {...this.state};}
 public reset():void{this.state={sweetDrive:0,saltyDrive:0,sourDrive:0,bitterDrive:0,umamiDrive:0,tasteIntensity:0,palatability:0,aversiveTasteDrive:0,insularTasteDrive:0,nucleusTractusSolitariusDrive:0,gustatoryPredictionError:0};}
}
