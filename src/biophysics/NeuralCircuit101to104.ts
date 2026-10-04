import { NeuralCircuit97to100, type OrganicBrain97to100State, type OrganicBrain97to100Input } from './NeuralCircuit97to100';
import { NeuronPopulationEngine, type NeuronPopulationState } from './NeuronPopulationEngine';
import { AstrocytePopulationEngine, type AstrocytePopulationState } from './AstrocytePopulationEngine';
import { GlialMyelinPopulationEngine, type GlialMyelinPopulationState } from './GlialMyelinPopulationEngine';
import { MicrogliaPopulationEngine, type MicrogliaPopulationState } from './MicrogliaPopulationEngine';
import { CellularPopulationIntegrationEngine, type CellularPopulationIntegrationState } from './CellularPopulationIntegrationEngine';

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
  private neurons=new NeuronPopulationEngine();
  private astrocytes=new AstrocytePopulationEngine();
  private oligodendrocytes=new GlialMyelinPopulationEngine();
  private microglia=new MicrogliaPopulationEngine();
  private integration=new CellularPopulationIntegrationEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain101to104Input={}):OrganicBrain101to104State{
    const base=super.step(dt,externalInjections,input);
    const network=c(base.largeScaleNetworkCoupling.networkIntegration);
    const reserve=c(base.wholeSystemHomeostasis.homeostaticReserve);
    const activity=c(input.neuronalDrive ?? base.unifiedOrganicBrainRuntime.corticalDrive);
    const neuron=this.neurons.step({dtMs:dt,excitatoryDrive:activity,inhibitoryDrive:c(base.globalCognitive.cognitiveIntegration*0.35),metabolicSupport:reserve});
    const astro=this.astrocytes.step({
      dtMs:dt,neuronalActivity:neuron.populationActivity,
      glutamateLoad:Math.max(0,neuron.populationActivity*0.12),
      metabolicDemand:c(input.glialMetabolicDemand ?? (1-reserve))
    });
    const oligo=this.oligodendrocytes.step({
      dtMs:dt,axonalActivity:c(input.axonalActivity ?? neuron.populationActivity),
      metabolicReserve:reserve,repairSignal:c(input.repairSignal ?? base.wholeSystemHomeostasis.recoveryCapacity)
    });
    const micro=this.microglia.step({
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

  public reset():void{super.reset();this.neurons.reset();this.astrocytes.reset();this.oligodendrocytes.reset();this.microglia.reset();this.integration.reset();}
  public getNeuronPopulation():NeuronPopulationEngine{return this.neurons;}
  public getAstrocytePopulation():AstrocytePopulationEngine{return this.astrocytes;}
  public getOligodendrocytePopulation():GlialMyelinPopulationEngine{return this.oligodendrocytes;}
  public getMicrogliaPopulation():MicrogliaPopulationEngine{return this.microglia;}
  public getCellularPopulationIntegration():CellularPopulationIntegrationEngine{return this.integration;}
}
