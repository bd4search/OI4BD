export type SleepState='Wake'|'NREM'|'REM';
export interface SleepCircadianState {
  sleepState:SleepState; circadianPhase:number; circadianDrive:number; sleepPressure:number;
  wakeDrive:number; nremDrive:number; remDrive:number; slowWaveActivity:number;
  spindleDrive:number; arousalSuppression:number;
}
export interface SleepCircadianInput {
  dtMs:number; lightDrive:number; activityLoad:number; arousal:number; attention:number;
  metabolicStress:number; sleepInitiationBias:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau:number)=>x+(t-x)*(1-Math.exp(-dt/tau));
const wrap=(x:number)=>{let y=x%1; return y<0?y+1:y;};
import {checkpointTree,checkpointRange,checkpointChoice} from './checkpointValidation';
export class SleepCircadianRegulationEngine {
  private state:SleepCircadianState={sleepState:'Wake',circadianPhase:0,circadianDrive:.5,sleepPressure:0,wakeDrive:.5,nremDrive:0,remDrive:0,slowWaveActivity:0,spindleDrive:0,arousalSuppression:0};
  public step(i:SleepCircadianInput):SleepCircadianState{
    const dt=Math.max(.1,i.dtMs), dayMs=24*60*60*1000;
    this.state.circadianPhase=wrap(this.state.circadianPhase+dt/dayMs);
    const circadian=c(.5+.5*Math.sin(2*Math.PI*(this.state.circadianPhase-.25)));
    this.state.circadianDrive=s(this.state.circadianDrive,circadian,dt,600000);
    const pressureTarget=c(this.state.sleepPressure+.0000015*dt*c(i.activityLoad+i.metabolicStress));
    this.state.sleepPressure=c(pressureTarget);
    this.state.sleepPressure=c(this.state.sleepState==='Wake'?this.state.sleepPressure:this.state.sleepPressure-.0000012*dt);
    this.state.wakeDrive=s(this.state.wakeDrive,c(.55*circadian+.25*i.arousal+.20*i.lightDrive),dt,120000);
    this.state.nremDrive=s(this.state.nremDrive,c(.65*this.state.sleepPressure+.20*(1-this.state.circadianDrive)+.15*i.sleepInitiationBias),dt,60000);
    this.state.remDrive=s(this.state.remDrive,c(.45*this.state.nremDrive+.25*(1-i.arousal)+.30*(1-this.state.sleepPressure)),dt,90000);
    const sleepScore=c(this.state.nremDrive*(1-.45*i.arousal));
    if(sleepScore>.62 && this.state.wakeDrive<.58) this.state.sleepState=this.state.remDrive>.68?'REM':'NREM';
    else if(this.state.sleepState!=='Wake' && this.state.remDrive>.72 && this.state.nremDrive<.42) this.state.sleepState='REM';
    else if(sleepScore<.42 || this.state.wakeDrive>.70) this.state.sleepState='Wake';
    this.state.slowWaveActivity=s(this.state.slowWaveActivity,this.state.sleepState==='NREM'?c(.55+.45*this.state.sleepPressure):0,dt,30000);
    this.state.spindleDrive=s(this.state.spindleDrive,this.state.sleepState==='NREM'?c(.35+.65*this.state.nremDrive):0,dt,20000);
    this.state.arousalSuppression=s(this.state.arousalSuppression,this.state.sleepState==='Wake'?0:c(.55+.45*(1-i.arousal)),dt,30000);
    return this.getState();
  }
  public getState():SleepCircadianState{return {...this.state};}
  public exportCheckpoint(){return {schema:'oi.sleep-circadian-regulation.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<SleepCircadianRegulationEngine['exportCheckpoint']>{
    const template=this.exportCheckpoint();
    template.state.sleepState=checkpointChoice((input as typeof template)?.state?.sleepState,['Wake','NREM','REM']);
    const cp=checkpointTree(input,template),{sleepState,...fractions}=cp.state;
    checkpointRange(Object.values(fractions),0,1);
    if(cp.state.circadianPhase>=1)throw new Error('Circadian phase must be below one');return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={sleepState:'Wake',circadianPhase:0,circadianDrive:.5,sleepPressure:0,wakeDrive:.5,nremDrive:0,remDrive:0,slowWaveActivity:0,spindleDrive:0,arousalSuppression:0};}
}
