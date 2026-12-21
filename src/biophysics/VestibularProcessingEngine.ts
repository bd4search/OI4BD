import {validateElapsedMs} from './elapsedTime';
export interface VestibularProcessingState {
  semicircularCanalDrive:number; otolithDrive:number; angularVelocity:number; linearAcceleration:number;
  headOrientation:number; vestibuloOcularDrive:number; vestibulospinalDrive:number;
  vestibularPredictionError:number; balanceStability:number; vestibularCerebellarDrive:number;
}
export interface VestibularProcessingInput {
  dtMs:number; yaw:number; pitch:number; roll:number; linearAcceleration:number;
  gravityReference:number; visualMotion:number; proprioception:number; attentionGain:number; prediction:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=55)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class VestibularProcessingEngine {
 private state:VestibularProcessingState={semicircularCanalDrive:0,otolithDrive:0,angularVelocity:0,linearAcceleration:0,headOrientation:.5,vestibuloOcularDrive:0,vestibulospinalDrive:0,vestibularPredictionError:0,balanceStability:1,vestibularCerebellarDrive:0};
 public step(i:VestibularProcessingInput):VestibularProcessingState {
  const dt=validateElapsedMs(i.dtMs);
  if(dt===0)return this.getState();
  const motion=c((Math.abs(i.yaw)+Math.abs(i.pitch)+Math.abs(i.roll))/3);
  this.state.semicircularCanalDrive=s(this.state.semicircularCanalDrive,motion,dt);
  this.state.angularVelocity=s(this.state.angularVelocity,c(Math.abs(i.yaw)*.5+Math.abs(i.pitch)*.3+Math.abs(i.roll)*.2),dt);
  this.state.linearAcceleration=s(this.state.linearAcceleration,c(i.linearAcceleration),dt);
  this.state.otolithDrive=s(this.state.otolithDrive,c(.65*i.linearAcceleration+.35*(1-Math.abs(c(i.gravityReference)-.5)*2)),dt);
  const orientation=c(.5+.30*i.pitch+.20*i.roll);
  this.state.headOrientation=s(this.state.headOrientation,orientation,dt);
  this.state.vestibuloOcularDrive=s(this.state.vestibuloOcularDrive,c(.7*this.state.angularVelocity+.3*i.visualMotion),dt);
  this.state.vestibulospinalDrive=s(this.state.vestibulospinalDrive,c(.55*this.state.otolithDrive+.45*i.proprioception),dt);
  this.state.vestibularPredictionError=s(this.state.vestibularPredictionError,Math.abs(this.state.headOrientation-c(i.prediction)),dt);
  const instability=c(.55*this.state.vestibularPredictionError+.25*this.state.angularVelocity+.20*this.state.linearAcceleration);
  this.state.balanceStability=s(this.state.balanceStability,1-instability*(.7+.3*(1-c(i.attentionGain))),dt);
  this.state.vestibularCerebellarDrive=s(this.state.vestibularCerebellarDrive,c(.55*this.state.vestibularPredictionError+.45*this.state.angularVelocity),dt);
  return this.getState();
 }
 public getState():VestibularProcessingState{return {...this.state};}
 public reset():void{this.state={semicircularCanalDrive:0,otolithDrive:0,angularVelocity:0,linearAcceleration:0,headOrientation:.5,vestibuloOcularDrive:0,vestibulospinalDrive:0,vestibularPredictionError:0,balanceStability:1,vestibularCerebellarDrive:0};}
}
