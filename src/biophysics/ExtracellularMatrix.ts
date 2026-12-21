/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 26: extracellular matrix homeostasis.
 */
export interface ECMState{hyaluronan:number;proteoglycanDensity:number;tenascinSupport:number;remodelingRate:number;structuralStability:number;}
import {checkpointTree, checkpointRange} from './checkpointValidation';
export class ExtracellularMatrix{
 private state:ECMState={hyaluronan:0.7,proteoglycanDensity:0.7,tenascinSupport:0.7,remodelingRate:0,structuralStability:0.7};
 public step(dtMs:number,activity=0,inflammation=0):ECMState{
  if(!Number.isFinite(dtMs)||!Number.isFinite(activity)||!Number.isFinite(inflammation)) throw new Error('ECM inputs must be finite');
  const a=Math.max(0,Math.min(1,activity)),i=Math.max(0,Math.min(1,inflammation));
  this.state.remodelingRate=Math.min(1,0.2*a+0.8*i); const delta=(a*0.001-i*0.002)*dtMs;
  this.state.hyaluronan=Math.max(0.05,Math.min(1,this.state.hyaluronan+delta));
  this.state.proteoglycanDensity=Math.max(0.05,Math.min(1,this.state.proteoglycanDensity+delta*0.8));
  this.state.tenascinSupport=Math.max(0.05,Math.min(1,this.state.tenascinSupport+delta*0.6));
  this.state.structuralStability=(this.state.hyaluronan+this.state.proteoglycanDensity+this.state.tenascinSupport)/3; return {...this.state};
 }
 public getState():ECMState{return {...this.state};}
 public exportCheckpoint(){return {schema:'oi.ecm.v1' as const,state:this.getState()};}
 public validateCheckpoint(input:unknown):ReturnType<ExtracellularMatrix['exportCheckpoint']>{
   const cp=checkpointTree(input,this.exportCheckpoint());const s=cp.state;checkpointRange([s.hyaluronan,s.proteoglycanDensity,s.tenascinSupport,s.structuralStability],.05,1);
   checkpointRange([s.remodelingRate],0,1);
   if(Math.abs(s.structuralStability-(s.hyaluronan+s.proteoglycanDensity+s.tenascinSupport)/3)>1e-12)
     throw new Error('Invalid ECM stability');
   return cp;
 }
 public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
 public reset():void{this.state={hyaluronan:0.7,proteoglycanDensity:0.7,tenascinSupport:0.7,remodelingRate:0,structuralStability:0.7};}
}
