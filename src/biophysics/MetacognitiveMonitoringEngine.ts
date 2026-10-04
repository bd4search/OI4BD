export interface MetacognitiveMonitoringInput{dtMs:number;decisionConfidence:number;predictionError:number;workingMemoryStability:number;globalCognitiveIntegration:number;memoryAccess:number;goalUtility:number;threatCost:number;attention:number;learningDrive:number;}
export interface MetacognitiveMonitoringState{confidenceEstimate:number;uncertaintyEstimate:number;errorMonitoring:number;performanceMonitoring:number;selfEvaluation:number;confidenceCalibration:number;controlAdjustment:number;metacognitiveSignal:number;epistemicUncertainty:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=130)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class MetacognitiveMonitoringEngine{
 private state:MetacognitiveMonitoringState={confidenceEstimate:0,uncertaintyEstimate:0.5,errorMonitoring:0,performanceMonitoring:0,selfEvaluation:0,confidenceCalibration:.5,controlAdjustment:0,metacognitiveSignal:0,epistemicUncertainty:.5};
 public step(i:MetacognitiveMonitoringInput):MetacognitiveMonitoringState{
  const dt=Math.max(.1,i.dtMs), conf=c(i.decisionConfidence), err=c(i.predictionError), wm=c(i.workingMemoryStability), integ=c(i.globalCognitiveIntegration), access=c(i.memoryAccess), goal=c(i.goalUtility), threat=c(i.threatCost), att=c(i.attention), learn=c(i.learningDrive);
  const uncertainty=c(.40*err+.25*(1-wm)+.20*(1-access)+.15*(1-integ));
  const errorMonitoring=c(.55*err+.25*(1-conf)+.20*att);
  const performance=c(.35*conf+.25*wm+.20*integ+.20*(1-err));
  const evaluation=c(.40*performance+.25*goal+.20*access+.15*(1-threat));
  const calibration=c(1-Math.abs(conf-performance));
  const adjustment=c(.45*errorMonitoring+.25*uncertainty+.20*(1-calibration)+.10*learn);
  const signal=c(.30*evaluation+.25*errorMonitoring+.20*calibration+.15*uncertainty+.10*adjustment);
  const epistemic=c(.50*uncertainty+.25*(1-access)+.25*err);
  const target={confidenceEstimate:conf,uncertaintyEstimate:uncertainty,errorMonitoring,performanceMonitoring:performance,selfEvaluation:evaluation,confidenceCalibration:calibration,controlAdjustment:adjustment,metacognitiveSignal:signal,epistemicUncertainty:epistemic};
  for(const k of Object.keys(target) as (keyof MetacognitiveMonitoringState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():MetacognitiveMonitoringState{return {...this.state};}
 public reset():void{this.state={confidenceEstimate:0,uncertaintyEstimate:.5,errorMonitoring:0,performanceMonitoring:0,selfEvaluation:0,confidenceCalibration:.5,controlAdjustment:0,metacognitiveSignal:0,epistemicUncertainty:.5};}
}
