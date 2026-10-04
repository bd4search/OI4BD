/** @license SPDX-License-Identifier: Apache-2.0
 * P5 — developmental structural remodeling.
 * Converts developmental state into explicit live structural changes:
 * synapse density, dendritic complexity, axonal growth, myelin, pruning and
 * tract stability. These are endogenous state variables, not external memory.
 */
export interface StructuralRemodelingInput{dtMs:number;developmentalIntegration:number;structuralPlasticity:number;synaptogenesisDrive:number;pruningDrive:number;myelinationMaturity:number;activity:number;sensoryExperience:number;connectomeMaturation:number;}
export interface StructuralRemodelingState{timeMs:number;synapseDensity:number;dendriticComplexity:number;axonGrowth:number;myelinIntegrity:number;prunedFraction:number;tractStability:number;structuralLearning:number;networkReconfiguration:number;closure:number;}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau:number)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class DevelopmentalStructuralRemodeling{
 private state:StructuralRemodelingState={timeMs:0,synapseDensity:0,dendriticComplexity:0,axonGrowth:0,myelinIntegrity:0,prunedFraction:0,tractStability:0,structuralLearning:0,networkReconfiguration:0,closure:0};
 public step(i:StructuralRemodelingInput):StructuralRemodelingState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  const a=c(i.activity),sens=c(i.sensoryExperience),dev=c(i.developmentalIntegration),sp=c(i.structuralPlasticity),syn=c(i.synaptogenesisDrive),pr=c(i.pruningDrive),my=c(i.myelinationMaturity),conn=c(i.connectomeMaturation);
  const sTarget=c(.35*syn+.25*a+.20*sens+.20*dev);
  const dTarget=c(.30*sTarget+.25*sp+.20*a+.15*sens+.10*dev);
  const axTarget=c(.30*dev+.25*conn+.20*a+.15*sp+.10*sens);
  const myTarget=c(.75*my+.15*conn+.10*a);
  const pruneTarget=c(pr*(.55+.45*(1-a)));
  const stability=c(.35*conn+.25*myTarget+.20*(1-pruneTarget)+.20*dTarget);
  const learning=c(.30*sp+.25*Math.abs(a-.5)*2+.20*sens+.15*dev+.10*conn);
  const reconfig=c(.35*learning+.25*sp+.20*(1-stability)+.20*Math.abs(sTarget-dTarget));
  this.state={timeMs:this.state.timeMs+i.dtMs,synapseDensity:s(this.state.synapseDensity,sTarget,i.dtMs,120),dendriticComplexity:s(this.state.dendriticComplexity,dTarget,i.dtMs,160),axonGrowth:s(this.state.axonGrowth,axTarget,i.dtMs,220),myelinIntegrity:s(this.state.myelinIntegrity,myTarget,i.dtMs,260),prunedFraction:s(this.state.prunedFraction,pruneTarget,i.dtMs,180),tractStability:s(this.state.tractStability,stability,i.dtMs,240),structuralLearning:s(this.state.structuralLearning,learning,i.dtMs,100),networkReconfiguration:s(this.state.networkReconfiguration,reconfig,i.dtMs,140),closure:c(.20*sTarget+.15*dTarget+.15*axTarget+.15*myTarget+.15*stability+.15*learning+.05*conn)};
  return {...this.state};
 }
 public getState():StructuralRemodelingState{return {...this.state}};
 public reset():void{this.state={timeMs:0,synapseDensity:0,dendriticComplexity:0,axonGrowth:0,myelinIntegrity:0,prunedFraction:0,tractStability:0,structuralLearning:0,networkReconfiguration:0,closure:0};}
}