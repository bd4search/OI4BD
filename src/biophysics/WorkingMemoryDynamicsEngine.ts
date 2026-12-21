import {validateElapsedMs} from './elapsedTime';
export interface WorkingMemoryDynamicsInput{dtMs:number;incomingInformation:number;goalRelevance:number;attention:number;distractorLoad:number;prefrontalMaintenance:number;globalBroadcast:number;recurrentAmplification:number;novelty:number;capacityPressure:number;}
export interface WorkingMemoryDynamicsState{encodingGate:number;maintenanceActivity:number;activeRepresentation:number;refreshDrive:number;interferenceSuppression:number;capacityLoad:number;overloadRisk:number;workingMemoryStability:number;broadcastReadiness:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=85)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class WorkingMemoryDynamicsEngine{
 private state:WorkingMemoryDynamicsState={encodingGate:0,maintenanceActivity:0,activeRepresentation:0,refreshDrive:0,interferenceSuppression:0,capacityLoad:0,overloadRisk:0,workingMemoryStability:0,broadcastReadiness:0};
 public step(i:WorkingMemoryDynamicsInput):WorkingMemoryDynamicsState{
  const dt=validateElapsedMs(i.dtMs);if(dt===0)return this.getState();const  attention=c(i.attention), distract=c(i.distractorLoad), goal=c(i.goalRelevance), pfc=c(i.prefrontalMaintenance);
  const gate=c(.35*attention+.25*goal+.20*i.novelty+.20*i.globalBroadcast);
  const load=c(.40*i.incomingInformation+.25*i.capacityPressure+.20*distract+.15*gate);
  const suppression=c(.55*pfc+.25*attention+.20*(1-distract));
  const maintenance=c(.45*pfc+.25*i.recurrentAmplification+.20*goal+.10*suppression);
  const active=c(.45*gate+.35*maintenance+.20*i.globalBroadcast);
  const refresh=c(.45*attention+.30*maintenance+.15*goal+.10*(1-distract));
  const overload=c(load*(.60+.40*(1-suppression)));
  const stability=c(.45*maintenance+.25*suppression+.20*(1-overload)+.10*active);
  const broadcast=c(.50*active+.30*stability+.20*i.globalBroadcast);
  const target={encodingGate:gate,maintenanceActivity:maintenance,activeRepresentation:active,refreshDrive:refresh,interferenceSuppression:suppression,capacityLoad:load,overloadRisk:overload,workingMemoryStability:stability,broadcastReadiness:broadcast};
  for(const k of Object.keys(target) as (keyof WorkingMemoryDynamicsState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():WorkingMemoryDynamicsState{return {...this.state};}
 public importState(state:Partial<WorkingMemoryDynamicsState>):void{for(const key of Object.keys(this.state) as (keyof WorkingMemoryDynamicsState)[]){const value=state[key];if(typeof value==='number'&&Number.isFinite(value))this.state[key]=value;}}
 public reset():void{this.state={encodingGate:0,maintenanceActivity:0,activeRepresentation:0,refreshDrive:0,interferenceSuppression:0,capacityLoad:0,overloadRisk:0,workingMemoryStability:0,broadcastReadiness:0};}
}
