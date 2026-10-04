import { NeuralCircuit173to176, type OrganicBrain173to176Input, type OrganicBrain173to176State } from './NeuralCircuit173to176';
import { ExecutiveControlEngine, type ExecutiveControlState } from './ExecutiveControlEngine';
import { PlanningSequencingEngine, type PlanningSequencingState } from './PlanningSequencingEngine';
import { TaskSwitchConflictEngine, type TaskSwitchConflictState } from './TaskSwitchConflictEngine';
import { ExecutiveIntegrationEngine, type ExecutiveIntegrationState } from './ExecutiveIntegrationEngine';

export interface OrganicBrain177to180Input extends OrganicBrain173to176Input {
  delayedReward?: number;
  executiveAttention?: number;
  taskDemand?: number;
}

export interface OrganicBrain177to180State extends OrganicBrain173to176State {
  executiveControl: ExecutiveControlState;
  planningSequencing: PlanningSequencingState;
  taskSwitchConflict: TaskSwitchConflictState;
  executiveIntegration: ExecutiveIntegrationState;
}

const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

export class NeuralCircuit177to180 extends NeuralCircuit173to176 {
  private executiveControlEngine=new ExecutiveControlEngine();
  private planningSequencingEngine=new PlanningSequencingEngine();
  private taskSwitchConflictEngine=new TaskSwitchConflictEngine();
  private executiveIntegrationEngine=new ExecutiveIntegrationEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain177to180Input={}):OrganicBrain177to180State{
    const base=super.step(dt,externalInjections,input);
    const goal=c(base.goalDecision?.goalUtility??base.actionPolicy.actionValue??.4);
    const urgency=c(base.actionPolicy.actionUrgency);
    const threat=c(base.amygdala?.salience??.2);
    const predictionError=c(base.predictiveProcessing.globalPredictionError);
    const workingMemory=c(base.workingMemoryDynamics.workingMemoryStability);
    const attention=c(input.executiveAttention??base.unifiedOrganicBrainRuntime.liveIntegrationGain);
    const novelty=c(base.episodicMemoryDynamics.noveltySignal);
    const taskDemand=c(input.taskDemand??(.45*urgency+.30*predictionError+.25*novelty));

    const control=this.executiveControlEngine.step({
      dtMs:dt,goalDrive:goal,actionUrgency:urgency,threat,predictionError,
      workingMemory,attention,taskDemand
    });

    const planning=this.planningSequencingEngine.step({
      dtMs:dt,goalMaintenance:control.goalMaintenance,workingMemory,
      predictionPrecision:c(1-predictionError),actionPolicy:c(base.actionPolicy.policySelection),
      predictionError,novelty,repetition:c(input.repetition??.35)
    });

    const switching=this.taskSwitchConflictEngine.step({
      dtMs:dt,executiveGain:control.executiveGain,taskDemand,predictionError,
      actionInhibition:c(base.actionPolicy.inhibitionDrive),goalDrive:goal,
      novelty,taskSetStability:control.taskSetStability
    });

    const integration=this.executiveIntegrationEngine.step({
      dtMs:dt,control,planning,switching,
      delayedReward:c(input.delayedReward??input.rewardSignal??base.actionPolicy.actionValue??.4),
      workingMemory
    });

    return {...base,executiveControl:control,planningSequencing:planning,taskSwitchConflict:switching,executiveIntegration:integration};
  }

  public reset(){
    super.reset();
    this.executiveControlEngine.reset();
    this.planningSequencingEngine.reset();
    this.taskSwitchConflictEngine.reset();
    this.executiveIntegrationEngine.reset();
  }
}
