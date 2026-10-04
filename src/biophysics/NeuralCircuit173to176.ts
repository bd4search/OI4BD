import { NeuralCircuit169to172, type OrganicBrain169to172Input, type OrganicBrain169to172State } from './NeuralCircuit169to172';
import { ActionPolicyEngine, type ActionPolicyState } from './ActionPolicyEngine';
import { MotorExecutionPredictionEngine, type MotorExecutionPredictionState } from './MotorExecutionPredictionEngine';
import { SensorimotorLearningEngine, type SensorimotorLearningState } from './SensorimotorLearningEngine';
import { EmbodiedActionLoopEngine, type EmbodiedActionLoopState } from './EmbodiedActionLoopEngine';

export interface OrganicBrain173to176Input extends OrganicBrain169to172Input { repetition?:number; rewardSignal?:number; }
export interface OrganicBrain173to176State extends OrganicBrain169to172State { actionPolicy:ActionPolicyState; motorExecutionPrediction:MotorExecutionPredictionState; sensorimotorLearning:SensorimotorLearningState; embodiedActionLoop:EmbodiedActionLoopState; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export class NeuralCircuit173to176 extends NeuralCircuit169to172{
 private actionPolicyEngine=new ActionPolicyEngine();
 private motorExecutionPredictionEngine=new MotorExecutionPredictionEngine();
 private sensorimotorLearningEngine=new SensorimotorLearningEngine();
 private embodiedActionLoopEngine=new EmbodiedActionLoopEngine();
 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain173to176Input={}):OrganicBrain173to176State{
  const base=super.step(dt,externalInjections,input);
  const goal=c(base.goalDecision?.goalUtility??base.goalDecision?.actionBias??.4);
  const salience=c(base.multisensoryWorldFusion.salienceMap);
  const pe=c(base.multisensoryWorldFusion.worldPredictionError);
  const curiosity=c(base.intrinsicCuriosity?.curiosityDrive??base.continuousWorldLoop.activeInferenceDrive??.3);
  const threat=c(base.amygdala?.salience??.2);
  const readiness=c(base.brainBodyClosedLoop.bodyResponse??.3);
  const reward=c(input.rewardSignal??base.goalDecision?.goalUtility??.4);
  const policy=this.actionPolicyEngine.step({dtMs:dt,goalDrive:goal,worldSalience:salience,predictionError:pe,curiosity,threat,motorReadiness:readiness,rewardSignal:reward});
  const motor=this.motorExecutionPredictionEngine.step({dtMs:dt,actionPolicy:policy.policySelection,motorCorrection:c(base.cerebellarMotor?.motorCorrection??.4),bodyResponse:c(base.brainBodyClosedLoop.bodyResponse??.3),worldActionImpact:c(base.continuousWorldLoop.actionImpact),bodyStability:c(base.organicBody.bodyStateStability)});
  const learning=this.sensorimotorLearningEngine.step({dtMs:dt,motor,actionPolicy:policy.policySelection,worldFeedback:c(base.continuousWorldLoop.environmentalFeedback),reward,predictionError:pe,repetition:c(input.repetition??.35)});
  const embodied=this.embodiedActionLoopEngine.step({dtMs:dt,policy,motor,learning,bodyStability:c(base.organicBody.bodyStateStability),worldStability:c(base.externalWorld.worldStability)});
  return {...base,actionPolicy:policy,motorExecutionPrediction:motor,sensorimotorLearning:learning,embodiedActionLoop:embodied};
 }
 public reset(){super.reset();this.actionPolicyEngine.reset();this.motorExecutionPredictionEngine.reset();this.sensorimotorLearningEngine.reset();this.embodiedActionLoopEngine.reset();}
}