import { NeuralCircuit97to100, type OrganicBrain97to100State, type OrganicBrain97to100Input } from './NeuralCircuit97to100';
import { NeuronPopulationEngine, type NeuronPopulationState } from './NeuronPopulationEngine';
import { AstrocytePopulationEngine, type AstrocytePopulationState } from './AstrocytePopulationEngine';
import { GlialMyelinPopulationEngine, type GlialMyelinPopulationState } from './GlialMyelinPopulationEngine';
import { MicrogliaPopulationEngine, type MicrogliaPopulationState } from './MicrogliaPopulationEngine';
import { CellularPopulationIntegrationEngine, type CellularPopulationIntegrationState } from './CellularPopulationIntegrationEngine';
import {checkpointTree} from './checkpointValidation';

export interface OrganicBrain101to104Input extends OrganicBrain97to100Input {
  neuronalDrive?:number;
  glialMetabolicDemand?:number;
  axonalActivity?:number;
  repairSignal?:number;
  debrisLoad?:number;
  inflammation?:number;
}
export interface OrganicBrain101to104State extends OrganicBrain97to100State {
  neuronPopulation:NeuronPopulationState;
  astrocytePopulation:AstrocytePopulationState;
  oligodendrocytePopulation:GlialMyelinPopulationState;
  microgliaPopulation:MicrogliaPopulationState;
  cellularPopulationIntegration:CellularPopulationIntegrationState;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class NeuralCircuit101to104 extends NeuralCircuit97to100 {
  private neuronPopulationEngine=new NeuronPopulationEngine();
  private astrocytes=new AstrocytePopulationEngine();
  private oligodendrocytePopulationEngine=new GlialMyelinPopulationEngine();
  private microgliaPopulationEngine=new MicrogliaPopulationEngine();
  private integration=new CellularPopulationIntegrationEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain101to104Input={}):OrganicBrain101to104State{
    const base=super.step(dt,externalInjections,input);
    const network=c(base.largeScaleNetworkCoupling.networkIntegration);
    const reserve=c(base.wholeSystemHomeostasis.homeostaticReserve);
    const activity=c(input.neuronalDrive ?? base.unifiedOrganicBrainRuntime.corticalDrive);
    const neuron=this.neuronPopulationEngine.step({dtMs:dt,excitatoryDrive:activity,inhibitoryDrive:c(base.globalCognitive.cognitiveIntegration*0.35),metabolicSupport:reserve});
    const astro=this.astrocytes.step({
      dtMs:dt,neuronalActivity:neuron.populationActivity,
      glutamateLoad:Math.max(0,neuron.populationActivity*0.12),
      metabolicDemand:c(input.glialMetabolicDemand ?? (1-reserve))
    });
    const oligo=this.oligodendrocytePopulationEngine.step({
      dtMs:dt,axonalActivity:c(input.axonalActivity ?? neuron.populationActivity),
      metabolicReserve:reserve,repairSignal:c(input.repairSignal ?? base.wholeSystemHomeostasis.recoveryCapacity)
    });
    const micro=this.microgliaPopulationEngine.step({
      currentTimeMs:base.timeMs,dtMs:dt,
      synapticActivity:neuron.populationActivity,
      debrisLoad:Math.max(0,input.debrisLoad ?? neuron.spikeFraction*0.08),
      inflammation:c(input.inflammation ?? base.metabolicStress.metabolicStress)
    });
    const integration=this.integration.step({
      dtMs:dt,neuron,astrocyte:astro,oligodendrocyte:oligo,microglia:micro,
      metabolicReserve:reserve,networkIntegration:network
    });
    return {...base,neuronPopulation:neuron,astrocytePopulation:astro,oligodendrocytePopulation:oligo,microgliaPopulation:micro,cellularPopulationIntegration:integration};
  }

  public exportCellularPopulationCheckpoint(){return {schema:'oi.circuit-cellular-populations.v1' as const,
    scope:'same-anchor-phase101-to104-population-owners-not-whole-circuit' as const,wholeCircuitContinuation:false as const,
    anchorTimeMs:this.getOwnedClockReadout().circuitTimeMs,neurons:this.neuronPopulationEngine.exportCheckpoint(),
    astrocytes:this.astrocytes.exportCheckpoint(),myelin:this.oligodendrocytePopulationEngine.exportCheckpoint(),
    microglia:this.microgliaPopulationEngine.exportCheckpoint(),integration:this.integration.exportCheckpoint()};}
  public validateCellularPopulationCheckpoint(input:unknown):ReturnType<NeuralCircuit101to104['exportCellularPopulationCheckpoint']>{
    const raw=input as ReturnType<NeuralCircuit101to104['exportCellularPopulationCheckpoint']>;
    if(!raw||raw.wholeCircuitContinuation!==false||!Number.isFinite(raw.anchorTimeMs)||raw.anchorTimeMs<0||
      Math.abs(raw.anchorTimeMs-this.getOwnedClockReadout().circuitTimeMs)>1e-6)
      throw new Error('Invalid cellular population anchor/scope');
    const cp=checkpointTree(raw,{...this.exportCellularPopulationCheckpoint(),
      neurons:this.neuronPopulationEngine.validateCheckpoint(raw.neurons),astrocytes:this.astrocytes.validateCheckpoint(raw.astrocytes),
      myelin:this.oligodendrocytePopulationEngine.validateCheckpoint(raw.myelin),microglia:this.microgliaPopulationEngine.validateCheckpoint(raw.microglia),
      integration:this.integration.validateCheckpoint(raw.integration)});
    if([cp.neurons.timeMs,cp.astrocytes.timeMs,cp.myelin.timeMs,cp.microglia.timeMs,cp.integration.timeMs].some(t=>Math.abs(t-cp.anchorTimeMs)>1e-6)||
      cp.microglia.cells.some(row=>row.checkpoint.trackedSynapses.some(record=>record.lastActiveTimeMs>cp.anchorTimeMs+1e-6)))
      throw new Error('Population clock or microglial activity ahead of circuit anchor');
    return cp;
  }
  public importCellularPopulationCheckpoint(input:unknown):void{
    const cp=this.validateCellularPopulationCheckpoint(input);
    this.neuronPopulationEngine.importCheckpoint(cp.neurons);this.astrocytes.importCheckpoint(cp.astrocytes);
    this.oligodendrocytePopulationEngine.importCheckpoint(cp.myelin);this.microgliaPopulationEngine.importCheckpoint(cp.microglia);
    this.integration.importCheckpoint(cp.integration);
  }
  public reset():void{super.reset();this.neuronPopulationEngine.reset();this.astrocytes.reset();this.oligodendrocytePopulationEngine.reset();this.microgliaPopulationEngine.reset();this.integration.reset();}
  public getNeuronPopulation():NeuronPopulationEngine{return this.neuronPopulationEngine;}
  public getAstrocytePopulation():AstrocytePopulationEngine{return this.astrocytes;}
  public getOligodendrocytePopulation():GlialMyelinPopulationEngine{return this.oligodendrocytePopulationEngine;}
  public getMicrogliaPopulation():MicrogliaPopulationEngine{return this.microgliaPopulationEngine;}
  public getCellularPopulationIntegration():CellularPopulationIntegrationEngine{return this.integration;}
}
