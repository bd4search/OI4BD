export interface GoalDecisionState {
  optionValue:number; rewardValue:number; threatCost:number; goalUtility:number;
  conflict:number; decisionEvidence:number; commitment:number; actionBias:number;
  decisionConfidence:number;
}
export interface GoalDecisionInput {
  dtMs:number; workspaceBroadcast:number; goalStrength:number; dopamine:number;
  amygdalaSalience:number; interoceptiveUrgency:number; pfcControl:number;
  basalGangliaSelection:number; motorReadiness:number; socialContext:number;
}
const c=(v:number)=>Math.max(0,Math.min(1,v));
const s=(x:number,t:number,dt:number,tau=75)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class GoalDecisionIntegrationEngine {
 private state:GoalDecisionState={optionValue:0,rewardValue:0,threatCost:0,goalUtility:0,conflict:0,decisionEvidence:0,commitment:0,actionBias:0,decisionConfidence:0};
 public step(i:GoalDecisionInput):GoalDecisionState{
  const dt=Math.max(.1,i.dtMs);
  this.state.rewardValue=s(this.state.rewardValue,c(.45*i.dopamine+.30*i.workspaceBroadcast+.25*i.goalStrength),dt);
  this.state.threatCost=s(this.state.threatCost,c(.65*i.amygdalaSalience+.35*i.interoceptiveUrgency),dt);
  this.state.optionValue=s(this.state.optionValue,c(.65*this.state.rewardValue+.35*i.socialContext),dt);
  this.state.goalUtility=s(this.state.goalUtility,c(.40*this.state.optionValue+.25*i.goalStrength+.20*i.pfcControl+.15*this.state.rewardValue),dt);
  this.state.conflict=s(this.state.conflict,c(Math.abs(this.state.goalUtility-this.state.threatCost)+.35*(1-i.pfcControl)),dt);
  this.state.decisionEvidence=s(this.state.decisionEvidence,c(.45*this.state.goalUtility+.25*i.basalGangliaSelection+.20*i.workspaceBroadcast+.10*i.pfcControl),dt);
  this.state.commitment=s(this.state.commitment,c(.50*this.state.decisionEvidence+.30*i.basalGangliaSelection+.20*i.motorReadiness)*(1-.35*this.state.conflict),dt);
  this.state.actionBias=s(this.state.actionBias,c(.55*this.state.commitment+.25*i.pfcControl+.20*i.motorReadiness),dt);
  this.state.decisionConfidence=s(this.state.decisionConfidence,c(this.state.decisionEvidence*(1-.5*this.state.conflict)+.5*this.state.commitment),dt);
  return this.getState();
 }
 public getState():GoalDecisionState{return {...this.state};}
 public reset():void{this.state={optionValue:0,rewardValue:0,threatCost:0,goalUtility:0,conflict:0,decisionEvidence:0,commitment:0,actionBias:0,decisionConfidence:0};}
}