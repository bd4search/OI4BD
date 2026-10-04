export interface LargeScaleNetworkCouplingInput{dtMs:number;defaultMode:number;salience:number;executive:number;workspace:number;globalIntegration:number;thalamicRelay:number;motorSelection:number;memoryAccess:number;internalExternalBalance:number;arousal:number;}
export interface LargeScaleNetworkCouplingState{defaultModeCoupling:number;salienceExecutiveCoupling:number;frontoparietalCoupling:number;thalamocorticalCoupling:number;memoryExecutiveCoupling:number;sensoryMotorCoupling:number;networkSegregation:number;networkIntegration:number;globalCommunication:number;competitiveBalance:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=140)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class LargeScaleNetworkCouplingEngine{
 private state:LargeScaleNetworkCouplingState={defaultModeCoupling:0,salienceExecutiveCoupling:0,frontoparietalCoupling:0,thalamocorticalCoupling:0,memoryExecutiveCoupling:0,sensoryMotorCoupling:0,networkSegregation:.5,networkIntegration:0,globalCommunication:0,competitiveBalance:.5};
 public step(i:LargeScaleNetworkCouplingInput):LargeScaleNetworkCouplingState{
  const dt=Math.max(.1,i.dtMs),dm=c(i.defaultMode),sal=c(i.salience),ex=c(i.executive),ws=c(i.workspace),gi=c(i.globalIntegration),th=c(i.thalamicRelay),mo=c(i.motorSelection),mem=c(i.memoryAccess),bal=c(i.internalExternalBalance);
  const dmCouple=c(.55*dm+.25*bal+.20*(1-sal));
  const salEx=c(.45*sal+.35*ex+.20*i.arousal);
  const fp=c(.45*ex+.30*ws+.25*gi);
  const tc=c(.55*th+.25*ws+.20*gi);
  const me=c(.50*mem+.30*ex+.20*ws);
  const sm=c(.45*ws+.35*mo+.20*th);
  const integration=c(.22*dmCouple+.22*salEx+.20*fp+.16*tc+.10*me+.10*sm);
  const segregation=c(.45*(1-Math.abs(dm-sal))+.30*(1-Math.abs(ex-ws))+.25*(1-Math.abs(bal-.5)*2));
  const communication=c(.50*integration+.25*gi+.25*ws);
  const competition=c(.50*Math.abs(dm-sal)+.30*Math.abs(ex-ws)+.20*(1-communication));
  const target={defaultModeCoupling:dmCouple,salienceExecutiveCoupling:salEx,frontoparietalCoupling:fp,thalamocorticalCoupling:tc,memoryExecutiveCoupling:me,sensoryMotorCoupling:sm,networkSegregation:segregation,networkIntegration:integration,globalCommunication:communication,competitiveBalance:1-competition};
  for(const k of Object.keys(target) as (keyof LargeScaleNetworkCouplingState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():LargeScaleNetworkCouplingState{return {...this.state};}
 public reset():void{this.state={defaultModeCoupling:0,salienceExecutiveCoupling:0,frontoparietalCoupling:0,thalamocorticalCoupling:0,memoryExecutiveCoupling:0,sensoryMotorCoupling:0,networkSegregation:.5,networkIntegration:0,globalCommunication:0,competitiveBalance:.5};}
}
