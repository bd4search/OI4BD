export interface CrossScaleCausalCouplingInput {
  dtMs:number;
  molecularSignal:number;
  cellularIntegrity:number;
  glialHomeostasis:number;
  networkIntegration:number;
  cognitiveIntegration:number;
  learningDrive:number;
  memoryStability:number;
  predictionError:number;
  metabolicReserve:number;
}

export interface CrossScaleCausalCouplingState {
  molecularToCellular:number;
  cellularToGlial:number;
  glialToNetwork:number;
  networkToCognition:number;
  cognitionToLearning:number;
  learningToMemory:number;
  memoryToState:number;
  metabolicConstraint:number;
  causalCoherence:number;
  crossScaleGain:number;
}

const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=220)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));

export class CrossScaleCausalCouplingEngine {
  private state:CrossScaleCausalCouplingState={
    molecularToCellular:0,cellularToGlial:0,glialToNetwork:0,networkToCognition:0,
    cognitionToLearning:0,learningToMemory:0,memoryToState:0,
    metabolicConstraint:0,causalCoherence:0,crossScaleGain:0
  };

  public step(i:CrossScaleCausalCouplingInput):CrossScaleCausalCouplingState{
    const dt=Math.max(.1,i.dtMs);
    const molecular=c(i.molecularSignal), cellular=c(i.cellularIntegrity),
      glia=c(i.glialHomeostasis), network=c(i.networkIntegration),
      cognition=c(i.cognitiveIntegration), learning=c(i.learningDrive),
      memory=c(i.memoryStability), pe=c(i.predictionError), reserve=c(i.metabolicReserve);

    const m2c=c(.65*molecular+.35*cellular);
    const c2g=c(.50*cellular+.30*glia+.20*reserve);
    const g2n=c(.45*glia+.35*network+.20*cellular);
    const n2c=c(.55*network+.25*cognition+.20*glia);
    const c2l=c(.50*cognition+.25*learning+.25*(1-pe));
    const l2m=c(.55*learning+.30*memory+.15*(1-pe));
    const m2s=c(.50*memory+.25*cognition+.25*network);
    const metabolic=c(1-reserve);
    const coherence=c(
      .15*m2c+.12*c2g+.15*g2n+.15*n2c+.15*c2l+.13*l2m+.10*m2s+.05*(1-metabolic)
    );
    const gain=c(.35*coherence+.25*(1-pe)+.20*reserve+.20*memory);

    const target={
      molecularToCellular:m2c,cellularToGlial:c2g,glialToNetwork:g2n,
      networkToCognition:n2c,cognitionToLearning:c2l,learningToMemory:l2m,
      memoryToState:m2s,metabolicConstraint:metabolic,
      causalCoherence:coherence,crossScaleGain:gain
    };
    for(const k of Object.keys(target) as (keyof CrossScaleCausalCouplingState)[])
      this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }

  public getState():CrossScaleCausalCouplingState{return {...this.state};}
  public reset():void{
    this.state={
      molecularToCellular:0,cellularToGlial:0,glialToNetwork:0,networkToCognition:0,
      cognitionToLearning:0,learningToMemory:0,memoryToState:0,
      metabolicConstraint:0,causalCoherence:0,crossScaleGain:0
    };
  }
}
