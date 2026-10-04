import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { DistributedEngramState } from './DistributedEngramEngine';
export interface MemoryReconsolidationState{timeMs:number;retrievalDestabilization:number;reconsolidationDrive:number;selectiveForgetting:number;traceProtection:number;interferenceResistance:number;memoryUpdating:number;retainedMemoryStrength:number;}
export interface MemoryReconsolidationInput{dtMs:number;memory:UnifiedMemoryState;engram:DistributedEngramState;retrievalCue:number;predictionError:number;sleepConsolidation:number;interference:number;salience:number;}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class MemoryReconsolidationForgettingEngine{
 private timeMs=0; private retained=0;
 public step(i:MemoryReconsolidationInput):MemoryReconsolidationState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  this.timeMs+=i.dtMs;
  const cue=c(i.retrievalCue),pe=c(i.predictionError),inter=c(i.interference),sleep=c(i.sleepConsolidation),sal=c(i.salience);
  const destabil=c(cue*(.55+pe*.45)*(1-.35*sleep));
  const recon=c(.45*destabil+.30*pe+.25*sleep);
  const forgetting=c(.55*inter+.25*(1-sal)+.20*pe*(1-sleep));
  const protection=c(.45*sleep+.35*sal+.20*i.engram.structuralStability);
  const resistance=c(.45*protection+.30*(1-inter)+.25*i.memory.unifiedMemoryStability);
  const updating=c(.50*destabil+.30*pe+.20*i.memory.encodingGain);
  const target=c(.65*i.memory.unifiedMemoryStability+.20*protection+.15*updating-forgetting*.35);
  this.retained=c(this.retained+(target-this.retained)*(1-Math.exp(-Math.max(.1,i.dtMs)/180)));
  return {timeMs:this.timeMs,retrievalDestabilization:destabil,reconsolidationDrive:recon,selectiveForgetting:forgetting,traceProtection:protection,interferenceResistance:resistance,memoryUpdating:updating,retainedMemoryStrength:this.retained};
 }
 public reset():void{this.timeMs=0;this.retained=0;}
}
