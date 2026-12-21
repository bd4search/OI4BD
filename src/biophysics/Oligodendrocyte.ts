/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 22: Oligodendrocyte myelin and axonal metabolic support.
 */
export interface OligodendrocyteState{
  myelinationFraction:number; nodeSpacingUm:number; conductionVelocityMps:number;
  axonalAtpSupport:number; potassiumSupport:number; metabolicSupportActive:boolean;
}
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';
export class Oligodendrocyte{
  private readonly targetVelocityMps:number;
  private readonly targetNodeSpacingUm:number;
  private myelinationFraction=0; private nodeSpacingUm=0;
  private conductionVelocityMps=0; private axonalAtpSupport=0;
  private potassiumSupport=0;
  constructor(config:{targetVelocityMps?:number;targetNodeSpacingUm?:number}={}){
    this.targetVelocityMps=config.targetVelocityMps??120;
    this.targetNodeSpacingUm=config.targetNodeSpacingUm??100;
  }
  public step(dtMs:number,axonalActivity:number,availableEnergy=1):OligodendrocyteState{
    if(!Number.isFinite(dtMs)||dtMs<0||!Number.isFinite(axonalActivity)||!Number.isFinite(availableEnergy)) throw new Error('oligodendrocyte inputs must be finite');
    const activity=Math.max(0,Math.min(1,axonalActivity)), energy=Math.max(0,Math.min(1,availableEnergy));
    const alpha=dtMs===0?0:1-Math.exp(-dtMs/100);
    this.myelinationFraction=Math.min(1,this.myelinationFraction+alpha*(0.15+0.85*activity)*energy);
    this.nodeSpacingUm=this.targetNodeSpacingUm*this.myelinationFraction;
    this.conductionVelocityMps=8+(this.targetVelocityMps-8)*this.myelinationFraction;
    this.axonalAtpSupport=Math.min(1,0.1+0.9*this.myelinationFraction*energy);
    this.potassiumSupport=Math.min(1,0.1+0.9*this.myelinationFraction);
    return this.getState();
  }
  public getState():OligodendrocyteState{return{
    myelinationFraction:this.myelinationFraction,nodeSpacingUm:this.nodeSpacingUm,
    conductionVelocityMps:this.conductionVelocityMps,axonalAtpSupport:this.axonalAtpSupport,
    potassiumSupport:this.potassiumSupport,metabolicSupportActive:this.myelinationFraction>0.2
  };}
  public exportCheckpoint(){return {schema:'oi.oligodendrocyte.v1' as const,
    config:{targetVelocityMps:this.targetVelocityMps,targetNodeSpacingUm:this.targetNodeSpacingUm},
    runtime:{myelinationFraction:this.myelinationFraction,nodeSpacingUm:this.nodeSpacingUm,conductionVelocityMps:this.conductionVelocityMps,
      axonalAtpSupport:this.axonalAtpSupport,potassiumSupport:this.potassiumSupport}};}
  public validateCheckpoint(input:unknown):ReturnType<Oligodendrocyte['exportCheckpoint']>{
    const template=this.exportCheckpoint(),cp=checkpointTree(input,template);compatibleConfig(cp.config,template.config);
    if(cp.config.targetVelocityMps<=0||cp.config.targetNodeSpacingUm<=0)throw new Error('Unsupported oligodendrocyte configuration');
    const s=cp.runtime;checkpointRange(Object.values(s));
    checkpointRange([s.myelinationFraction,s.axonalAtpSupport,s.potassiumSupport],0,1);
    const reset=Object.values(s).every(v=>v===0),f=s.myelinationFraction;
    const close=(a:number,b:number)=>Number.isFinite(b)&&Math.abs(a-b)<=128*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b));
    if(!reset&&(!close(s.nodeSpacingUm,this.targetNodeSpacingUm*f)||!close(s.conductionVelocityMps,8+(this.targetVelocityMps-8)*f)||
      !close(s.potassiumSupport,Math.min(1,.1+.9*f))||s.axonalAtpSupport<.1||s.axonalAtpSupport>Math.min(1,.1+.9*f)+1e-12))
      throw new Error('Inconsistent oligodendrocyte checkpoint');
    return cp;
  }
  public importCheckpoint(input:unknown):void{
    const s=this.validateCheckpoint(input).runtime;this.myelinationFraction=s.myelinationFraction;this.nodeSpacingUm=s.nodeSpacingUm;
    this.conductionVelocityMps=s.conductionVelocityMps;this.axonalAtpSupport=s.axonalAtpSupport;this.potassiumSupport=s.potassiumSupport;
  }
  public reset():void{this.myelinationFraction=0;this.nodeSpacingUm=0;this.conductionVelocityMps=0;this.axonalAtpSupport=0;this.potassiumSupport=0;}
}
