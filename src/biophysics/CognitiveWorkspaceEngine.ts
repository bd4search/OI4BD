/**
 * Phase 50: Attention and global cognitive workspace.
 * Selects and amplifies relevant content for broad downstream availability.
 */
export interface CognitiveWorkspaceState {
  sensoryPriority: number;
  internalPriority: number;
  saliencePriority: number;
  goalPriority: number;
  attentionSelection: number;
  recurrentAmplification: number;
  workspaceIgnition: number;
  broadcastAvailability: number;
  competitionSuppression: number;
}

export interface CognitiveWorkspaceInput {
  dtMs: number;
  visualDrive: number;
  auditoryDrive: number;
  somatosensoryDrive: number;
  olfactoryDrive: number;
  internalDrive: number;
  salienceDrive: number;
  goalStrength: number;
  attentionGain: number;
  thalamicRelay: number;
  arousal: number;
  recurrentCorticalDrive: number;
}

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(x:number,target:number,dt:number,tau=70)=>x+(target-x)*(1-Math.exp(-dt/tau));

export class CognitiveWorkspaceEngine {
  private state: CognitiveWorkspaceState = {
    sensoryPriority:0, internalPriority:0, saliencePriority:0,
    goalPriority:0, attentionSelection:0, recurrentAmplification:0,
    workspaceIgnition:0, broadcastAvailability:0, competitionSuppression:0,
  };

  public step(input: CognitiveWorkspaceInput): CognitiveWorkspaceState {
    const dt=Math.max(0.1,input.dtMs);
    const sensory=clamp((input.visualDrive+input.auditoryDrive+input.somatosensoryDrive+input.olfactoryDrive)/4);
    const internal=clamp(input.internalDrive);
    const salience=clamp(input.salienceDrive);
    const goal=clamp(input.goalStrength);
    const attention=clamp(input.attentionGain);
    const target=clamp(0.28*sensory+0.22*internal+0.22*salience+0.28*goal);
    const gate=clamp(attention*input.thalamicRelay*(0.45+0.55*input.arousal));
    this.state.sensoryPriority=smooth(this.state.sensoryPriority,sensory,dt);
    this.state.internalPriority=smooth(this.state.internalPriority,internal,dt);
    this.state.saliencePriority=smooth(this.state.saliencePriority,salience,dt);
    this.state.goalPriority=smooth(this.state.goalPriority,goal,dt);
    this.state.attentionSelection=smooth(this.state.attentionSelection,clamp(target*0.65+attention*0.35),dt);
    this.state.competitionSuppression=smooth(this.state.competitionSuppression,clamp(this.state.attentionSelection*(0.55+0.45*goal)),dt);
    const recurrentTarget=clamp(input.recurrentCorticalDrive*0.45+this.state.attentionSelection*0.35+gate*0.20);
    this.state.recurrentAmplification=smooth(this.state.recurrentAmplification,recurrentTarget,dt);
    const ignitionTarget=clamp(Math.max(0,target-0.42)*1.7)*gate;
    this.state.workspaceIgnition=smooth(this.state.workspaceIgnition,ignitionTarget,dt);
    this.state.broadcastAvailability=smooth(this.state.broadcastAvailability,clamp(this.state.workspaceIgnition*0.55+this.state.recurrentAmplification*0.25+gate*0.20),dt);
    return this.getState();
  }

  public getState(): CognitiveWorkspaceState { return {...this.state}; }
  public reset(): void {
    Object.keys(this.state).forEach((key)=>{(this.state as unknown as Record<string,number>)[key]=0;});
  }
}
