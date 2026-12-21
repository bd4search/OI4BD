/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 19: reduced-order axon initial segment AP-initiation gate.
 */
export interface AxonInitialSegmentResult {
  membranePotentialMv:number; thresholdMv:number; sodiumActivation:number; potassiumActivation:number;
  actionPotential:boolean; refractory:boolean; afterHyperpolarizationMv:number; thresholdShiftMv:number;
}
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const sigmoid=(v:number)=>1/(1+Math.exp(-v));
export class AxonInitialSegmentEngine {
  private readonly baseThresholdMv:number; private readonly refractoryMs:number;
  private readonly adaptationPerSpikeMv:number; private readonly recoveryTauMs:number;
  private thresholdShiftMv=0; private refractoryRemainingMs=0; private afterHyperpolarizationMv=0; private lastSpike=false;
  constructor(config:{baseThresholdMv?:number;refractoryMs?:number;adaptationPerSpikeMv?:number;recoveryTauMs?:number}={}) {
    this.baseThresholdMv=config.baseThresholdMv??-45; this.refractoryMs=config.refractoryMs??2;
    this.adaptationPerSpikeMv=config.adaptationPerSpikeMv??1.5; this.recoveryTauMs=config.recoveryTauMs??25;
  }
  public step(vm:number,dtMs:number,excitabilityGain=1):AxonInitialSegmentResult{
    if(!Number.isFinite(vm)||!Number.isFinite(dtMs)||dtMs<0) throw new Error('AIS membrane potential and dt must be finite; dt must be non-negative');
    if(!Number.isFinite(excitabilityGain)||excitabilityGain<0) throw new Error('excitabilityGain must be finite and non-negative');
    const a=dtMs?1-Math.exp(-dtMs/this.recoveryTauMs):0;
    this.thresholdShiftMv+=(0-this.thresholdShiftMv)*a; this.afterHyperpolarizationMv+=(0-this.afterHyperpolarizationMv)*a;
    this.refractoryRemainingMs=Math.max(0,this.refractoryRemainingMs-dtMs);
    const threshold=this.baseThresholdMv+this.thresholdShiftMv-Math.max(0,excitabilityGain-1)*5;
    const norm=clamp((vm-threshold)/30,0,1), na=sigmoid((vm-threshold)/4), k=sigmoid((vm+10)/8);
    const spike=this.refractoryRemainingMs===0&&vm>=threshold&&na>0.5;
    if(spike){this.lastSpike=true;this.refractoryRemainingMs=this.refractoryMs;this.thresholdShiftMv+=this.adaptationPerSpikeMv;this.afterHyperpolarizationMv=-6*norm;} else this.lastSpike=false;
    return {membranePotentialMv:vm,thresholdMv:threshold,sodiumActivation:na,potassiumActivation:k,actionPotential:this.lastSpike,refractory:this.refractoryRemainingMs>0,afterHyperpolarizationMv:this.afterHyperpolarizationMv,thresholdShiftMv:this.thresholdShiftMv};
  }
  public wasSpikeInitiated():boolean{return this.lastSpike;}
  public exportCheckpoint(){return {schema:'oi.axon-initial-segment.v1' as const,
    config:{baseThresholdMv:this.baseThresholdMv,refractoryMs:this.refractoryMs,
      adaptationPerSpikeMv:this.adaptationPerSpikeMv,recoveryTauMs:this.recoveryTauMs},
    runtime:{thresholdShiftMv:this.thresholdShiftMv,refractoryRemainingMs:this.refractoryRemainingMs,
      afterHyperpolarizationMv:this.afterHyperpolarizationMv,lastSpike:this.lastSpike}};}
  public validateCheckpoint(input:unknown):ReturnType<AxonInitialSegmentEngine['exportCheckpoint']>{
    const template=this.exportCheckpoint(),cp=checkpointTree(input,template);compatibleConfig(cp.config,template.config);
    if(cp.config.refractoryMs<0||cp.config.adaptationPerSpikeMv<0||cp.config.recoveryTauMs<=0)
      throw new Error('Unsupported AIS checkpoint configuration');
    checkpointRange([cp.runtime.thresholdShiftMv]);checkpointRange([cp.runtime.refractoryRemainingMs],0,this.refractoryMs);
    checkpointRange([cp.runtime.afterHyperpolarizationMv],-6,0);
    if(cp.runtime.lastSpike&&cp.runtime.refractoryRemainingMs!==this.refractoryMs)throw new Error('Inconsistent AIS refractory checkpoint');
    return cp;
  }
  public importCheckpoint(input:unknown):void{
    const s=this.validateCheckpoint(input).runtime;this.thresholdShiftMv=s.thresholdShiftMv;
    this.refractoryRemainingMs=s.refractoryRemainingMs;this.afterHyperpolarizationMv=s.afterHyperpolarizationMv;this.lastSpike=s.lastSpike;
  }
  public getState(vm=-65):AxonInitialSegmentResult{return {membranePotentialMv:vm,thresholdMv:this.baseThresholdMv+this.thresholdShiftMv,sodiumActivation:0,potassiumActivation:0,actionPotential:this.lastSpike,refractory:this.refractoryRemainingMs>0,afterHyperpolarizationMv:this.afterHyperpolarizationMv,thresholdShiftMv:this.thresholdShiftMv};}
  public reset():void{this.thresholdShiftMv=0;this.refractoryRemainingMs=0;this.afterHyperpolarizationMv=0;this.lastSpike=false;}
}
