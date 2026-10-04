/** P1 — spinal sensory-interneuron-motor substrate. */
export interface SpinalCordState {
 timeMs:number; dorsalSensoryDrive:number; interneuronDrive:number; motorNeuronDrive:number;
 reflexGain:number; locomotorPattern:number; ascendingSensoryDrive:number; descendingMotorDrive:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=18)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class SpinalCord {
 private state:SpinalCordState={timeMs:0,dorsalSensoryDrive:0,interneuronDrive:0,motorNeuronDrive:0,reflexGain:0.5,locomotorPattern:0,ascendingSensoryDrive:0,descendingMotorDrive:0};
 public step(dtMs:number,sensoryDrive:number=0,descendingDrive:number=0,painDrive:number=0):SpinalCordState{
  if(!Number.isFinite(dtMs)||dtMs<0)throw new Error('dtMs must be finite and non-negative');
  const sDrive=c(sensoryDrive), d=c(descendingDrive), p=c(painDrive);
  const reflex=c(0.45+0.25*(1-p)+0.20*d+0.10*sDrive);
  const interneuron=c(0.55*sDrive+0.25*d+0.20*p);
  const motor=c(0.45*d+0.30*interneuron+0.25*reflex);
  const locomotor=c(0.60*motor+0.25*sDrive+0.15*d);
  this.state={timeMs:this.state.timeMs+dtMs,dorsalSensoryDrive:s(this.state.dorsalSensoryDrive,sDrive,dtMs),interneuronDrive:s(this.state.interneuronDrive,interneuron,dtMs),motorNeuronDrive:s(this.state.motorNeuronDrive,motor,dtMs),reflexGain:reflex,locomotorPattern:s(this.state.locomotorPattern,locomotor,dtMs),ascendingSensoryDrive:s(this.state.ascendingSensoryDrive,c(0.65*sDrive+0.20*p+0.15*interneuron),dtMs),descendingMotorDrive:s(this.state.descendingMotorDrive,d,dtMs)};
  return {...this.state};
 }
 public getState():SpinalCordState{return {...this.state};}
 public reset():void{this.state={timeMs:0,dorsalSensoryDrive:0,interneuronDrive:0,motorNeuronDrive:0,reflexGain:0.5,locomotorPattern:0,ascendingSensoryDrive:0,descendingMotorDrive:0};}
}
