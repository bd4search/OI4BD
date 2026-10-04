export interface CrossFrequencyCoordinationInput{dtMs:number;thetaPower:number;gammaPower:number;deltaPower:number;thetaPhaseRad:number;recurrentAmplification:number;workingMemoryStability:number;memoryReplay:number;attention:number;arousal:number;sleepFraction:number;}
export interface CrossFrequencyCoordinationState{thetaGammaPac:number;thetaPhaseAlignment:number;deltaThetaCoupling:number;gammaThetaNesting:number;replayCoordination:number;attentionPhaseGain:number;crossFrequencyCoherence:number;oscillatoryIntegration:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=90)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class CrossFrequencyCoordinationEngine{
 private state:CrossFrequencyCoordinationState={thetaGammaPac:0,thetaPhaseAlignment:0,deltaThetaCoupling:0,gammaThetaNesting:0,replayCoordination:0,attentionPhaseGain:0,crossFrequencyCoherence:0,oscillatoryIntegration:0};
 public step(i:CrossFrequencyCoordinationInput):CrossFrequencyCoordinationState{
  const dt=Math.max(.1,i.dtMs),th=c(i.thetaPower),ga=c(i.gammaPower),de=c(i.deltaPower),phase=Math.cos(i.thetaPhaseRad)*.5+.5,rec=c(i.recurrentAmplification),wm=c(i.workingMemoryStability),replay=c(i.memoryReplay),att=c(i.attention),ar=c(i.arousal),sleep=c(i.sleepFraction);
  const pac=c(ga*(.45*th+.35*phase+.20*rec));
  const align=c(.55*phase+.25*th+.20*wm);
  const dtc=c(.55*de+.25*th+.20*sleep);
  const nesting=c(.50*th+.30*ga+.20*pac);
  const replayC=c(.45*replay+.25*dtc+.20*th+.10*sleep);
  const attGain=c(.45*att+.30*pac+.15*phase+.10*ar);
  const coherence=c(.25*pac+.20*align+.15*dtc+.20*replayC+.20*attGain);
  const integration=c(.35*coherence+.25*rec+.20*wm+.20*attGain);
  const target={thetaGammaPac:pac,thetaPhaseAlignment:align,deltaThetaCoupling:dtc,gammaThetaNesting:nesting,replayCoordination:replayC,attentionPhaseGain:attGain,crossFrequencyCoherence:coherence,oscillatoryIntegration:integration};
  for(const k of Object.keys(target) as (keyof CrossFrequencyCoordinationState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():CrossFrequencyCoordinationState{return {...this.state};}
 public reset():void{this.state={thetaGammaPac:0,thetaPhaseAlignment:0,deltaThetaCoupling:0,gammaThetaNesting:0,replayCoordination:0,attentionPhaseGain:0,crossFrequencyCoherence:0,oscillatoryIntegration:0};}
}
