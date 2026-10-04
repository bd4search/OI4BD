import { NeuralCircuit181to184, type OrganicBrain181to184Input, type OrganicBrain181to184State } from './NeuralCircuit181to184';
import { InternalSelfStateEngine, type InternalSelfState } from './InternalSelfStateEngine';
import { SelfCapabilityAgencyEngine, type SelfCapabilityAgencyState } from './SelfCapabilityAgencyEngine';
import { SelfPredictionDistinctionEngine, type SelfPredictionDistinctionState } from './SelfPredictionDistinctionEngine';
import { SelfModelIntegrationEngine, type SelfModelIntegrationState } from './SelfModelIntegrationEngine';

export interface OrganicBrain185to188Input extends OrganicBrain181to184Input { selfModelAttention?:number; selfPredictionFeedback?:number; }
export interface OrganicBrain185to188State extends OrganicBrain181to184State { internalSelfState:InternalSelfState; selfCapabilityAgency:SelfCapabilityAgencyState; selfPredictionDistinction:SelfPredictionDistinctionState; selfModelIntegration:SelfModelIntegrationState; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

export class NeuralCircuit185to188 extends NeuralCircuit181to184{
 private internalSelfStateEngine=new InternalSelfStateEngine();
 private selfCapabilityAgencyEngine=new SelfCapabilityAgencyEngine();
 private selfPredictionDistinctionEngine=new SelfPredictionDistinctionEngine();
 private selfModelIntegrationEngine=new SelfModelIntegrationEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain185to188Input={}):OrganicBrain185to188State{
  const base=super.step(dt,externalInjections,input);
  const meta=c(base.metacognitiveIntegration.selfAssessment);
  const metaStability=c(base.metacognitiveIntegration.metacognitiveStability);
  const bodyStability=c(base.organicBody.bodyStateStability);
  const bodyHomeostasis=c(1-(base.organicBody.bodyHomeostaticError??0));
  const affective=c(base.unifiedOrganicBrainRuntime.affectiveDrive);
  const actionConfidence=c(base.actionPolicy.actionConfidence);
  const memoryStability=c(base.unifiedMemory.unifiedMemoryStability);
  const predictionError=c(base.predictiveProcessing.globalPredictionError);

  const internal=this.internalSelfStateEngine.step({
   dtMs:dt,metacognitiveSelfAssessment:meta,metacognitiveStability:metaStability,
   bodyStability,bodyHomeostasis,affectiveDrive:affective,
   actionConfidence,memoryStability,predictionError
  });

  const executive=c(base.executiveIntegration.executiveStability);
  const motorPrediction=c(base.motorExecutionPrediction.executionPrecision);
  const actionOutcome=c(base.sensorimotorLearning.actionOutcomeLearning);
  const planning=c(base.executiveIntegration.planningControl);
  const capability=this.selfCapabilityAgencyEngine.step({
   dtMs:dt,executiveControl:c(base.executiveIntegration.executiveLoopIntegrity),
   executiveStability:executive,actionConfidence,policyStability:c(base.actionPolicy.policyStability),
   motorPrediction,actionOutcome,planningControl:planning,predictionError,bodyStability
  });

  const worldStability=c(base.embodiedWorldIntegration.organismWorldStability);
  const worldPredictionError=c(base.multisensoryWorldFusion.worldPredictionError);
  const bodyResponse=c(base.brainBodyClosedLoop.bodyResponse);
  const actionImpact=c(base.continuousWorldLoop.actionImpact);
  const distinction=this.selfPredictionDistinctionEngine.step({
   dtMs:dt,selfRepresentation:internal.selfStateRepresentation,
   agencyEstimate:capability.agencyEstimate,actionOwnership:capability.actionOwnership,
   worldStability,worldPredictionError,bodyResponse,actionImpact,predictionError,
   capabilityEstimate:capability.capabilityEstimate,selfPredictionFeedback:c(input.selfPredictionFeedback??0)
  });

  const attention=c(input.selfModelAttention??base.unifiedOrganicBrainRuntime.liveIntegrationGain);
  const integration=this.selfModelIntegrationEngine.step({
   dtMs:dt,internal,capability,distinction,
   metacognitiveStability:metaStability,attention,selfModelFeedback:c(input.selfPredictionFeedback??0)
  });

  return {...base,internalSelfState:internal,selfCapabilityAgency:capability,selfPredictionDistinction:distinction,selfModelIntegration:integration};
 }

 public reset(){
  super.reset();
  this.internalSelfStateEngine.reset();
  this.selfCapabilityAgencyEngine.reset();
  this.selfPredictionDistinctionEngine.reset();
  this.selfModelIntegrationEngine.reset();
 }
}
