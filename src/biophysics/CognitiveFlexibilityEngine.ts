import {validateElapsedMs} from './elapsedTime';
export interface CognitiveFlexibilityInput{dtMs:number;setShifting:number;goalStrength:number;workingMemoryStability:number;distractorLoad:number;predictionError:number;exploration:number;attention:number;actionCompetition:number;learningGate:number;}
export interface CognitiveFlexibilityState{switchReadiness:number;setShiftingGain:number;ruleUpdating:number;explorationControl:number;inhibitoryFlexibility:number;taskSwitchCost:number;adaptiveControl:number;flexibleActionSelection:number;stabilityFlexibilityBalance:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=110)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class CognitiveFlexibilityEngine{
 private state:CognitiveFlexibilityState={switchReadiness:0,setShiftingGain:0,ruleUpdating:0,explorationControl:0,inhibitoryFlexibility:0,taskSwitchCost:.5,adaptiveControl:0,flexibleActionSelection:0,stabilityFlexibilityBalance:.5};
 public step(i:CognitiveFlexibilityInput):CognitiveFlexibilityState{
  const dt=validateElapsedMs(i.dtMs);if(dt===0)return this.getState();const  shift=c(i.setShifting), goal=c(i.goalStrength), wm=c(i.workingMemoryStability), err=c(i.predictionError), explore=c(i.exploration), att=c(i.attention), comp=c(i.actionCompetition);
  const readiness=c(.35*shift+.25*err+.20*explore+.20*(1-goal));
  const shifting=c(.45*shift+.25*readiness+.20*att+.10*i.learningGate);
  const update=c(.40*err+.30*readiness+.20*i.learningGate+.10*wm);
  const exploreControl=c(.45*explore+.25*att+.20*(1-comp)+.10*wm);
  const inhibition=c(.40*att+.25*(1-comp)+.20*shift+.15*wm);
  const cost=c(.50*(1-readiness)+.25*comp+.15*(1-wm)+.10*(1-att));
  const adaptive=c(.35*shifting+.25*update+.20*exploreControl+.20*inhibition);
  const action=c(.45*adaptive+.25*goal+.20*wm+.10*(1-comp));
  const balance=c(.55*wm+.45*(1-cost));
  const target={switchReadiness:readiness,setShiftingGain:shifting,ruleUpdating:update,explorationControl:exploreControl,inhibitoryFlexibility:inhibition,taskSwitchCost:cost,adaptiveControl:adaptive,flexibleActionSelection:action,stabilityFlexibilityBalance:balance};
  for(const k of Object.keys(target) as (keyof CognitiveFlexibilityState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():CognitiveFlexibilityState{return {...this.state};}
 public reset():void{this.state={switchReadiness:0,setShiftingGain:0,ruleUpdating:0,explorationControl:0,inhibitoryFlexibility:0,taskSwitchCost:.5,adaptiveControl:0,flexibleActionSelection:0,stabilityFlexibilityBalance:.5};}
}
