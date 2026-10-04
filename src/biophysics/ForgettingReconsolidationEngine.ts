export interface ForgettingReconsolidationInput{dtMs:number;memoryTrace:number;episodicStrength:number;retrievalCompetition:number;predictionError:number;reinstatement:number;consolidationGain:number;attention:number;novelty:number;plasticityGate:number;salientProtection:number;decayPressure:number;}
export interface ForgettingReconsolidationState{traceLability:number;retrievalActivation:number;reconsolidationDrive:number;forgettingDrive:number;selectiveRetention:number;traceUpdating:number;memoryStability:number;reconsolidationPredictionError:number;adaptiveForgetting:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=190)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ForgettingReconsolidationEngine{
 private state:ForgettingReconsolidationState={traceLability:0,retrievalActivation:0,reconsolidationDrive:0,forgettingDrive:0,selectiveRetention:.5,traceUpdating:0,memoryStability:.5,reconsolidationPredictionError:0,adaptiveForgetting:0};
 public step(i:ForgettingReconsolidationInput):ForgettingReconsolidationState{
  const dt=Math.max(.1,i.dtMs), trace=c(i.memoryTrace), strength=c(i.episodicStrength), competition=c(i.retrievalCompetition);
  const retrieval=c(.45*strength+.25*i.reinstatement+.20*i.attention+.10*(1-competition));
  const lability=c(retrieval*(.55+.45*i.novelty));
  const update=c(lability*(.45*i.predictionError+.30*i.plasticityGate+.25*i.attention));
  const recon=c(.50*lability+.25*i.consolidationGain+.25*update);
  const forget=c(.50*competition+.25*i.decayPressure+.15*(1-i.attention)+.10*(1-i.salientProtection));
  const retain=c(.45*i.salientProtection+.25*i.consolidationGain+.20*strength+.10*(1-forget));
  const stability=c(.55*retain+.25*i.consolidationGain+.20*(1-lability));
  const error=c(Math.abs(update-(i.predictionError*.5))+competition*.25);
  const adaptive=c(forget*(1-.5*i.salientProtection)+.25*update);
  const target={traceLability:lability,retrievalActivation:retrieval,reconsolidationDrive:recon,forgettingDrive:forget,selectiveRetention:retain,traceUpdating:update,memoryStability:stability,reconsolidationPredictionError:error,adaptiveForgetting:adaptive};
  for(const k of Object.keys(target) as (keyof ForgettingReconsolidationState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():ForgettingReconsolidationState{return {...this.state};}
 public reset():void{this.state={traceLability:0,retrievalActivation:0,reconsolidationDrive:0,forgettingDrive:0,selectiveRetention:.5,traceUpdating:0,memoryStability:.5,reconsolidationPredictionError:0,adaptiveForgetting:0};}
}
