import {validateElapsedMs} from './elapsedTime';
export interface ContinualLearningInput{dtMs:number;newLearningSignal:number;existingMemoryStrength:number;predictionError:number;attention:number;plasticityGate:number;consolidationGain:number;replayDrive:number;taskSimilarity:number;interferencePressure:number;}
export interface ContinualLearningState{learningEligibility:number;plasticityBudget:number;stabilityPressure:number;memoryRetention:number;newLearningRate:number;interferenceRisk:number;catastrophicInterferenceRisk:number;consolidatedLearning:number;adaptiveCapacity:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=160)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ContinualLearningEngine{
 private state:ContinualLearningState={learningEligibility:0,plasticityBudget:.5,stabilityPressure:.5,memoryRetention:.5,newLearningRate:0,interferenceRisk:0,catastrophicInterferenceRisk:0,consolidatedLearning:0,adaptiveCapacity:.5};
 public step(i:ContinualLearningInput):ContinualLearningState{
  const dt=validateElapsedMs(i.dtMs);if(dt===0)return this.getState();const  novelty=c(i.newLearningSignal), existing=c(i.existingMemoryStrength), error=c(i.predictionError);
  const similarity=c(i.taskSimilarity), interference=c(i.interferencePressure);
  const eligibility=c(.35*novelty+.25*error+.20*i.attention+.20*i.plasticityGate);
  const stability=c(.45*existing+.30*i.consolidationGain+.25*i.replayDrive);
  const budget=c(.55*eligibility+.25*(1-stability)+.20*(1-interference));
  const rate=c(eligibility*(.60+.40*(1-interference)));
  const risk=c(.45*interference+.25*novelty*(1-similarity)+.20*rate+.10*(1-stability));
  const catastrophic=c(.55*risk+.25*(1-existing)+.20*(1-similarity));
  const retention=c(.55*stability+.25*existing+.20*(1-interference));
  const consolidated=c(.50*i.consolidationGain+.25*novelty+.25*similarity);
  const capacity=c(.45*budget+.30*retention+.25*(1-catastrophic));
  const target={learningEligibility:eligibility,plasticityBudget:budget,stabilityPressure:stability,memoryRetention:retention,newLearningRate:rate,interferenceRisk:risk,catastrophicInterferenceRisk:catastrophic,consolidatedLearning:consolidated,adaptiveCapacity:capacity};
  for(const k of Object.keys(target) as (keyof ContinualLearningState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():ContinualLearningState{return {...this.state};}
 public reset():void{this.state={learningEligibility:0,plasticityBudget:.5,stabilityPressure:.5,memoryRetention:.5,newLearningRate:0,interferenceRisk:0,catastrophicInterferenceRisk:0,consolidatedLearning:0,adaptiveCapacity:.5};}
}
