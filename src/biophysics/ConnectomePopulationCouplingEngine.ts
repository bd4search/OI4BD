import type { DistributedConnectomeState } from './DistributedConnectomeEngine';
import type { CellularPopulationIntegrationState } from './CellularPopulationIntegrationEngine';
export interface ConnectomePopulationCouplingState{timeMs:number;cellularToConnectomeGain:number;connectomeToCellularGain:number;bidirectionalCoherence:number;homeostaticConstraint:number;distributedIntegration:number;}
export interface ConnectomePopulationCouplingInput{dtMs:number;connectome:DistributedConnectomeState;cellular:CellularPopulationIntegrationState;metabolicReserve:number;}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class ConnectomePopulationCouplingEngine{
 private timeMs=0;
 public step(i:ConnectomePopulationCouplingInput):ConnectomePopulationCouplingState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  this.timeMs+=i.dtMs;
  const a=c(i.cellular.cellularPopulationCoherence),b=c(i.connectome.networkIntegration),r=c(i.metabolicReserve);
  const forward=c(0.45*a+0.35*r+0.20*i.connectome.activeNodeFraction);
  const backward=c(0.50*b+0.30*r+0.20*i.cellular.populationHealth);
  const coherence=c(0.5*forward+0.5*backward);
  return {timeMs:this.timeMs,cellularToConnectomeGain:forward,connectomeToCellularGain:backward,bidirectionalCoherence:coherence,homeostaticConstraint:c(1-Math.abs(i.connectome.recurrentExcitation-i.connectome.recurrentInhibition)),distributedIntegration:c(0.45*coherence+0.30*b+0.25*a)};
 }
 public reset():void{this.timeMs=0;}
}
