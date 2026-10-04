/**
 * Phase 49: Default-mode / internal cognition state.
 * Reduced-order population dynamics for internally directed cognition.
 */
export interface DefaultModeState {
  medialPrefrontalSelfModel: number;
  posteriorCingulateIntegration: number;
  medialTemporalMemoryCoupling: number;
  internalSimulation: number;
  autobiographicalContext: number;
  futureProspection: number;
  socialCognitionContext: number;
  externalDisengagement: number;
}

export interface DefaultModeInput {
  dtMs: number;
  hippocampalMemoryDrive: number;
  recurrentCorticalDrive: number;
  sensoryLoad: number;
  attentionExternal: number;
  selfRelevance: number;
  memoryRetrieval: number;
  prospectionDemand: number;
  socialContext: number;
  arousal: number;
}

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(x:number,target:number,dt:number,tau=120)=>x+(target-x)*(1-Math.exp(-dt/tau));

export class DefaultModeCognitionEngine {
  private state: DefaultModeState = {
    medialPrefrontalSelfModel:0, posteriorCingulateIntegration:0,
    medialTemporalMemoryCoupling:0, internalSimulation:0,
    autobiographicalContext:0, futureProspection:0,
    socialCognitionContext:0, externalDisengagement:0,
  };

  public step(input: DefaultModeInput): DefaultModeState {
    const dt=Math.max(0.1,input.dtMs);
    const externalSuppression=clamp(1-input.sensoryLoad*0.65-input.attentionExternal*0.55);
    const internalDemand=clamp((input.selfRelevance+input.memoryRetrieval+input.prospectionDemand+input.socialContext)/4);
    const availability=clamp(input.arousal*(0.45+0.55*externalSuppression));
    this.state.medialTemporalMemoryCoupling=smooth(this.state.medialTemporalMemoryCoupling,clamp(input.hippocampalMemoryDrive*0.65+input.memoryRetrieval*0.35),dt);
    this.state.medialPrefrontalSelfModel=smooth(this.state.medialPrefrontalSelfModel,clamp(input.selfRelevance*0.55+this.state.medialTemporalMemoryCoupling*0.25+input.recurrentCorticalDrive*0.20),dt);
    this.state.posteriorCingulateIntegration=smooth(this.state.posteriorCingulateIntegration,clamp(this.state.medialTemporalMemoryCoupling*0.4+this.state.medialPrefrontalSelfModel*0.3+internalDemand*0.3),dt);
    this.state.autobiographicalContext=smooth(this.state.autobiographicalContext,clamp(this.state.medialTemporalMemoryCoupling*0.55+input.selfRelevance*0.45),dt);
    this.state.futureProspection=smooth(this.state.futureProspection,clamp(input.prospectionDemand*0.65+this.state.medialPrefrontalSelfModel*0.35),dt);
    this.state.socialCognitionContext=smooth(this.state.socialCognitionContext,clamp(input.socialContext*0.7+this.state.medialPrefrontalSelfModel*0.3),dt);
    this.state.internalSimulation=smooth(this.state.internalSimulation,clamp(internalDemand*0.45+this.state.posteriorCingulateIntegration*0.3+this.state.futureProspection*0.25)*availability,dt);
    this.state.externalDisengagement=smooth(this.state.externalDisengagement,clamp(externalSuppression*0.55+this.state.internalSimulation*0.45),dt);
    return this.getState();
  }

  public getState(): DefaultModeState { return {...this.state}; }
  public reset(): void {
    Object.keys(this.state).forEach((key)=>{(this.state as unknown as Record<string,number>)[key]=0;});
  }
}
