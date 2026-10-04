/**
 * Phase 51: Global brain-state / conscious-access integration.
 * This is a neural access-state model, not a claim to reproduce subjective experience.
 */
export interface GlobalCognitiveState {
  arousalAvailability: number;
  recurrentIntegration: number;
  longRangeCoherence: number;
  consciousAccess: number;
  globalBroadcast: number;
  cognitiveIntegration: number;
  memoryAccess: number;
  actionReadiness: number;
  internalExternalBalance: number;
}

export interface GlobalCognitiveInput {
  dtMs: number;
  arousal: number;
  attentionSelection: number;
  workspaceIgnition: number;
  broadcastAvailability: number;
  recurrentAmplification: number;
  thalamicRelay: number;
  gammaPower: number;
  thetaPower: number;
  hippocampalMemoryDrive: number;
  prefrontalControl: number;
  interoceptiveSalience: number;
  motorSelection: number;
  internalDrive: number;
  externalDrive: number;
}

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(x:number,target:number,dt:number,tau=90)=>x+(target-x)*(1-Math.exp(-dt/tau));

export class GlobalCognitiveIntegrationEngine {
  private state: GlobalCognitiveState = {
    arousalAvailability:0, recurrentIntegration:0, longRangeCoherence:0,
    consciousAccess:0, globalBroadcast:0, cognitiveIntegration:0,
    memoryAccess:0, actionReadiness:0, internalExternalBalance:0.5,
  };

  public step(input: GlobalCognitiveInput): GlobalCognitiveState {
    const dt=Math.max(0.1,input.dtMs);
    const arousal=clamp(input.arousal);
    const recurrent=clamp(input.recurrentAmplification*0.55+input.workspaceIgnition*0.45);
    const coherence=clamp(0.45*input.gammaPower+0.20*input.thetaPower+0.20*input.thalamicRelay+0.15*recurrent);
    const access=clamp(input.workspaceIgnition*(0.35+0.35*input.attentionSelection+0.30*arousal)*clamp(0.5+0.5*recurrent));
    this.state.arousalAvailability=smooth(this.state.arousalAvailability,arousal,dt);
    this.state.recurrentIntegration=smooth(this.state.recurrentIntegration,recurrent,dt);
    this.state.longRangeCoherence=smooth(this.state.longRangeCoherence,coherence,dt);
    this.state.consciousAccess=smooth(this.state.consciousAccess,access,dt);
    this.state.globalBroadcast=smooth(this.state.globalBroadcast,clamp(0.6*input.broadcastAvailability+0.4*this.state.consciousAccess),dt);
    this.state.memoryAccess=smooth(this.state.memoryAccess,clamp(input.hippocampalMemoryDrive*(0.5+0.5*this.state.globalBroadcast)),dt);
    this.state.cognitiveIntegration=smooth(this.state.cognitiveIntegration,clamp(0.28*this.state.globalBroadcast+0.22*this.state.longRangeCoherence+0.18*input.prefrontalControl+0.17*input.interoceptiveSalience+0.15*this.state.memoryAccess),dt);
    this.state.actionReadiness=smooth(this.state.actionReadiness,clamp(0.55*input.motorSelection+0.25*input.prefrontalControl+0.20*this.state.globalBroadcast),dt);
    this.state.internalExternalBalance=smooth(this.state.internalExternalBalance,clamp(input.internalDrive/(input.internalDrive+input.externalDrive+1e-6)),dt);
    return this.getState();
  }

  public getState(): GlobalCognitiveState { return {...this.state}; }
  public reset(): void {
    this.state={
      arousalAvailability:0, recurrentIntegration:0, longRangeCoherence:0,
      consciousAccess:0, globalBroadcast:0, cognitiveIntegration:0,
      memoryAccess:0, actionReadiness:0, internalExternalBalance:0.5,
    };
  }
}
