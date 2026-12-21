/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 25: ependymal epithelial/CSF regulation.
 */
export interface EpendymalState{ciliaDrive:number;csfProductionSupport:number;barrierIntegrity:number;ventricularFlow:number;}
import {checkpointTree, checkpointRange} from './checkpointValidation';
export class EpendymalCellLayer{
 private state:EpendymalState={ciliaDrive:0.5,csfProductionSupport:1,barrierIntegrity:1,ventricularFlow:0};
 public step(dtMs:number,ciliaActivity=1,barrierStress=0):EpendymalState{
  if(!Number.isFinite(dtMs)||!Number.isFinite(ciliaActivity)||!Number.isFinite(barrierStress)) throw new Error('ependymal inputs must be finite');
  const c=Math.max(0,Math.min(1,ciliaActivity)),s=Math.max(0,Math.min(1,barrierStress));
  this.state.ciliaDrive=c; this.state.csfProductionSupport=0.5+0.5*c;
  this.state.barrierIntegrity=Math.max(0,1-s); this.state.ventricularFlow=c*this.state.barrierIntegrity;
  return {...this.state};
 }
 public getState():EpendymalState{return {...this.state};}
 public exportCheckpoint(){return {schema:'oi.ependymal.v1' as const,state:this.getState()};}
 public validateCheckpoint(input:unknown):ReturnType<EpendymalCellLayer['exportCheckpoint']>{
   const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);
   return cp;
 }
 public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
 public reset():void{this.state={ciliaDrive:0.5,csfProductionSupport:1,barrierIntegrity:1,ventricularFlow:0};}
}
