export interface SpeechMotorState {
  phonologicalMotorPlan:number; articulationDrive:number; feedforwardMotorCommand:number;
  auditoryFeedback:number; somatosensoryFeedback:number; speechPredictionError:number;
  feedbackCorrection:number; speechMotorConfidence:number;
}
export interface SpeechMotorInput {
  dtMs:number; semanticActivation:number; articulationPlanning:number;
  auditoryDrive:number; somatosensoryDrive:number; motorReadiness:number;
  cerebellarCorrection:number; attention:number; predictionGain:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=70)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class SpeechMotorControlEngine {
 private state:SpeechMotorState={phonologicalMotorPlan:0,articulationDrive:0,feedforwardMotorCommand:0,auditoryFeedback:0,somatosensoryFeedback:0,speechPredictionError:0,feedbackCorrection:0,speechMotorConfidence:0};
 public step(i:SpeechMotorInput):SpeechMotorState{
  const dt=Math.max(.1,i.dtMs);
  this.state.phonologicalMotorPlan=s(this.state.phonologicalMotorPlan,c(.55*i.semanticActivation+.45*i.articulationPlanning),dt);
  this.state.articulationDrive=s(this.state.articulationDrive,c(.55*this.state.phonologicalMotorPlan+.25*i.attention+.20*i.motorReadiness),dt);
  this.state.feedforwardMotorCommand=s(this.state.feedforwardMotorCommand,c(.60*this.state.articulationDrive+.20*i.motorReadiness+.20*i.predictionGain),dt);
  this.state.auditoryFeedback=s(this.state.auditoryFeedback,c(i.auditoryDrive),dt);
  this.state.somatosensoryFeedback=s(this.state.somatosensoryFeedback,c(i.somatosensoryDrive),dt);
  const predicted=c(.55*this.state.feedforwardMotorCommand+.25*i.predictionGain+.20*i.cerebellarCorrection);
  const observed=c(.55*this.state.auditoryFeedback+.45*this.state.somatosensoryFeedback);
  this.state.speechPredictionError=s(this.state.speechPredictionError,Math.abs(observed-predicted),dt);
  this.state.feedbackCorrection=s(this.state.feedbackCorrection,c(this.state.speechPredictionError*(.55+.45*i.attention)+.25*i.cerebellarCorrection),dt);
  this.state.speechMotorConfidence=s(this.state.speechMotorConfidence,c(this.state.feedforwardMotorCommand*(1-.65*this.state.speechPredictionError)+.35*i.attention),dt);
  return this.getState();
 }
 public getState():SpeechMotorState{return {...this.state};}
 public reset():void{this.state={phonologicalMotorPlan:0,articulationDrive:0,feedforwardMotorCommand:0,auditoryFeedback:0,somatosensoryFeedback:0,speechPredictionError:0,feedbackCorrection:0,speechMotorConfidence:0};}
}