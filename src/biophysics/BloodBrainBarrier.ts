/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 27: blood-brain barrier reduced-order transport.
 */
export interface BBBState{tightJunctionIntegrity:number;permeability:number;astrocyteEndfootSupport:number;selectiveTransport:number;inflammatoryLeak:number;}
export class BloodBrainBarrier{
 private state:BBBState={tightJunctionIntegrity:1,permeability:0.02,astrocyteEndfootSupport:1,selectiveTransport:1,inflammatoryLeak:0};
 public step(dtMs:number,inflammation=0,astrocyteSupport=1):BBBState{
  if(!Number.isFinite(dtMs)||!Number.isFinite(inflammation)||!Number.isFinite(astrocyteSupport)) throw new Error('BBB inputs must be finite');
  const inf=Math.max(0,Math.min(1,inflammation)),ast=Math.max(0,Math.min(1,astrocyteSupport));
  this.state.tightJunctionIntegrity=Math.max(0,1-inf*0.75); this.state.astrocyteEndfootSupport=ast;
  this.state.inflammatoryLeak=inf*(1-0.5*ast); this.state.permeability=Math.min(1,0.02+0.8*this.state.inflammatoryLeak);
  this.state.selectiveTransport=Math.max(0.1,this.state.tightJunctionIntegrity*0.9+0.1*ast); return {...this.state};
 }
 public getState():BBBState{return {...this.state};}
 public reset():void{this.state={tightJunctionIntegrity:1,permeability:0.02,astrocyteEndfootSupport:1,selectiveTransport:1,inflammatoryLeak:0};}
}