import {
  NeuralCircuit85to96,
  type Circuit85to96State,
  type Refinement85to96Input,
} from './NeuralCircuit85to96';
import {
  UnifiedOrganicBrainRuntimeEngine,
  type UnifiedOrganicBrainRuntimeInput,
  type UnifiedOrganicBrainRuntimeState,
} from './UnifiedOrganicBrainRuntimeEngine';
import {
  CrossScaleCausalCouplingEngine,
  type CrossScaleCausalCouplingInput,
  type CrossScaleCausalCouplingState,
} from './CrossScaleCausalCouplingEngine';
import {
  BiologicalStateContinuityEngine,
  type BiologicalStateContinuityInput,
  type BiologicalStateContinuityState,
} from './BiologicalStateContinuityEngine';
import {
  OrganicBrainArchitectureValidationEngine,
  type OrganicBrainArchitectureValidationInput,
  type OrganicBrainArchitectureValidationState,
} from './OrganicBrainArchitectureValidationEngine';

export interface OrganicBrain97to100Input extends Refinement85to96Input {
  hippocampalActivity?:number;
  amygdalaSalience?:number;
  actionSelection?:number;
  cerebellarCorrection?:number;
  hypothalamicHomeostasis?:number;
  neurovascularSupport?:number;
  sleeping?:number;
  resetIntegrity?:number;
}

export interface OrganicBrain97to100State extends Circuit85to96State {
  unifiedOrganicBrainRuntime:UnifiedOrganicBrainRuntimeState;
  crossScaleCausalCoupling:CrossScaleCausalCouplingState;
  biologicalStateContinuity:BiologicalStateContinuityState;
  organicBrainArchitectureValidation:OrganicBrainArchitectureValidationState;
}

const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));

export class NeuralCircuit97to100 extends NeuralCircuit85to96 {
  private runtime=new UnifiedOrganicBrainRuntimeEngine();
  private causalCoupling=new CrossScaleCausalCouplingEngine();
  private continuity=new BiologicalStateContinuityEngine();
  private validation=new OrganicBrainArchitectureValidationEngine();

  public step(
    dt:number,
    externalInjections:Map<string,number>=new Map(),
    input:OrganicBrain97to100Input={}
  ):OrganicBrain97to100State {
    const base=super.step(dt,externalInjections,input);

    const molecular=c(base.molecularSignalTransduction.molecularMemoryTrace);
    const cellular=c(base.cellularHomeostasisRefinement.membraneIntegrity);
    const glia=c(base.gliaImmuneMyelinPlasticity.gliaHomeostasis);
    const variability=c(base.biologicalVariabilityResilience.robustness);
    const network=c(base.largeScaleNetworkCoupling.networkIntegration);
    const cognition=c(base.globalCognitive.globalIntegration);
    const learning=c(base.predictiveProcessing.learningDrive);
    const memory=c(base.forgettingReconsolidation.memoryStability);
    const reserve=c(base.wholeSystemHomeostasis.homeostaticReserve);

    const runtimeInput:UnifiedOrganicBrainRuntimeInput={
      dtMs:dt,
      corticalIntegration:c(base.wholeBrainClosedLoop.integrationIntegrity),
      molecularPlasticity:molecular,
      cellularHomeostasis:cellular,
      glialSupport:glia,
      variabilityRobustness:variability,
      hippocampalActivity:c(input.hippocampalActivity ?? base.episodicMemory.episodicRecallStrength),
      amygdalaSalience:c(input.amygdalaSalience ?? base.amygdala.salienceArousal),
      actionSelection:c(input.actionSelection ?? base.goalDecision.actionSelection),
      cerebellarCorrection:c(input.cerebellarCorrection ?? base.cerebellarMotor.predictionErrorCorrection),
      hypothalamicHomeostasis:c(input.hypothalamicHomeostasis ?? base.brainBodyHomeostasis.homeostaticStability),
      neurovascularSupport:c(input.neurovascularSupport ?? base.neurovascularCoupling.neurovascularResponse),
      sleeping:c(input.sleeping ?? c(base.sleepCircadian.nremDrive+base.sleepCircadian.remDrive)),
    };
    const runtime=this.runtime.step(runtimeInput);

    const causalInput:CrossScaleCausalCouplingInput={
      dtMs:dt,
      molecularSignal:molecular,
      cellularIntegrity:cellular,
      glialHomeostasis:glia,
      networkIntegration:network,
      cognitiveIntegration:cognition,
      learningDrive:learning,
      memoryStability:memory,
      predictionError:c(base.predictiveProcessing.globalPredictionError),
      metabolicReserve:reserve,
    };
    const causal=this.causalCoupling.step(causalInput);

    const continuityInput:BiologicalStateContinuityInput={
      dtMs:dt,
      runtimeContinuity:runtime.biologicalContinuity,
      homeostaticReserve:reserve,
      recoveryCapacity:c(base.wholeSystemHomeostasis.recoveryCapacity),
      memoryStability:memory,
      workingMemoryStability:c(base.workingMemoryDynamics.workingMemoryStability),
      globalStateGain:c(base.globalBrainStateTransition.globalStateGain),
      sleepDrive:c(base.globalBrainStateTransition.sleepDrive),
      metabolicReserve:c(base.metabolicStress.metabolicReserve),
    };
    const continuity=this.continuity.step(continuityInput);

    const validationInput:OrganicBrainArchitectureValidationInput={
      dtMs:dt,
      runtimeIntegration:runtime.liveIntegrationGain,
      crossScaleCoherence:causal.causalCoherence,
      continuityIntegrity:continuity.continuityIntegrity,
      closedLoopIntegrity:c(base.wholeBrainClosedLoop.integrationIntegrity),
      homeostaticReserve:reserve,
      molecularIntegrity:molecular,
      cellularIntegrity:cellular,
      glialIntegrity:glia,
      variabilityRobustness:variability,
      resetIntegrity:c(input.resetIntegrity ?? 1),
    };
    const validation=this.validation.step(validationInput);

    return {
      ...base,
      unifiedOrganicBrainRuntime:runtime,
      crossScaleCausalCoupling:causal,
      biologicalStateContinuity:continuity,
      organicBrainArchitectureValidation:validation,
    };
  }

  public reset():void{
    super.reset();
    this.runtime.reset();
    this.causalCoupling.reset();
    this.continuity.reset();
    this.validation.reset();
  }

  public getUnifiedOrganicBrainRuntime():UnifiedOrganicBrainRuntimeEngine{return this.runtime;}
  public getCrossScaleCausalCoupling():CrossScaleCausalCouplingEngine{return this.causalCoupling;}
  public getBiologicalStateContinuity():BiologicalStateContinuityEngine{return this.continuity;}
  public getOrganicBrainArchitectureValidation():OrganicBrainArchitectureValidationEngine{return this.validation;}
}
