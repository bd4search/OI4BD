/** P1 — cochlear hair-cell and auditory-nerve transduction substrate. */
import {validateElapsedMs} from './elapsedTime';
import {checkpointTree,checkpointRange} from './checkpointValidation';
export interface CochleaState {
 timeMs:number; basilarMembraneDrive:number; innerHairCellDrive:number; outerHairCellGain:number;
 lowFrequencyDrive:number; midFrequencyDrive:number; highFrequencyDrive:number; auditoryNerveDrive:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=20)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class Cochlea {
 private state:CochleaState={timeMs:0,basilarMembraneDrive:0,innerHairCellDrive:0,outerHairCellGain:0,lowFrequencyDrive:0,midFrequencyDrive:0,highFrequencyDrive:0,auditoryNerveDrive:0};
 public step(dtMs:number,soundLevel:number=0,frequencyNorm:number=0.5):CochleaState{
  validateElapsedMs(dtMs,this.state.timeMs);
  if(dtMs===0)return this.getState();
  const a=c(soundLevel), f=c(frequencyNorm);
  const low=c(a*(1-f)*1.25), high=c(a*f*1.25), mid=c(a*(1-Math.abs(2*f-1))*1.15);
  const bm=c(0.30*low+0.40*mid+0.30*high);
  const oh=c(0.35*a+0.65*bm), ih=c(0.55*bm+0.25*oh+0.20*a);
  const nerve=c(0.30*low+0.40*mid+0.30*high);
  this.state={timeMs:this.state.timeMs+dtMs,basilarMembraneDrive:s(this.state.basilarMembraneDrive,bm,dtMs),innerHairCellDrive:s(this.state.innerHairCellDrive,ih,dtMs),outerHairCellGain:s(this.state.outerHairCellGain,oh,dtMs),lowFrequencyDrive:low,midFrequencyDrive:mid,highFrequencyDrive:high,auditoryNerveDrive:s(this.state.auditoryNerveDrive,nerve,dtMs)};
  return {...this.state};
 }
 public getState():CochleaState{return {...this.state};}
 public exportCheckpoint(){return {schema:'oi.scalar-cochlea.v1' as const,state:this.getState()};}
 public validateCheckpoint(input:unknown):ReturnType<Cochlea['exportCheckpoint']>{
  const cp=checkpointTree(input,this.exportCheckpoint());
  const {timeMs,...signals}=cp.state;checkpointRange([timeMs]);checkpointRange(Object.values(signals),0,1);
  return cp;
 }
 public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
 public reset():void{this.state={timeMs:0,basilarMembraneDrive:0,innerHairCellDrive:0,outerHairCellGain:0,lowFrequencyDrive:0,midFrequencyDrive:0,highFrequencyDrive:0,auditoryNerveDrive:0};}
}
