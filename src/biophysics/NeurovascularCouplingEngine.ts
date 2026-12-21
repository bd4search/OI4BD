export interface NeurovascularCouplingInput {
  dtMs:number;
  neuronalActivity:number;
  synapticDemand:number;
  calciumDemand:number;
  astrocyteSupport:number;
  metabolicDemand:number;
  oxygenAvailability:number;
  glucoseAvailability:number;
  inflammation:number;
  carbonDioxideSignal:number;
  attentionGain:number;
}
export interface NeurovascularCouplingState {
  neuralActivity:number;
  metabolicDemand:number;
  vascularTone:number;
  cerebralBloodFlow:number;
  neurovascularResponse:number;
  oxygenDelivery:number;
  glucoseDelivery:number;
  astrocyteVascularSupport:number;
  flowMetabolismMismatch:number;
  vascularStress:number;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=120)=>x+(t-x)*(1-Math.exp(-dt/tau));
import {checkpointTree, checkpointRange} from './checkpointValidation';
export class NeurovascularCouplingEngine {
  private state:NeurovascularCouplingState={
    neuralActivity:0,metabolicDemand:0,vascularTone:.5,cerebralBloodFlow:.5,
    neurovascularResponse:0,oxygenDelivery:1,glucoseDelivery:1,
    astrocyteVascularSupport:0,flowMetabolismMismatch:0,vascularStress:0
  };
  public step(i:NeurovascularCouplingInput):NeurovascularCouplingState {
    if (!Object.values(i).every(Number.isFinite) || i.dtMs < 0) throw new Error('Finite vascular signals and non-negative dt required');
    if (i.dtMs === 0) return this.getState();
    const dt=i.dtMs, activity=c(i.neuronalActivity), demand=c(i.metabolicDemand);
    const oxygen=c(i.oxygenAvailability), glucose=c(i.glucoseAvailability);
    const astro=c(i.astrocyteSupport), inflammation=c(i.inflammation), co2=c(i.carbonDioxideSignal);
    const attention=c(i.attentionGain,0,1.5);
    const neuralVaso=c(.48*activity+.22*i.synapticDemand+.12*i.calciumDemand+.10*co2+.08*attention/1.5);
    const tone=c(.50+0.42*neuralVaso+0.12*astro-0.30*inflammation);
    const flow=c(.28+0.72*tone);
    const response=c(neuralVaso*(0.65+0.35*astro)*(1-0.35*inflammation));
    const oxygenDelivery=c(flow*oxygen*(0.70+0.30*response));
    const glucoseDelivery=c(flow*glucose*(0.75+0.25*astro));
    const mismatch=c(Math.abs((oxygenDelivery+glucoseDelivery)/2-demand));
    const vascularStress=c(.55*inflammation+.25*(1-oxygen)+.20*mismatch);
    const target={neuralActivity:activity,metabolicDemand:demand,vascularTone:tone,cerebralBloodFlow:flow,
      neurovascularResponse:response,oxygenDelivery,glucoseDelivery,astrocyteVascularSupport:astro,
      flowMetabolismMismatch:mismatch,vascularStress};
    for(const k of Object.keys(target) as (keyof NeurovascularCouplingState)[]) this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }
  public getState():NeurovascularCouplingState{return {...this.state};}
  /** Retained reduced-model state only; ATP/molecule stocks remain in their cell owners. */
  public exportCheckpoint(){return {schema:'oi.neurovascular-coupling.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<NeurovascularCouplingEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={neuralActivity:0,metabolicDemand:0,vascularTone:.5,cerebralBloodFlow:.5,neurovascularResponse:0,oxygenDelivery:1,glucoseDelivery:1,astrocyteVascularSupport:0,flowMetabolismMismatch:0,vascularStress:0};}
}
