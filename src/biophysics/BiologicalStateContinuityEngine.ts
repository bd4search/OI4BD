export interface BiologicalStateContinuityInput {
  dtMs:number;
  runtimeContinuity:number;
  homeostaticReserve:number;
  recoveryCapacity:number;
  memoryStability:number;
  workingMemoryStability:number;
  globalStateGain:number;
  sleepDrive:number;
  metabolicReserve:number;
}

export interface BiologicalStateContinuityState {
  temporalContinuity:number;
  energyContinuity:number;
  memoryContinuity:number;
  cognitiveContinuity:number;
  sleepContinuity:number;
  recoveryContinuity:number;
  statePersistence:number;
  continuityError:number;
  continuityIntegrity:number;
}

const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=300)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));

export class BiologicalStateContinuityEngine {
  private state:BiologicalStateContinuityState={
    temporalContinuity:0,energyContinuity:0,memoryContinuity:0,cognitiveContinuity:0,
    sleepContinuity:0,recoveryContinuity:0,statePersistence:0,continuityError:1,
    continuityIntegrity:0
  };

  public step(i:BiologicalStateContinuityInput):BiologicalStateContinuityState{
    const dt=Math.max(.1,i.dtMs);
    const runtime=c(i.runtimeContinuity), reserve=c(i.homeostaticReserve),
      recovery=c(i.recoveryCapacity), memory=c(i.memoryStability),
      wm=c(i.workingMemoryStability), gain=c(i.globalStateGain),
      sleep=c(i.sleepDrive), metabolic=c(i.metabolicReserve);

    const temporal=c(.55*runtime+.25*gain+.20*(1-sleep));
    const energy=c(.55*reserve+.30*metabolic+.15*recovery);
    const memoryC=c(.60*memory+.25*runtime+.15*reserve);
    const cognitive=c(.45*wm+.30*gain+.25*runtime);
    const sleepC=c(.55*sleep+.25*runtime+.20*recovery);
    const recoveryC=c(.50*recovery+.30*reserve+.20*runtime);
    const persistence=c(.18*temporal+.16*energy+.18*memoryC+.16*cognitive+.12*sleepC+.20*recoveryC);
    const error=c(1-persistence);
    const integrity=c(.65*persistence+.20*runtime+.15*(1-error));

    const target={
      temporalContinuity:temporal,energyContinuity:energy,memoryContinuity:memoryC,
      cognitiveContinuity:cognitive,sleepContinuity:sleepC,recoveryContinuity:recoveryC,
      statePersistence:persistence,continuityError:error,continuityIntegrity:integrity
    };
    for(const k of Object.keys(target) as (keyof BiologicalStateContinuityState)[])
      this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }

  public getState():BiologicalStateContinuityState{return {...this.state};}
  public reset():void{
    this.state={
      temporalContinuity:0,energyContinuity:0,memoryContinuity:0,cognitiveContinuity:0,
      sleepContinuity:0,recoveryContinuity:0,statePersistence:0,continuityError:1,
      continuityIntegrity:0
    };
  }
}
