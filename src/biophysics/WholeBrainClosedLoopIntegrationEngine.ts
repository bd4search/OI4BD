export interface WholeBrainClosedLoopIntegrationInput{dtMs:number;homeostaticError:number;brainBodyFeedback:number;metabolicStress:number;networkIntegration:number;globalCommunication:number;globalStateGain:number;predictionError:number;learningDrive:number;memoryStability:number;workingMemoryStability:number;metacognitiveSignal:number;reinforcementGain:number;arousal:number;attention:number;recoveryCapacity:number;}
export interface WholeBrainClosedLoopIntegrationState{brainToBodyDrive:number;bodyToBrainDrive:number;metabolicToNetworkDrive:number;networkToCognitionDrive:number;cognitionToLearningDrive:number;learningToMemoryDrive:number;memoryToStateDrive:number;closedLoopError:number;closedLoopGain:number;feedbackCoherence:number;integrationIntegrity:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=200)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class WholeBrainClosedLoopIntegrationEngine{
 private state:WholeBrainClosedLoopIntegrationState={brainToBodyDrive:0,bodyToBrainDrive:0,metabolicToNetworkDrive:0,networkToCognitionDrive:0,cognitionToLearningDrive:0,learningToMemoryDrive:0,memoryToStateDrive:0,closedLoopError:0,closedLoopGain:0,feedbackCoherence:0,integrationIntegrity:0};
 public step(i:WholeBrainClosedLoopIntegrationInput):WholeBrainClosedLoopIntegrationState{
  const dt=Math.max(.1,i.dtMs), home=c(i.homeostaticError), body=c(i.brainBodyFeedback), stress=c(i.metabolicStress), ni=c(i.networkIntegration), gc=c(i.globalCommunication), gain=c(i.globalStateGain), pe=c(i.predictionError), learn=c(i.learningDrive), mem=c(i.memoryStability), wm=c(i.workingMemoryStability), meta=c(i.metacognitiveSignal), reinf=c(i.reinforcementGain), ar=c(i.arousal), att=c(i.attention), rec=c(i.recoveryCapacity);
  const b2body=c(.35*ar+.25*att+.20*gain+.20*(1-home));
  const body2brain=c(.40*body+.25*(1-stress)+.20*rec+.15*(1-home));
  const metabNet=c(.45*(1-stress)+.30*rec+.25*ni);
  const netCog=c(.40*ni+.25*gc+.20*wm+.15*gain);
  const cogLearn=c(.30*learn+.25*meta+.25*reinf+.20*(1-pe));
  const learnMem=c(.45*learn+.30*mem+.25*reinf);
  const memState=c(.45*mem+.25*wm+.20*meta+.10*gain);
  const loopError=c(.25*home+.20*stress+.20*pe+.15*(1-rec)+.10*(1-ni)+.10*(1-mem));
  const loopGain=c(.20*b2body+.15*body2brain+.15*metabNet+.15*netCog+.15*cogLearn+.10*learnMem+.10*memState);
  const coherence=c(.25*(1-loopError)+.20*gc+.20*gain+.20*rec+.15*meta);
  const integrity=c(.35*coherence+.25*loopGain+.20*(1-loopError)+.20*ni);
  const target={brainToBodyDrive:b2body,bodyToBrainDrive:body2brain,metabolicToNetworkDrive:metabNet,networkToCognitionDrive:netCog,cognitionToLearningDrive:cogLearn,learningToMemoryDrive:learnMem,memoryToStateDrive:memState,closedLoopError:loopError,closedLoopGain:loopGain,feedbackCoherence:coherence,integrationIntegrity:integrity};
  for(const k of Object.keys(target) as (keyof WholeBrainClosedLoopIntegrationState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():WholeBrainClosedLoopIntegrationState{return {...this.state};}
 public reset():void{this.state={brainToBodyDrive:0,bodyToBrainDrive:0,metabolicToNetworkDrive:0,networkToCognitionDrive:0,cognitionToLearningDrive:0,learningToMemoryDrive:0,memoryToStateDrive:0,closedLoopError:0,closedLoopGain:0,feedbackCoherence:0,integrationIntegrity:0};}
}
