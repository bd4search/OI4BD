/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 22: Oligodendrocyte myelin and axonal metabolic support.
 */
export interface OligodendrocyteState{
  myelinationFraction:number; nodeSpacingUm:number; conductionVelocityMps:number;
  axonalAtpSupport:number; potassiumSupport:number; metabolicSupportActive:boolean;
}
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
  public reset():void{this.myelinationFraction=0;this.nodeSpacingUm=0;this.conductionVelocityMps=0;this.axonalAtpSupport=0;this.potassiumSupport=0;}
}