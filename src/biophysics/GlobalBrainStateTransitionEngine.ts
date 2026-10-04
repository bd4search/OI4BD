export interface GlobalBrainStateTransitionInput{dtMs:number;arousal:number;attention:number;exploration:number;sleepFraction:number;networkIntegration:number;networkSegregation:number;crossFrequencyCoherence:number;homeostaticStability:number;metabolicStress:number;globalCommunication:number;predictionError:number;}
export interface GlobalBrainStateTransitionState{state:'sleep'|'focused'|'exploratory'|'aroused'|'integrated'|'unstable';stateConfidence:number;transitionPressure:number;stabilityDrive:number;integrationDrive:number;arousalDrive:number;explorationDrive:number;sleepDrive:number;metabolicConstraint:number;globalStateGain:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=180)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class GlobalBrainStateTransitionEngine{
 private state:GlobalBrainStateTransitionState={state:'focused',stateConfidence:0,transitionPressure:0,stabilityDrive:0,integrationDrive:0,arousalDrive:0,explorationDrive:0,sleepDrive:0,metabolicConstraint:0,globalStateGain:0};
 public step(i:GlobalBrainStateTransitionInput):GlobalBrainStateTransitionState{
  const dt=Math.max(.1,i.dtMs), ar=c(i.arousal),att=c(i.attention),ex=c(i.exploration),sleep=c(i.sleepFraction),ni=c(i.networkIntegration),ns=c(i.networkSegregation),cf=c(i.crossFrequencyCoherence),hs=c(i.homeostaticStability),ms=c(i.metabolicStress),gc=c(i.globalCommunication),pe=c(i.predictionError);
  const stability=c(.30*hs+.25*ns+.20*cf+.15*gc+.10*(1-ms));
  const transition=c(.30*pe+.25*(1-stability)+.20*ex+.15*Math.abs(ar-att)+.10*ms);
  const integration=c(.35*ni+.25*cf+.20*gc+.20*hs);
  const sleepD=c(.55*sleep+.20*(1-ar)+.15*(1-ms)+.10*cf);
  const arousalD=c(.50*ar+.25*att+.15*gc+.10*(1-sleep));
  const explorationD=c(.45*ex+.25*(1-att)+.20*pe+.10*ni);
  const constraint=c(.60*ms+.25*(1-hs)+.15*pe);
  const gain=c(.35*integration+.25*stability+.20*arousalD+.20*(1-constraint));
  const state:GlobalBrainStateTransitionState['state']=constraint>.7?'unstable':sleep>.7?'sleep':integration>.72&&cf>.62?'integrated':ar>.72?'aroused':ex>.65?'exploratory':'focused';
  const confidence=c(.35*stability+.30*integration+.20*(1-transition)+.15*gc);
  const target:Omit<GlobalBrainStateTransitionState,'state'>={stateConfidence:confidence,transitionPressure:transition,stabilityDrive:stability,integrationDrive:integration,arousalDrive:arousalD,explorationDrive:explorationD,sleepDrive:sleepD,metabolicConstraint:constraint,globalStateGain:gain};
  for(const k of Object.keys(target) as (keyof Omit<GlobalBrainStateTransitionState,'state'>)[])this.state[k]=s(this.state[k],target[k],dt);
  this.state.state=state;
  return this.getState();
 }
 public getState():GlobalBrainStateTransitionState{return {...this.state};}
 public reset():void{this.state={state:'focused',stateConfidence:0,transitionPressure:0,stabilityDrive:0,integrationDrive:0,arousalDrive:0,explorationDrive:0,sleepDrive:0,metabolicConstraint:0,globalStateGain:0};}
}
