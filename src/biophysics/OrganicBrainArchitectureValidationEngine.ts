export interface OrganicBrainArchitectureValidationInput {
  dtMs:number;
  runtimeIntegration:number;
  crossScaleCoherence:number;
  continuityIntegrity:number;
  closedLoopIntegrity:number;
  homeostaticReserve:number;
  molecularIntegrity:number;
  cellularIntegrity:number;
  glialIntegrity:number;
  variabilityRobustness:number;
  resetIntegrity:number;
}

export interface OrganicBrainArchitectureValidationState {
  runtimeScore:number;
  crossScaleScore:number;
  continuityScore:number;
  homeostasisScore:number;
  molecularCellularScore:number;
  glialScore:number;
  resilienceScore:number;
  coverageScore:number;
  resetScore:number;
  overallIntegrationScore:number;
  validationPass:boolean;
}

const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=160)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));

export class OrganicBrainArchitectureValidationEngine {
  private state:OrganicBrainArchitectureValidationState={
    runtimeScore:0,crossScaleScore:0,continuityScore:0,homeostasisScore:0,
    molecularCellularScore:0,glialScore:0,resilienceScore:0,coverageScore:0,
    resetScore:0,overallIntegrationScore:0,validationPass:false
  };

  public step(i:OrganicBrainArchitectureValidationInput):OrganicBrainArchitectureValidationState{
    const dt=Math.max(.1,i.dtMs);
    const runtime=c(i.runtimeIntegration), cross=c(i.crossScaleCoherence),
      continuity=c(i.continuityIntegrity), loop=c(i.closedLoopIntegrity),
      homeo=c(i.homeostaticReserve), molecular=c(i.molecularIntegrity),
      cellular=c(i.cellularIntegrity), glia=c(i.glialIntegrity),
      resilience=c(i.variabilityRobustness), coverage=c(
        .25*runtime+.20*cross+.15*continuity+.15*loop+
        .10*molecular+.10*glia+.05*resilience
      );
    const molecularCellular=c(.55*molecular+.45*cellular);
    const overall=c(
      .16*runtime+.15*cross+.14*continuity+.12*loop+
      .12*homeo+.12*molecularCellular+.10*glia+.09*resilience
    );
    const target={
      runtimeScore:runtime,crossScaleScore:cross,continuityScore:continuity,
      homeostasisScore:homeo,molecularCellularScore:molecularCellular,
      glialScore:glia,resilienceScore:resilience,coverageScore:coverage,
      resetScore:c(i.resetIntegrity)
    };
    for(const k of Object.keys(target) as (keyof Omit<OrganicBrainArchitectureValidationState,'overallIntegrationScore'|'validationPass'>)[])
      this.state[k]=s(this.state[k],target[k],dt);
    this.state.overallIntegrationScore=s(this.state.overallIntegrationScore,overall,dt);
    this.state.validationPass=
      this.state.overallIntegrationScore>=.70 &&
      this.state.coverageScore>=.85 &&
      this.state.resetScore>=.95;
    return this.getState();
  }

  public getState():OrganicBrainArchitectureValidationState{return {...this.state};}
  public reset():void{
    this.state={
      runtimeScore:0,crossScaleScore:0,continuityScore:0,homeostasisScore:0,
      molecularCellularScore:0,glialScore:0,resilienceScore:0,coverageScore:0,
      resetScore:0,overallIntegrationScore:0,validationPass:false
    };
  }
}
