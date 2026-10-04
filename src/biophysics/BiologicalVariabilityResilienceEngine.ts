export interface BiologicalVariabilityResilienceInput{dtMs:number;globalStateGain:number;networkIntegration:number;metabolicStress:number;homeostaticReserve:number;predictionError:number;}
export interface BiologicalVariabilityResilienceState{deterministicNoise:number;cellularHeterogeneity:number;adaptiveGain:number;resilience:number;perturbationTolerance:number;criticalityDistance:number;stochasticCoherence:number;robustness:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=300)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));
export class BiologicalVariabilityResilienceEngine{
 private state:BiologicalVariabilityResilienceState={deterministicNoise:.05,cellularHeterogeneity:.25,adaptiveGain:0,resilience:0,perturbationTolerance:0,criticalityDistance:.5,stochasticCoherence:0,robustness:0};
 public step(i:BiologicalVariabilityResilienceInput):BiologicalVariabilityResilienceState{
  const dt=Math.max(.1,i.dtMs),g=c(i.globalStateGain),ni=c(i.networkIntegration),stress=c(i.metabolicStress),reserve=c(i.homeostaticReserve),pe=c(i.predictionError);
  const noise=c(.04+.18*(1-ni)+.10*stress+.06*pe);
  const target:BiologicalVariabilityResilienceState={
   deterministicNoise:noise,
   cellularHeterogeneity:c(.20+.25*(1-g)+.10*stress),
   adaptiveGain:c(.35+.30*pe+.20*(1-stress)+.15*reserve),
   resilience:c(.35+.30*reserve+.20*(1-stress)+.15*ni),
   perturbationTolerance:c(.25+.35*reserve+.25*ni+.15*(1-stress)),
   criticalityDistance:c(.15+.45*Math.abs(.65-g)+.25*stress+.15*(1-ni)),
   stochasticCoherence:c(.35+.30*ni+.20*g+.15*(1-noise)),
   robustness:c(.30+.30*reserve+.20*ni+.20*(1-stress))
  };
  for(const k of Object.keys(target) as (keyof BiologicalVariabilityResilienceState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():BiologicalVariabilityResilienceState{return {...this.state};}
 public reset():void{this.state={deterministicNoise:.05,cellularHeterogeneity:.25,adaptiveGain:0,resilience:0,perturbationTolerance:0,criticalityDistance:.5,stochasticCoherence:0,robustness:0};}
}
