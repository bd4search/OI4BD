export interface OxygenGlucoseDynamicsInput {
  dtMs:number;
  cerebralBloodFlow:number;
  oxygenDelivery:number;
  glucoseDelivery:number;
  neuronalActivity:number;
  synapticDemand:number;
  calciumDemand:number;
  astrocyteSupport:number;
  mitochondrialCapacity:number;
  metabolicReserve:number;
}
export interface OxygenGlucoseDynamicsState {
  oxygenPool:number;
  glucosePool:number;
  oxygenConsumption:number;
  glucoseConsumption:number;
  oxidativeMetabolism:number;
  anaerobicSupport:number;
  substrateAvailability:number;
  energeticSufficiency:number;
  oxygenExtraction:number;
  metabolicDebt:number;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=180)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class OxygenGlucoseDynamicsEngine {
  private state:OxygenGlucoseDynamicsState={
    oxygenPool:1,glucosePool:1,oxygenConsumption:0,glucoseConsumption:0,
    oxidativeMetabolism:1,anaerobicSupport:0,substrateAvailability:1,
    energeticSufficiency:1,oxygenExtraction:0,metabolicDebt:0
  };
  public step(i:OxygenGlucoseDynamicsInput):OxygenGlucoseDynamicsState {
    const dt=Math.max(.1,i.dtMs), flow=c(i.cerebralBloodFlow);
    const activity=c(i.neuronalActivity), syn=c(i.synapticDemand), ca=c(i.calciumDemand);
    const demand=c(.45*activity+.35*syn+.20*ca);
    const o2=c(i.oxygenDelivery)*flow, glucose=c(i.glucoseDelivery)*flow;
    const capacity=c(i.mitochondrialCapacity), reserve=c(i.metabolicReserve);
    const oxygenNeed=c(demand*(0.65+0.35*capacity));
    const glucoseNeed=c(demand*(0.70+0.30*capacity));
    const extraction=c(oxygenNeed/(o2+oxygenNeed+1e-6));
    const oxidative=c(Math.min(o2/Math.max(.15,oxygenNeed),glucose/Math.max(.15,glucoseNeed))*capacity);
    const anaerobic=c(demand-oxidative*.85);
    const substrate=c(.55*o2+.45*glucose);
    const sufficiency=c(.60*oxidative+.25*substrate+.15*reserve);
    const debt=c(demand-sufficiency);
    const target={oxygenPool:o2,glucosePool:glucose,oxygenConsumption:oxygenNeed,glucoseConsumption:glucoseNeed,
      oxidativeMetabolism:oxidative,anaerobicSupport:anaerobic,substrateAvailability:substrate,
      energeticSufficiency:sufficiency,oxygenExtraction:extraction,metabolicDebt:debt};
    for(const k of Object.keys(target) as (keyof OxygenGlucoseDynamicsState)[]) this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }
  public getState():OxygenGlucoseDynamicsState{return {...this.state};}
  public reset():void{this.state={oxygenPool:1,glucosePool:1,oxygenConsumption:0,glucoseConsumption:0,oxidativeMetabolism:1,anaerobicSupport:0,substrateAvailability:1,energeticSufficiency:1,oxygenExtraction:0,metabolicDebt:0};}
}
