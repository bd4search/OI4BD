export interface UnifiedOrganicBrainRuntimeInput {
  dtMs:number;
  corticalIntegration:number;
  molecularPlasticity:number;
  cellularHomeostasis:number;
  glialSupport:number;
  variabilityRobustness:number;
  hippocampalActivity:number;
  amygdalaSalience:number;
  actionSelection:number;
  cerebellarCorrection:number;
  hypothalamicHomeostasis:number;
  neurovascularSupport:number;
  sleeping:number;
}

export interface UnifiedOrganicBrainRuntimeState {
  masterTimeMs:number;
  corticalDrive:number;
  memoryDrive:number;
  affectiveDrive:number;
  motorDrive:number;
  homeostaticDrive:number;
  metabolicSupport:number;
  crossScaleCoherence:number;
  liveIntegrationGain:number;
  biologicalContinuity:number;
}

const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=180)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));

export class UnifiedOrganicBrainRuntimeEngine {
  private state:UnifiedOrganicBrainRuntimeState={
    masterTimeMs:0,corticalDrive:0,memoryDrive:0,affectiveDrive:0,motorDrive:0,
    homeostaticDrive:0,metabolicSupport:0,crossScaleCoherence:0,
    liveIntegrationGain:0,biologicalContinuity:0
  };

  public step(i:UnifiedOrganicBrainRuntimeInput):UnifiedOrganicBrainRuntimeState{
    const dt=Math.max(.1,i.dtMs);
    const cortical=c(i.corticalIntegration);
    const molecular=c(i.molecularPlasticity);
    const cellular=c(i.cellularHomeostasis);
    const glia=c(i.glialSupport);
    const variability=c(i.variabilityRobustness);
    const hippocampus=c(i.hippocampalActivity);
    const affect=c(i.amygdalaSalience);
    const motor=c(i.actionSelection);
    const cerebellar=c(i.cerebellarCorrection);
    const homeo=c(i.hypothalamicHomeostasis);
    const vascular=c(i.neurovascularSupport);
    const sleep=c(i.sleeping);

    const corticalDrive=c(.55*cortical+.25*molecular+.20*(1-sleep));
    const memoryDrive=c(.45*hippocampus+.25*molecular+.20*cortical+.10*(1-sleep));
    const affectiveDrive=c(.50*affect+.25*homeo+.15*cortical+.10*(1-sleep));
    const motorDrive=c(.45*motor+.30*cerebellar+.15*cortical+.10*(1-sleep));
    const homeostaticDrive=c(.45*homeo+.25*cellular+.20*vascular+.10*glia);
    const metabolicSupport=c(.35*cellular+.30*vascular+.20*glia+.15*(1-sleep));
    const coherence=c(
      .20*cortical+.15*molecular+.15*cellular+.15*glia+
      .10*variability+.10*hippocampus+.05*affect+.05*motor+.05*homeo
    );
    const integration=c(
      .18*corticalDrive+.16*memoryDrive+.14*affectiveDrive+.14*motorDrive+
      .16*homeostaticDrive+.12*metabolicSupport+.10*coherence
    );
    const continuity=c(.45*coherence+.30*integration+.15*variability+.10*(1-sleep));

    this.state.masterTimeMs+=dt;
    const target={
      masterTimeMs:this.state.masterTimeMs,
      corticalDrive,memoryDrive,affectiveDrive,motorDrive,homeostaticDrive,
      metabolicSupport,crossScaleCoherence:coherence,liveIntegrationGain:integration,
      biologicalContinuity:continuity
    };
    for(const k of Object.keys(target) as (keyof UnifiedOrganicBrainRuntimeState)[]){
      if(k==='masterTimeMs') continue;
      this.state[k]=s(this.state[k],target[k],dt);
    }
    return this.getState();
  }

  public getState():UnifiedOrganicBrainRuntimeState{return {...this.state};}
  public reset():void{
    this.state={
      masterTimeMs:0,corticalDrive:0,memoryDrive:0,affectiveDrive:0,motorDrive:0,
      homeostaticDrive:0,metabolicSupport:0,crossScaleCoherence:0,
      liveIntegrationGain:0,biologicalContinuity:0
    };
  }
}
