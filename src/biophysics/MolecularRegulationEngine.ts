/** @license SPDX-License-Identifier: Apache-2.0
 * P6 — molecular / gene / protein regulation substrate.
 * Models transcription, translation, receptor/channel trafficking, GPCR
 * second-messenger signalling, Ca2+ coupling and epigenetic regulation.
 */
export interface MolecularRegulationInput{dtMs:number;activity:number;calcium:number;dopamine:number;serotonin:number;acetylcholine:number;norepinephrine:number;glutamate:number;gaba:number;plasticitySignal:number;metabolicEnergy:number;stress:number;sleep:number;}
export interface MolecularRegulationState{timeMs:number;transcription:number;mrna:number;translation:number;proteinPool:number;epigeneticPlasticity:number;receptorTrafficking:number;gpcrSignal:number;secondMessenger:number;calciumSignal:number;channelExpression:number;proteinTurnover:number;genePlasticity:number;molecularClosure:number;}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau:number)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class MolecularRegulationEngine{
 private state:MolecularRegulationState={timeMs:0,transcription:0,mrna:0,translation:0,proteinPool:0,epigeneticPlasticity:0,receptorTrafficking:0,gpcrSignal:0,secondMessenger:0,calciumSignal:0,channelExpression:0,proteinTurnover:0,genePlasticity:0,molecularClosure:0};
 public step(i:MolecularRegulationInput):MolecularRegulationState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  const a=c(i.activity),ca=c(i.calcium),neu=c(.30*i.dopamine+.20*i.serotonin+.20*i.acetylcholine+.20*i.norepinephrine+.10*i.glutamate),energy=c(i.metabolicEnergy),stress=c(i.stress),sleep=c(i.sleep),plastic=c(i.plasticitySignal);
  const ep=c(.35*plastic+.20*neu+.20*sleep+.15*(1-stress)+.10*a);
  const tx=c(.30*a+.25*ep+.20*neu+.15*energy+.10*plastic);
  const mr=c(.65*tx+.20*energy+.15*(1-stress));
  const tr=c(.60*mr+.20*energy+.20*neu);
  const gp=c(.45*neu+.25*i.dopamine+.15*i.serotonin+.15*i.norepinephrine);
  const sm=c(.55*gp+.25*ca+.20*plastic);
  const cas=c(.65*ca+.20*i.glutamate+.15*a);
  const traf=c(.45*sm+.30*plastic+.15*i.acetylcholine+.10*energy);
  const chan=c(.45*traf+.25*mr+.20*ca+.10*energy);
  const turnover=c(.35*stress+.25*a+.20*(1-sleep)+.20*(1-energy));
  const gene=c(.30*ep+.25*tx+.20*tr+.15*traf+.10*plastic);
  this.state={timeMs:this.state.timeMs+i.dtMs,transcription:s(this.state.transcription,tx,i.dtMs,90),mrna:s(this.state.mrna,mr,i.dtMs,120),translation:s(this.state.translation,tr,i.dtMs,160),proteinPool:s(this.state.proteinPool,c(tr*(1-turnover*.45)),i.dtMs,220),epigeneticPlasticity:s(this.state.epigeneticPlasticity,ep,i.dtMs,300),receptorTrafficking:s(this.state.receptorTrafficking,traf,i.dtMs,70),gpcrSignal:s(this.state.gpcrSignal,gp,i.dtMs,30),secondMessenger:s(this.state.secondMessenger,sm,i.dtMs,20),calciumSignal:s(this.state.calciumSignal,cas,i.dtMs,15),channelExpression:s(this.state.channelExpression,chan,i.dtMs,240),proteinTurnover:s(this.state.proteinTurnover,turnover,i.dtMs,100),genePlasticity:s(this.state.genePlasticity,gene,i.dtMs,180),molecularClosure:c(.12*tx+.10*mr+.12*tr+.16*this.state.proteinPool+.12*ep+.12*traf+.10*gp+.08*sm+.08*chan)};
  return {...this.state};
 }
 public getState():MolecularRegulationState{return {...this.state}};
 public reset():void{this.state={timeMs:0,transcription:0,mrna:0,translation:0,proteinPool:0,epigeneticPlasticity:0,receptorTrafficking:0,gpcrSignal:0,secondMessenger:0,calciumSignal:0,channelExpression:0,proteinTurnover:0,genePlasticity:0,molecularClosure:0};}
}