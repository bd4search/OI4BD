import {validateElapsedMs} from './elapsedTime';
export interface WholeSystemHomeostasisInput{dtMs:number;cellularEnergy:number;metabolicReserve:number;metabolicStress:number;homeostaticStability:number;allostaticLoad:number;brainBodyFeedback:number;endocrineBalance:number;autonomicBalance:number;networkIntegration:number;networkSegregation:number;globalStateGain:number;predictiveError:number;recoveryState:number;}
export interface WholeSystemHomeostasisState{energyStability:number;metabolicStability:number;autonomicStability:number;endocrineStability:number;networkStability:number;cognitiveStability:number;integratedStability:number;wholeSystemError:number;allostaticLoad:number;recoveryCapacity:number;homeostaticReserve:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=260)=>x+(t-x)*(-Math.expm1(-dt/tau));
export class WholeSystemHomeostasisEngine{
 private state:WholeSystemHomeostasisState={energyStability:0,metabolicStability:0,autonomicStability:0,endocrineStability:0,networkStability:0,cognitiveStability:0,integratedStability:0,wholeSystemError:0,allostaticLoad:0,recoveryCapacity:0,homeostaticReserve:0};
 public step(i:WholeSystemHomeostasisInput):WholeSystemHomeostasisState{
  const dt=validateElapsedMs(i.dtMs);if(dt===0)return this.getState();
  const energy=c(i.cellularEnergy),reserve=c(i.metabolicReserve),stress=c(i.metabolicStress),homeo=c(i.homeostaticStability),load=c(i.allostaticLoad),endo=c(i.endocrineBalance),auto=c(i.autonomicBalance),ni=c(i.networkIntegration),ns=c(i.networkSegregation),gain=c(i.globalStateGain),pe=c(i.predictiveError),recovery=c(i.recoveryState);
  const es=c(.50*energy+.30*reserve+.20*(1-stress));
  const ms=c(.50*(1-stress)+.30*reserve+.20*homeo);
  const aus=c(.55*auto+.25*homeo+.20*(1-load));
  const ens=c(.55*endo+.25*homeo+.20*(1-stress));
  const nsb=c(.45*ni+.30*ns+.25*(1-load));
  const cs=c(.45*gain+.30*(1-pe)+.25*ni);
  const integrated=c(.20*es+.18*ms+.16*aus+.14*ens+.16*nsb+.16*cs);
  const error=c(.45*(1-integrated)+.20*load+.20*pe+.15*(1-homeo));
  const recoveryCapacity=c(.40*recovery+.25*reserve+.20*(1-error)+.15*(1-stress));
  const wholeReserve=c(.35*energy+.25*reserve+.20*homeo+.20*(1-load));
  const target={energyStability:es,metabolicStability:ms,autonomicStability:aus,endocrineStability:ens,networkStability:nsb,cognitiveStability:cs,integratedStability:integrated,wholeSystemError:error,allostaticLoad:c(.55*load+.25*(1-integrated)+.20*stress),recoveryCapacity,homeostaticReserve:wholeReserve};
  for(const k of Object.keys(target) as (keyof WholeSystemHomeostasisState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():WholeSystemHomeostasisState{return {...this.state};}
 public reset():void{this.state={energyStability:0,metabolicStability:0,autonomicStability:0,endocrineStability:0,networkStability:0,cognitiveStability:0,integratedStability:0,wholeSystemError:0,allostaticLoad:0,recoveryCapacity:0,homeostaticReserve:0};}
}
