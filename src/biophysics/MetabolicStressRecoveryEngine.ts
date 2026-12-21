export interface MetabolicStressRecoveryInput {
  dtMs:number;
  energeticSufficiency:number;
  metabolicDebt:number;
  hypoxicStress:number;
  calciumStress:number;
  vascularStress:number;
  oxygenAvailability:number;
  glucoseAvailability:number;
  mitochondrialCapacity:number;
  inflammatoryLeak:number;
  neuronalActivity:number;
}
export interface MetabolicStressRecoveryState {
  metabolicStress:number;
  hypoxicStress:number;
  substrateStress:number;
  calciumStress:number;
  vascularStress:number;
  inflammatoryStress:number;
  ionHomeostasisRisk:number;
  failureRisk:number;
  recoveryDrive:number;
  metabolicReserve:number;
  adaptiveRecovery:number;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=250)=>x+(t-x)*(1-Math.exp(-dt/tau));
import {checkpointTree, checkpointRange} from './checkpointValidation';
export class MetabolicStressRecoveryEngine {
  private state:MetabolicStressRecoveryState={
    metabolicStress:0,hypoxicStress:0,substrateStress:0,calciumStress:0,vascularStress:0,
    inflammatoryStress:0,ionHomeostasisRisk:0,failureRisk:0,recoveryDrive:1,metabolicReserve:1,adaptiveRecovery:0
  };
  public step(i:MetabolicStressRecoveryInput):MetabolicStressRecoveryState {
    const dt=Math.max(.1,i.dtMs);
    const suff=c(i.energeticSufficiency), debt=c(i.metabolicDebt), hyp=c(i.hypoxicStress);
    const substrate=c(1-Math.min(i.oxygenAvailability,i.glucoseAvailability));
    const calcium=c(i.calciumStress), vascular=c(i.vascularStress), inflammation=c(i.inflammatoryLeak);
    const capacity=c(i.mitochondrialCapacity), activity=c(i.neuronalActivity);
    const stress=c(.28*(1-suff)+.22*debt+.18*hyp+.10*substrate+.08*calcium+.08*vascular+.06*inflammation);
    const ion=c(.45*stress+.25*calcium+.20*hyp+.10*(1-capacity));
    const failure=c(.55*stress+.20*ion+.15*debt+.10*(1-capacity));
    const recovery=c(.45*suff+.25*capacity+.15*(1-stress)+.15*(1-inflammation));
    const reserve=c(.35*suff+.30*capacity+.20*(1-stress)+.15*(1-debt));
    const adaptation=c(recovery*(.55+.45*activity)*(1-failure));
    const target={metabolicStress:stress,hypoxicStress:hyp,substrateStress:substrate,calciumStress:calcium,
      vascularStress:vascular,inflammatoryStress:inflammation,ionHomeostasisRisk:ion,failureRisk:failure,
      recoveryDrive:recovery,metabolicReserve:reserve,adaptiveRecovery:adaptation};
    for(const k of Object.keys(target) as (keyof MetabolicStressRecoveryState)[]) this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }
  public getState():MetabolicStressRecoveryState{return {...this.state};}
  /** Retained reduced-model state only; ATP/molecule stocks remain in their cell owners. */
  public exportCheckpoint(){return {schema:'oi.metabolic-stress-recovery.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<MetabolicStressRecoveryEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={metabolicStress:0,hypoxicStress:0,substrateStress:0,calciumStress:0,vascularStress:0,inflammatoryStress:0,ionHomeostasisRisk:0,failureRisk:0,recoveryDrive:1,metabolicReserve:1,adaptiveRecovery:0};}
}
