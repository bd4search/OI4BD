export interface SocialMentalizingState {
  socialPerception:number; agentRepresentation:number; intentionInference:number;
  beliefInference:number; perspectiveTaking:number; socialPredictionError:number;
  mentalizingDrive:number; socialDecisionContext:number;
}
export interface SocialMentalizingInput {
  dtMs:number; sensorySocialCue:number; languageContext:number; defaultModeDrive:number;
  prefrontalControl:number; amygdalaSalience:number; attention:number; memoryContext:number;
  selfRelevance:number; externalOutcome:number;
}
const c=(v:number)=>Math.max(0,Math.min(1,v));
const s=(x:number,t:number,dt:number,tau=100)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class SocialMentalizingEngine {
 private state:SocialMentalizingState={socialPerception:0,agentRepresentation:0,intentionInference:0,beliefInference:0,perspectiveTaking:0,socialPredictionError:0,mentalizingDrive:0,socialDecisionContext:0};
 public step(i:SocialMentalizingInput):SocialMentalizingState{
  const dt=Math.max(.1,i.dtMs);
  this.state.socialPerception=s(this.state.socialPerception,c(.55*i.sensorySocialCue+.25*i.languageContext+.20*i.attention),dt);
  this.state.agentRepresentation=s(this.state.agentRepresentation,c(.45*this.state.socialPerception+.30*i.memoryContext+.25*i.defaultModeDrive),dt);
  this.state.intentionInference=s(this.state.intentionInference,c(.45*this.state.agentRepresentation+.30*i.prefrontalControl+.25*i.languageContext),dt);
  this.state.beliefInference=s(this.state.beliefInference,c(.45*this.state.intentionInference+.30*i.defaultModeDrive+.25*i.memoryContext),dt);
  this.state.perspectiveTaking=s(this.state.perspectiveTaking,c(.50*this.state.beliefInference+.25*i.prefrontalControl+.25*i.selfRelevance),dt);
  const predicted=c(.55*this.state.intentionInference+.25*this.state.beliefInference+.20*i.amygdalaSalience);
  this.state.socialPredictionError=s(this.state.socialPredictionError,Math.abs(i.externalOutcome-predicted),dt);
  this.state.mentalizingDrive=s(this.state.mentalizingDrive,c(.40*this.state.perspectiveTaking+.30*this.state.socialPredictionError+.30*i.attention),dt);
  this.state.socialDecisionContext=s(this.state.socialDecisionContext,c(.45*this.state.mentalizingDrive+.30*i.amygdalaSalience+.25*i.prefrontalControl),dt);
  return this.getState();
 }
 public getState():SocialMentalizingState{return {...this.state};}
 public reset():void{this.state={socialPerception:0,agentRepresentation:0,intentionInference:0,beliefInference:0,perspectiveTaking:0,socialPredictionError:0,mentalizingDrive:0,socialDecisionContext:0};}
}