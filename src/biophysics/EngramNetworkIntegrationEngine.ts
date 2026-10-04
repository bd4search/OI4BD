import type { DistributedConnectomeState } from './DistributedConnectomeEngine';
import type { DistributedEngramState } from './DistributedEngramEngine';
import type { EngramConsolidationState } from './EngramConsolidationEngine';
export interface EngramNetworkIntegrationState{timeMs:number;connectomeEngramCoupling:number;cellularEngramCoupling:number;memoryRecallGain:number;memoryStability:number;distributedCausalClosure:number;engramIntegration:number;}
export interface EngramNetworkIntegrationInput{dtMs:number;connectome:DistributedConnectomeState;engram:DistributedEngramState;consolidation:EngramConsolidationState;cellularHealth:number;}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class EngramNetworkIntegrationEngine{
 private timeMs=0;
 public step(i:EngramNetworkIntegrationInput):EngramNetworkIntegrationState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  this.timeMs+=i.dtMs;
  const coupling=c(0.40*i.connectome.networkIntegration+0.35*i.engram.engramCoherence+0.25*i.consolidation.consolidationGain);
  const cellular=c(0.45*i.cellularHealth+0.30*i.engram.structuralStability+0.25*i.engram.biochemicalPersistence);
  const recall=c(0.50*i.engram.distributedRecallPriming+0.30*i.consolidation.salientTraceProtection+0.20*i.consolidation.reconsolidationDrive);
  const stability=c(0.40*i.engram.structuralStability+0.30*i.engram.biochemicalPersistence+0.30*i.consolidation.consolidationGain);
  return {timeMs:this.timeMs,connectomeEngramCoupling:coupling,cellularEngramCoupling:cellular,memoryRecallGain:recall,memoryStability:stability,distributedCausalClosure:c(0.50*coupling+0.30*stability+0.20*i.connectome.causalClosure),engramIntegration:c(0.40*coupling+0.30*cellular+0.30*recall)};
 }
 public reset():void{this.timeMs=0;}
}
