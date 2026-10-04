export interface SensorimotorPredictionInput {
  dtMs:number;
  motorCommand:number;
  corticospinalDrive:number;
  executionConfidence:number;
  cerebellarPredictionError:number;
  cerebellarCorrection:number;
  basalGangliaSelection:number;
  sensoryIntegratedState:number;
  bodyState:number;
  vestibularState:number;
  proprioception:number;
  nociceptiveState:number;
  predictiveMotorState:number;
  attentionGain:number;
}
export interface SensorimotorPredictionState {
  efferenceCopy:number;
  forwardModelPrediction:number;
  sensoryConsequences:number;
  sensorimotorPredictionError:number;
  motorStateEstimation:number;
  actionOutcomePrediction:number;
  correctiveDrive:number;
  adaptationSignal:number;
  agencyConsistency:number;
  sensorimotorLoopGain:number;
}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=65)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class SensorimotorPredictionEngine {
  private state:SensorimotorPredictionState={
    efferenceCopy:0,forwardModelPrediction:0,sensoryConsequences:0,sensorimotorPredictionError:0,
    motorStateEstimation:0,actionOutcomePrediction:0,correctiveDrive:0,adaptationSignal:0,
    agencyConsistency:0,sensorimotorLoopGain:0
  };
  public step(i:SensorimotorPredictionInput):SensorimotorPredictionState {
    const dt=Math.max(.1,i.dtMs), a=c(i.attentionGain,0,1.5);
    const command=c(.58*i.motorCommand+.22*i.corticospinalDrive+.20*i.basalGangliaSelection);
    const efference=c(.75*command+.25*i.executionConfidence);
    const forward=c(.40*efference+.20*i.cerebellarCorrection+.15*i.bodyState+.15*i.sensoryIntegratedState+.10*i.predictiveMotorState);
    const sensory=c(.30*i.sensoryIntegratedState+.25*i.bodyState+.20*i.vestibularState+.15*i.proprioception+.10*i.nociceptiveState);
    const error=c(Math.abs(sensory-forward)*(.75+.25*a)+.35*i.cerebellarPredictionError);
    const estimate=c(.40*efference+.25*i.bodyState+.20*i.proprioception+.15*i.vestibularState);
    const outcome=c(.50*forward+.20*i.executionConfidence+.15*i.basalGangliaSelection+.15*(1-error));
    const corrective=c(error*(.55+.45*(1-i.executionConfidence))+.25*i.cerebellarCorrection);
    const adaptation=c(error*(.55+.45*i.attentionGain/1.5));
    const agency=c(1-Math.abs(efference-sensory)*.75-i.nociceptiveState*.15);
    const gain=c(.35+(.35*error)+(.20*i.executionConfidence)+(.10*a/1.5));
    const target={efferenceCopy:efference,forwardModelPrediction:forward,sensoryConsequences:sensory,sensorimotorPredictionError:error,motorStateEstimation:estimate,actionOutcomePrediction:outcome,correctiveDrive:corrective,adaptationSignal:adaptation,agencyConsistency:agency,sensorimotorLoopGain:gain};
    for(const k of Object.keys(target) as (keyof SensorimotorPredictionState)[])
      this.state[k]=s(this.state[k],target[k],dt);
    return this.getState();
  }
  public reset():void{this.state={efferenceCopy:0,forwardModelPrediction:0,sensoryConsequences:0,sensorimotorPredictionError:0,motorStateEstimation:0,actionOutcomePrediction:0,correctiveDrive:0,adaptationSignal:0,agencyConsistency:0,sensorimotorLoopGain:0};}
  public getState():SensorimotorPredictionState{return {...this.state};}
}
