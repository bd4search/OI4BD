import { NeuronPopulationState } from './NeuronPopulationEngine';
import { AstrocytePopulationState } from './AstrocytePopulationEngine';
import { GlialMyelinPopulationState } from './GlialMyelinPopulationEngine';
import { MicrogliaPopulationState } from './MicrogliaPopulationEngine';
import {checkpointTree,checkpointRange} from './checkpointValidation';

export interface CellularPopulationIntegrationInput {
  dtMs:number;
  neuron:NeuronPopulationState;
  astrocyte:AstrocytePopulationState;
  oligodendrocyte:GlialMyelinPopulationState;
  microglia:MicrogliaPopulationState;
  metabolicReserve:number;
  networkIntegration:number;
}
export interface CellularPopulationIntegrationState {
  timeMs:number;
  neuronDrive:number;
  glialSupport:number;
  myelinSupport:number;
  immuneSurveillance:number;
  extracellularHomeostasis:number;
  cellularPopulationCoherence:number;
  populationHealth:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class CellularPopulationIntegrationEngine {
  private timeMs=0;
  private state:CellularPopulationIntegrationState={
    timeMs:0,neuronDrive:0,glialSupport:0,myelinSupport:0,immuneSurveillance:0,
    extracellularHomeostasis:1,cellularPopulationCoherence:0,populationHealth:1
  };
  public step(input:CellularPopulationIntegrationInput):CellularPopulationIntegrationState{
    if(!Number.isFinite(input.dtMs)||input.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=input.dtMs;
    const neuronDrive=c(input.neuron.populationActivity);
    const glial=c(input.astrocyte.metabolicSupport);
    const myelin=c(input.oligodendrocyte.meanAxonalAtpSupport);
    const immune=c(input.microglia.surveillanceIntegrity);
    const kHome=c(1-Math.abs(input.astrocyte.meanExtracellularKMm-3.5)/3.5);
    const reserve=c(input.metabolicReserve);
    const network=c(input.networkIntegration);
    const coherence=c(0.24*neuronDrive+0.22*glial+0.18*myelin+0.16*immune+0.10*kHome+0.10*network);
    const health=c(0.28*reserve+0.22*glial+0.18*myelin+0.16*immune+0.16*kHome);
    this.state={timeMs:this.timeMs,neuronDrive,glialSupport:glial,myelinSupport:myelin,immuneSurveillance:immune,
      extracellularHomeostasis:kHome,cellularPopulationCoherence:coherence,populationHealth:health};
    return {...this.state};
  }
  public exportCheckpoint(){return {schema:'oi.cellular-population-integration.v1' as const,timeMs:this.timeMs,state:{...this.state}};}
  public validateCheckpoint(input:unknown):ReturnType<CellularPopulationIntegrationEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint()),{timeMs,...fractions}=cp.state;
    checkpointRange([cp.timeMs]);checkpointRange(Object.values(fractions),0,1);
    if(timeMs!==cp.timeMs)throw new Error('Inconsistent population integration clock');return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);this.timeMs=cp.timeMs;this.state=cp.state;
  }
  public reset():void{this.timeMs=0;this.state={timeMs:0,neuronDrive:0,glialSupport:0,myelinSupport:0,immuneSurveillance:0,extracellularHomeostasis:1,cellularPopulationCoherence:0,populationHealth:1};}
}
