export interface BiologicalIntegrationValidationInput{dtMs:number;wholeSystemStability:number;wholeSystemError:number;closedLoopError:number;integrationIntegrity:number;feedbackCoherence:number;networkIntegration:number;globalStateGain:number;homeostaticReserve:number;recoveryCapacity:number;learningDrive:number;memoryStability:number;workingMemoryStability:number;metacognitiveSignal:number;phaseCoverage:number;resetIntegrity:number;}
export interface BiologicalIntegrationValidationState{stabilityScore:number;closureScore:number;feedbackScore:number;networkScore:number;cognitiveScore:number;recoveryScore:number;coverageScore:number;resetScore:number;biologicalIntegrationScore:number;validationPass:boolean;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=300)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class BiologicalIntegrationValidationEngine{
 private state:BiologicalIntegrationValidationState={stabilityScore:0,closureScore:0,feedbackScore:0,networkScore:0,cognitiveScore:0,recoveryScore:0,coverageScore:0,resetScore:0,biologicalIntegrationScore:0,validationPass:false};
 public step(i:BiologicalIntegrationValidationInput):BiologicalIntegrationValidationState{
  const dt=Math.max(.1,i.dtMs);
  const stability=c(.65*i.wholeSystemStability+.35*(1-i.wholeSystemError));
  const closure=c(.70*(1-i.closedLoopError)+.30*i.integrationIntegrity);
  const feedback=c(.60*i.feedbackCoherence+.40*i.integrationIntegrity);
  const network=c(.55*i.networkIntegration+.45*i.globalStateGain);
  const cognitive=c(.30*i.learningDrive+.25*i.memoryStability+.25*i.workingMemoryStability+.20*i.metacognitiveSignal);
  const recovery=c(.45*i.homeostaticReserve+.35*i.recoveryCapacity+.20*(1-i.wholeSystemError));
  const coverage=c(i.phaseCoverage), reset=c(i.resetIntegrity);
  const score=c(.16*stability+.16*closure+.13*feedback+.12*network+.15*cognitive+.12*recovery+.10*coverage+.06*reset);
  const target={stabilityScore:stability,closureScore:closure,feedbackScore:feedback,networkScore:network,cognitiveScore:cognitive,recoveryScore:recovery,coverageScore:coverage,resetScore:reset,biologicalIntegrationScore:score,validationPass:score>=.70&&closure>=.60&&coverage>=.95&&reset>=.95};
  for(const k of Object.keys(target) as (keyof BiologicalIntegrationValidationState)[]){
   if(k==='validationPass')continue;
   this.state[k]=s(this.state[k],target[k] as number,dt);
  }
  this.state.validationPass=target.validationPass;
  return this.getState();
 }
 public getState():BiologicalIntegrationValidationState{return {...this.state};}
 public reset():void{this.state={stabilityScore:0,closureScore:0,feedbackScore:0,networkScore:0,cognitiveScore:0,recoveryScore:0,coverageScore:0,resetScore:0,biologicalIntegrationScore:0,validationPass:false};}
}
