import {validateElapsedMs} from './elapsedTime';
import {checkpointTree,checkpointRange} from './checkpointValidation';
export interface BrainBodyHomeostasisInput{dtMs:number;energyAvailability:number;glucoseAvailability:number;osmolarity:number;temperature:number;cardiovascularControl:number;respiratoryControl:number;sympatheticOutput:number;parasympatheticOutput:number;interoceptiveSalience:number;hypothalamicError:number;endocrineOutput:number;cortisol:number;vasopressin:number;thyroidAxis:number;sleepFraction:number;metabolicStress:number;}
export interface BrainBodyHomeostasisState{energyBalance:number;glucoseBalance:number;fluidBalance:number;thermalBalance:number;cardiorespiratoryBalance:number;autonomicBalance:number;endocrineBalance:number;integratedHomeostaticError:number;homeostaticStability:number;allostaticLoad:number;recoveryState:number;brainBodyFeedback:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=220)=>x+(t-x)*(-Math.expm1(-dt/tau));
export class BrainBodyHomeostasisEngine{
 public exportCheckpoint(){return {schema:'oi.brain-body-homeostasis.v1' as const,state:{...this.state}};}
 public validateCheckpoint(input:unknown):ReturnType<BrainBodyHomeostasisEngine['exportCheckpoint']>{
  const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
 }
 public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
 private state:BrainBodyHomeostasisState={energyBalance:.5,glucoseBalance:.5,fluidBalance:.5,thermalBalance:.5,cardiorespiratoryBalance:.5,autonomicBalance:.5,endocrineBalance:.5,integratedHomeostaticError:0,homeostaticStability:1,allostaticLoad:0,recoveryState:.5,brainBodyFeedback:0};
 public step(i:BrainBodyHomeostasisInput):BrainBodyHomeostasisState{
  const dt=validateElapsedMs(i.dtMs);if(dt===0)return this.getState();
  const  energy=c(i.energyAvailability), glucose=c(i.glucoseAvailability), fluid=c(i.osmolarity), temp=c(i.temperature), cardio=c(.6*i.cardiovascularControl+.4*i.respiratoryControl), sym=c(i.sympatheticOutput), para=c(i.parasympatheticOutput), inter=c(i.interoceptiveSalience), hyp=c(i.hypothalamicError), endo=c(i.endocrineOutput), cortisol=c(i.cortisol), vas=c(i.vasopressin), thyroid=c(i.thyroidAxis), sleep=c(i.sleepFraction), stress=c(i.metabolicStress);
  const e=c(1-Math.abs(energy-.7)/.7), g=c(1-Math.abs(glucose-.7)/.7), f=c(1-Math.abs(fluid-.5)*1.8), t=c(1-Math.abs(temp-.5)*2), cr=c(.55*cardio+.25*(1-Math.abs(sym-para))+.20*(1-inter));
  const ab=c(.50*para+.30*(1-sym)+.20*(1-hyp)), eb=c(.40*endo+.25*(1-cortisol)+.20*thyroid+.15*vas);
  const error=c(.22*(1-e)+.20*(1-g)+.15*(1-f)+.15*(1-t)+.12*(1-cr)+.08*hyp+.08*stress);
  const load=c(.40*stress+.25*(1-ab)+.20*cortisol+.15*inter);
  const stability=c(1-error-.35*load);
  const recovery=c(.35*sleep+.25*(1-load)+.20*ab+.20*e);
  const feedback=c(.30*error+.25*inter+.20*(1-stability)+.15*endo+.10*thyroid);
  const target={energyBalance:e,glucoseBalance:g,fluidBalance:f,thermalBalance:t,cardiorespiratoryBalance:cr,autonomicBalance:ab,endocrineBalance:eb,integratedHomeostaticError:error,homeostaticStability:stability,allostaticLoad:load,recoveryState:recovery,brainBodyFeedback:feedback};
  for(const k of Object.keys(target) as (keyof BrainBodyHomeostasisState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():BrainBodyHomeostasisState{return {...this.state};}
 public reset():void{this.state={energyBalance:.5,glucoseBalance:.5,fluidBalance:.5,thermalBalance:.5,cardiorespiratoryBalance:.5,autonomicBalance:.5,endocrineBalance:.5,integratedHomeostaticError:0,homeostaticStability:1,allostaticLoad:0,recoveryState:.5,brainBodyFeedback:0};}
}
