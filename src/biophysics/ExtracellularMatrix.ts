/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 26: extracellular matrix homeostasis.
 */
export interface ECMState{hyaluronan:number;proteoglycanDensity:number;tenascinSupport:number;remodelingRate:number;structuralStability:number;}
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
 public reset():void{this.state={hyaluronan:0.7,proteoglycanDensity:0.7,tenascinSupport:0.7,remodelingRate:0,structuralStability:0.7};}
}