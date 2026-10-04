export interface PredictiveProcessingState {
  sensoryPrediction:number; interoceptivePrediction:number; socialPrediction:number;
  languagePrediction:number; motorPrediction:number; sensoryPredictionError:number;
  interoceptivePredictionError:number; socialPredictionError:number; languagePredictionError:number;
  motorPredictionError:number; precisionGain:number; globalPredictionError:number;
  learningDrive:number;
}
export interface PredictiveProcessingInput {
  dtMs:number; sensoryEvidence:number; interoceptiveState:number; socialContext:number;
  languageState:number; motorCommand:number; recurrentCortex:number; attention:number;
  amygdalaSalience:number; globalBroadcast:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=90)=>x+(t-x)*(1-Math.exp(-dt/tau));
const e=(obs:number,pred:number)=>Math.abs(c(obs)-c(pred));
export class PredictiveProcessingEngine {
 private state:PredictiveProcessingState={sensoryPrediction:0,interoceptivePrediction:0,socialPrediction:0,languagePrediction:0,motorPrediction:0,sensoryPredictionError:0,interoceptivePredictionError:0,socialPredictionError:0,languagePredictionError:0,motorPredictionError:0,precisionGain:0,globalPredictionError:0,learningDrive:0};
 public step(i:PredictiveProcessingInput):PredictiveProcessingState{
  const dt=Math.max(.1,i.dtMs);
  const context=c(.55*i.recurrentCortex+.25*i.globalBroadcast+.20*i.attention);
  this.state.sensoryPrediction=s(this.state.sensoryPrediction,c(.65*context+.35*i.languageState),dt);
  this.state.interoceptivePrediction=s(this.state.interoceptivePrediction,c(.60*i.interoceptiveState+.40*context),dt);
  this.state.socialPrediction=s(this.state.socialPrediction,c(.55*i.socialContext+.25*i.languageState+.20*context),dt);
  this.state.languagePrediction=s(this.state.languagePrediction,c(.60*i.languageState+.40*context),dt);
  this.state.motorPrediction=s(this.state.motorPrediction,c(.65*i.motorCommand+.35*context),dt);
  this.state.sensoryPredictionError=s(this.state.sensoryPredictionError,e(i.sensoryEvidence,this.state.sensoryPrediction),dt);
  this.state.interoceptivePredictionError=s(this.state.interoceptivePredictionError,e(i.interoceptiveState,this.state.interoceptivePrediction),dt);
  this.state.socialPredictionError=s(this.state.socialPredictionError,e(i.socialContext,this.state.socialPrediction),dt);
  this.state.languagePredictionError=s(this.state.languagePredictionError,e(i.languageState,this.state.languagePrediction),dt);
  this.state.motorPredictionError=s(this.state.motorPredictionError,e(i.motorCommand,this.state.motorPrediction),dt);
  const total=.20*this.state.sensoryPredictionError+.20*this.state.interoceptivePredictionError+.20*this.state.socialPredictionError+.20*this.state.languagePredictionError+.20*this.state.motorPredictionError;
  this.state.globalPredictionError=s(this.state.globalPredictionError,total,dt);
  this.state.precisionGain=s(this.state.precisionGain,c(.50*i.attention+.25*i.amygdalaSalience+.25*i.globalBroadcast),dt);
  this.state.learningDrive=s(this.state.learningDrive,c(this.state.globalPredictionError*(.65+.35*this.state.precisionGain)),dt);
  return this.getState();
 }
 public getState():PredictiveProcessingState{return {...this.state};}
 public reset():void{this.state={sensoryPrediction:0,interoceptivePrediction:0,socialPrediction:0,languagePrediction:0,motorPrediction:0,sensoryPredictionError:0,interoceptivePredictionError:0,socialPredictionError:0,languagePredictionError:0,motorPredictionError:0,precisionGain:0,globalPredictionError:0,learningDrive:0};}
}