import { NeuralCircuit82to84, type Circuit82to84State, type WholeSystem82to84Input } from './NeuralCircuit82to84';
import { MolecularSignalTransductionEngine, type MolecularSignalTransductionInput, type MolecularSignalTransductionState } from './MolecularSignalTransductionEngine';
import { CellularHomeostasisRefinementEngine, type CellularHomeostasisRefinementInput, type CellularHomeostasisRefinementState } from './CellularHomeostasisRefinementEngine';
import { GliaImmuneMyelinPlasticityEngine, type GliaImmuneMyelinPlasticityInput, type GliaImmuneMyelinPlasticityState } from './GliaImmuneMyelinPlasticityEngine';
import { BiologicalVariabilityResilienceEngine, type BiologicalVariabilityResilienceInput, type BiologicalVariabilityResilienceState } from './BiologicalVariabilityResilienceEngine';

export interface Refinement85to96Input extends WholeSystem82to84Input{
 molecular?:Partial<Omit<MolecularSignalTransductionInput,'dtMs'>>;
 cellular?:Partial<Omit<CellularHomeostasisRefinementInput,'dtMs'>>;
 glia?:Partial<Omit<GliaImmuneMyelinPlasticityInput,'dtMs'>>;
 variability?:Partial<Omit<BiologicalVariabilityResilienceInput,'dtMs'>>;
}
export interface Circuit85to96State extends Circuit82to84State{
 molecularSignalTransduction:MolecularSignalTransductionState;
 cellularHomeostasisRefinement:CellularHomeostasisRefinementState;
 gliaImmuneMyelinPlasticity:GliaImmuneMyelinPlasticityState;
 biologicalVariabilityResilience:BiologicalVariabilityResilienceState;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export class NeuralCircuit85to96 extends NeuralCircuit82to84{
 private molecular=new MolecularSignalTransductionEngine();
 private cellular=new CellularHomeostasisRefinementEngine();
 private glia=new GliaImmuneMyelinPlasticityEngine();
 private variability=new BiologicalVariabilityResilienceEngine();
 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:Refinement85to96Input={}):Circuit85to96State{
  const base=super.step(dt,externalInjections,input);
  const home=base.brainBodyHomeostasis;
  const whole=base.wholeSystemHomeostasis;
  const closed=base.wholeBrainClosedLoop;
  const molecular=this.molecular.step({
   dtMs:dt,
   calciumDrive:c(.55*whole.metabolicStability+.45*closed.closedLoopGain),
   receptorDrive:c(.45*base.workingMemoryDynamics.workingMemoryStability+.30*base.globalBrainStateTransition.globalStateGain+.25*base.largeScaleNetworkCoupling.networkIntegration),
   plasticitySignal:c(.45*base.reinforcementLearning.reinforcementGain+.30*base.forgettingReconsolidation.memoryStability+.25*base.predictiveProcessing.learningDrive),
   learningDrive:c(base.predictiveProcessing.learningDrive),
   metabolicReserve:c(whole.homeostaticReserve),
   ...input.molecular
  });
  const cellular=this.cellular.step({
   dtMs:dt,
   energyBalance:c(base.cellularEnergy.supplyDemandBalance),
   metabolicStress:c(base.metabolicStress.metabolicStress),
   membraneStability:c(whole.energyStability),
   networkActivity:c(base.largeScaleNetworkCoupling.networkIntegration),
   calciumLoad:c(molecular.intracellularCa),
   ...input.cellular
  });
  const glia=this.glia.step({
   dtMs:dt,
   networkActivity:c(base.largeScaleNetworkCoupling.globalCommunication),
   synapticStability:c(base.forgettingReconsolidation.memoryStability),
   metabolicStress:c(base.metabolicStress.metabolicStress),
   recoveryCapacity:c(whole.recoveryCapacity),
   sleepDrive:c(base.globalBrainStateTransition.sleepDrive),
   ...input.glia
  });
  const variability=this.variability.step({
   dtMs:dt,
   globalStateGain:c(base.globalBrainStateTransition.globalStateGain),
   networkIntegration:c(base.largeScaleNetworkCoupling.networkIntegration),
   metabolicStress:c(base.metabolicStress.metabolicStress),
   homeostaticReserve:c(whole.homeostaticReserve),
   predictionError:c(base.predictiveProcessing.globalPredictionError),
   ...input.variability
  });
  return {...base,molecularSignalTransduction:molecular,cellularHomeostasisRefinement:cellular,gliaImmuneMyelinPlasticity:glia,biologicalVariabilityResilience:variability};
 }
 public reset():void{super.reset();this.molecular.reset();this.cellular.reset();this.glia.reset();this.variability.reset();}
 public getMolecularSignalTransduction():MolecularSignalTransductionEngine{return this.molecular;}
 public getCellularHomeostasisRefinement():CellularHomeostasisRefinementEngine{return this.cellular;}
 public getGliaImmuneMyelinPlasticity():GliaImmuneMyelinPlasticityEngine{return this.glia;}
 public getBiologicalVariabilityResilience():BiologicalVariabilityResilienceEngine{return this.variability;}
}
