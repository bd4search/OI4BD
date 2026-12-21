import {validateElapsedMs} from './elapsedTime';
import {checkpointTree,checkpointRange} from './checkpointValidation';
import type { OrganicBodyState } from './OrganicBodyStateEngine';
export interface InteroceptiveState{timeMs:number;cardiovascularSignal:number;respiratorySignal:number;energySignal:number;hydrationSignal:number;temperatureSignal:number;electrolyteSignal:number;fatigueSignal:number;interoceptivePredictionError:number;interoceptiveArousal:number;interoceptiveCoherence:number;}
export interface InteroceptiveInput{dtMs:number;body:OrganicBodyState;brainHomeostasis:number;stressSignal:number;predictionPrecision:number;}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));const s=(x:number,t:number,d:number,tau=260)=>x+(t-x)*(-Math.expm1(-d/tau));
export class InteroceptiveEncodingEngine{
 public exportCheckpoint(){return {schema:'oi.interoception.v1' as const,state:{...this.state}};}
 public getState(){return {...this.state};}
 public validateCheckpoint(input:unknown):ReturnType<InteroceptiveEncodingEngine['exportCheckpoint']>{
  const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange([cp.state.timeMs]);
  checkpointRange(Object.entries(cp.state).filter(([k])=>k!=='timeMs').map(([,v])=>v),0,1);return cp;
 }
 public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
private state:InteroceptiveState={timeMs:0,cardiovascularSignal:0,respiratorySignal:0,energySignal:0,hydrationSignal:0,temperatureSignal:0,electrolyteSignal:0,fatigueSignal:0,interoceptivePredictionError:0,interoceptiveArousal:0,interoceptiveCoherence:0};step(i:InteroceptiveInput){const d=validateElapsedMs(i.dtMs,this.state.timeMs);if(d===0)return {...this.state};const b=i.body,hm=c(i.brainHomeostasis),ss=c(i.stressSignal),pp=c(i.predictionPrecision);const x={timeMs:this.state.timeMs+d,cardiovascularSignal:c(b.cardiovascularLoad),respiratorySignal:c(.55*b.respiratoryLoad+.45*b.carbonDioxideLoad),energySignal:c(1-b.energyReserve),hydrationSignal:c(1-b.hydration),temperatureSignal:c(1-b.temperatureStability),electrolyteSignal:c(1-b.electrolyteBalance),fatigueSignal:c(b.fatigue),interoceptivePredictionError:c(.45*b.bodyHomeostaticError+.25*(1-hm)+.20*ss+.10*(1-pp)),interoceptiveArousal:c(.35*b.bodyHomeostaticError+.25*b.cardiovascularLoad+.20*b.respiratoryLoad+.10*b.fatigue+.10*ss),interoceptiveCoherence:c(.35*hm+.25*pp+.20*b.bodyStateStability+.20*(1-b.bodyHomeostaticError))};for(const k of Object.keys(x) as (keyof InteroceptiveState)[])this.state[k]=k==='timeMs'?x[k]:s(this.state[k],x[k],d);return {...this.state}}reset(){this.state={timeMs:0,cardiovascularSignal:0,respiratorySignal:0,energySignal:0,hydrationSignal:0,temperatureSignal:0,electrolyteSignal:0,fatigueSignal:0,interoceptivePredictionError:0,interoceptiveArousal:0,interoceptiveCoherence:0}}}
