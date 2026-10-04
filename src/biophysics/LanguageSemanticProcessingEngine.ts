export interface LanguageSemanticState {
  auditoryPhonology:number; lexicalAccess:number; semanticActivation:number;
  syntacticIntegration:number; contextualMeaning:number; semanticAssociation:number;
  articulationPlanning:number;
}
export interface LanguageSemanticInput {
  dtMs:number; auditoryDrive:number; visualOrthographicDrive:number; lexicalCue:number;
  memoryContext:number; workspaceBroadcast:number; attention:number; recurrentCortex:number;
  goalStrength:number;
}
const c=(v:number)=>Math.max(0,Math.min(1,v));
const s=(x:number,t:number,dt:number,tau=80)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class LanguageSemanticProcessingEngine {
 private state:LanguageSemanticState={auditoryPhonology:0,lexicalAccess:0,semanticActivation:0,syntacticIntegration:0,contextualMeaning:0,semanticAssociation:0,articulationPlanning:0};
 public step(i:LanguageSemanticInput):LanguageSemanticState {
  const dt=Math.max(.1,i.dtMs);
  this.state.auditoryPhonology=s(this.state.auditoryPhonology,c(.65*i.auditoryDrive+.35*i.visualOrthographicDrive),dt);
  this.state.lexicalAccess=s(this.state.lexicalAccess,c(.55*this.state.auditoryPhonology+.25*i.lexicalCue+.20*i.attention),dt);
  this.state.semanticActivation=s(this.state.semanticActivation,c(.45*this.state.lexicalAccess+.30*i.memoryContext+.25*i.workspaceBroadcast),dt);
  this.state.syntacticIntegration=s(this.state.syntacticIntegration,c(.45*this.state.lexicalAccess+.25*i.recurrentCortex+.30*i.workspaceBroadcast),dt);
  this.state.contextualMeaning=s(this.state.contextualMeaning,c(.45*this.state.semanticActivation+.25*i.memoryContext+.30*i.goalStrength),dt);
  this.state.semanticAssociation=s(this.state.semanticAssociation,c(.55*this.state.contextualMeaning+.25*i.recurrentCortex+.20*i.workspaceBroadcast),dt);
  this.state.articulationPlanning=s(this.state.articulationPlanning,c(.55*this.state.semanticActivation+.25*i.goalStrength+.20*i.attention),dt);
  return this.getState();
 }
 public getState():LanguageSemanticState{return {...this.state};}
 public reset():void{this.state={auditoryPhonology:0,lexicalAccess:0,semanticActivation:0,syntacticIntegration:0,contextualMeaning:0,semanticAssociation:0,articulationPlanning:0};}
}