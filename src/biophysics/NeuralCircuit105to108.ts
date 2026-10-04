import { NeuralCircuit101to104, type OrganicBrain101to104Input, type OrganicBrain101to104State } from './NeuralCircuit101to104';
import { DistributedConnectomeEngine, type DistributedConnectomeState } from './DistributedConnectomeEngine';
import { ConnectomePopulationCouplingEngine, type ConnectomePopulationCouplingState } from './ConnectomePopulationCouplingEngine';
export interface OrganicBrain105to108Input extends OrganicBrain101to104Input { connectomeDrive?:number; }
export interface OrganicBrain105to108State extends OrganicBrain101to104State { distributedConnectome:DistributedConnectomeState; connectomePopulationCoupling:ConnectomePopulationCouplingState; }
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class NeuralCircuit105to108 extends NeuralCircuit101to104{
 private distributedConnectomeEngine=new DistributedConnectomeEngine();
 private connectomeCouplingEngine=new ConnectomePopulationCouplingEngine();
 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain105to108Input={}):OrganicBrain105to108State{
  const base=super.step(dt,externalInjections,input);
  const connectome=this.distributedConnectomeEngine.step({
   dtMs:dt,externalDrive:c(input.connectomeDrive??base.neuronPopulation.populationActivity),
   metabolicSupport:c(base.cellularPopulationIntegration.populationHealth),
   myelinSupport:c(base.oligodendrocytePopulation.meanAxonalAtpSupport),
   populationActivity:c(base.neuronPopulation.populationActivity),
   networkTarget:c(base.largeScaleNetworkCoupling.networkIntegration)
  });
  const coupling=this.connectomeCouplingEngine.step({dtMs:dt,connectome,cellular:base.cellularPopulationIntegration,metabolicReserve:c(base.wholeSystemHomeostasis.homeostaticReserve)});
  return {...base,distributedConnectome:connectome,connectomePopulationCoupling:coupling};
 }
 public reset():void{super.reset();this.distributedConnectomeEngine.reset();this.connectomeCouplingEngine.reset();}
 public getDistributedConnectome():DistributedConnectomeEngine{return this.distributedConnectomeEngine;}
 public getConnectomePopulationCoupling():ConnectomePopulationCouplingEngine{return this.connectomeCouplingEngine;}
}
