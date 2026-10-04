export interface ReinforcementLearningRefinementInput{dtMs:number;reward:number;predictionError:number;dopamineUm:number;actionValue:number;threatCost:number;goalUtility:number;attention:number;explorationDrive:number;plasticitySupport:number;}
export interface ReinforcementLearningRefinementState{rewardPredictionError:number;positiveRpe:number;negativeRpe:number;valueUpdate:number;actionValue:number;policyBias:number;explorationLevel:number;dopamineLearningGate:number;reinforcementGain:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=100)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ReinforcementLearningRefinementEngine{
 private state:ReinforcementLearningRefinementState={rewardPredictionError:0,positiveRpe:0,negativeRpe:0,valueUpdate:0,actionValue:0,policyBias:0,explorationLevel:.5,dopamineLearningGate:0,reinforcementGain:0};
 public step(i:ReinforcementLearningRefinementInput):ReinforcementLearningRefinementState{
  const dt=Math.max(.1,i.dtMs), rpe=c(i.reward-i.actionValue+i.predictionError*.25), pos=c(Math.max(0,rpe)), neg=c(Math.max(0,-rpe));
  const da=c(i.dopamineUm/1.0), gate=c(.45*da+.25*i.attention+.20*i.plasticitySupport+.10*(1-neg));
  const update=c((.55*pos-.45*neg)*(.55+.45*gate));
  const value=c(i.actionValue+update);
  const policy=c(.50*value+.25*i.goalUtility-.15*i.threatCost+.20*da);
  const explore=c(.55*i.explorationDrive+.25*(1-i.attention)+.20*(1-value));
  const gain=c(.50*Math.abs(rpe)+.25*gate+.25*i.plasticitySupport);
  const target={rewardPredictionError:rpe,positiveRpe:pos,negativeRpe:neg,valueUpdate:update,actionValue:value,policyBias:policy,explorationLevel:explore,dopamineLearningGate:gate,reinforcementGain:gain};
  for(const k of Object.keys(target) as (keyof ReinforcementLearningRefinementState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():ReinforcementLearningRefinementState{return {...this.state};}
 public reset():void{this.state={rewardPredictionError:0,positiveRpe:0,negativeRpe:0,valueUpdate:0,actionValue:0,policyBias:0,explorationLevel:.5,dopamineLearningGate:0,reinforcementGain:0};}
}
