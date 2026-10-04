export interface NociceptiveProcessingState {
  thermalNociception:number; mechanicalNociception:number; chemicalNociception:number;
  peripheralNociceptiveDrive:number; spinalRelayDrive:number; thalamicPainDrive:number;
  corticalPainSalience:number; painIntensity:number; threatPredictionError:number;
  descendingModulation:number; protectiveMotorDrive:number;
}
export interface NociceptiveProcessingInput {
  dtMs:number; thermal:number; mechanical:number; chemical:number; tissueThreat:number;
  attentionGain:number; amygdalaSalience:number; descendingInhibition:number; prediction:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=65)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class NociceptiveProcessingEngine {
 private state:NociceptiveProcessingState={thermalNociception:0,mechanicalNociception:0,chemicalNociception:0,peripheralNociceptiveDrive:0,spinalRelayDrive:0,thalamicPainDrive:0,corticalPainSalience:0,painIntensity:0,threatPredictionError:0,descendingModulation:.15,protectiveMotorDrive:0};
 public step(i:NociceptiveProcessingInput):NociceptiveProcessingState {
  const dt=Math.max(.1,i.dtMs), attention=.5+.5*c(i.attentionGain);
  this.state.thermalNociception=s(this.state.thermalNociception,c(i.thermal),dt);
  this.state.mechanicalNociception=s(this.state.mechanicalNociception,c(i.mechanical),dt);
  this.state.chemicalNociception=s(this.state.chemicalNociception,c(i.chemical),dt);
  const peripheral=c(.38*this.state.thermalNociception+.37*this.state.mechanicalNociception+.25*this.state.chemicalNociception);
  this.state.peripheralNociceptiveDrive=s(this.state.peripheralNociceptiveDrive,peripheral,dt);
  this.state.descendingModulation=s(this.state.descendingModulation,c(.65*i.descendingInhibition+.35*(1-i.amygdalaSalience*.5)),dt);
  const spinal=c(this.state.peripheralNociceptiveDrive*(1-.55*this.state.descendingModulation));
  this.state.spinalRelayDrive=s(this.state.spinalRelayDrive,spinal,dt);
  this.state.thalamicPainDrive=s(this.state.thalamicPainDrive,c(.8*this.state.spinalRelayDrive+.2*i.amygdalaSalience),dt);
  this.state.corticalPainSalience=s(this.state.corticalPainSalience,c(this.state.thalamicPainDrive*(.65+.35*attention)+.25*i.tissueThreat),dt);
  this.state.painIntensity=s(this.state.painIntensity,c(this.state.corticalPainSalience),dt);
  this.state.threatPredictionError=s(this.state.threatPredictionError,Math.abs(this.state.painIntensity-c(i.prediction)),dt);
  this.state.protectiveMotorDrive=s(this.state.protectiveMotorDrive,c(.65*this.state.painIntensity+.35*this.state.threatPredictionError),dt);
  return this.getState();
 }
 public getState():NociceptiveProcessingState{return {...this.state};}
 public reset():void{this.state={thermalNociception:0,mechanicalNociception:0,chemicalNociception:0,peripheralNociceptiveDrive:0,spinalRelayDrive:0,thalamicPainDrive:0,corticalPainSalience:0,painIntensity:0,threatPredictionError:0,descendingModulation:.15,protectiveMotorDrive:0};}
}
