/**
 * Phase 4 — Whole-brain integration layer 2.
 *
 * Deepens causal coupling among language, social cognition, prediction,
 * executive control, memory and the existing whole-brain loop.
 */
import type { LanguageSemanticState } from './LanguageSemanticProcessingEngine';
import type { SocialMentalizingState } from './SocialMentalizingEngine';
import type { PredictiveProcessingState } from './PredictiveProcessingEngine';
import type { ExecutiveControlState } from './ExecutiveControlEngine';
import type { WholeBrainIntegrationState } from './WholeBrainIntegrationEngine';

export interface WholeBrainIntegrationLayer2State {
  timeMs:number; languageSocialCoupling:number; predictiveExecutiveCoupling:number;
  memoryLanguageCoupling:number; socialEmotionCoupling:number; executiveActionCoupling:number;
  languagePredictionAlignment:number; socialPredictionAlignment:number; crossDomainCoherence:number;
  recurrentCrossDomainLoop:number; integrationGain:number;
}
export interface WholeBrainIntegrationLayer2Input {
  dtMs:number; language:LanguageSemanticState; social:SocialMentalizingState;
  predictive:PredictiveProcessingState; executive:ExecutiveControlState;
  wholeBrain:WholeBrainIntegrationState; memoryContext:number; emotionSalience:number;
  workspaceBroadcast:number; actionReadiness:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=140)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));
export class WholeBrainIntegrationLayer2Engine {
 private state:WholeBrainIntegrationLayer2State={
  timeMs:0,languageSocialCoupling:0,predictiveExecutiveCoupling:0,memoryLanguageCoupling:0,
  socialEmotionCoupling:0,executiveActionCoupling:0,languagePredictionAlignment:0,
  socialPredictionAlignment:0,crossDomainCoherence:0,recurrentCrossDomainLoop:0,integrationGain:0
 };
 public step(i:WholeBrainIntegrationLayer2Input):WholeBrainIntegrationLayer2State{
  const d=Math.max(.1,i.dtMs),l=i.language,s0=i.social,p=i.predictive,e=i.executive,w=i.wholeBrain;
  const memory=c(i.memoryContext),emotion=c(i.emotionSalience),broadcast=c(i.workspaceBroadcast),action=c(i.actionReadiness);
  const languageSocial=c(.30*l.contextualMeaning+.25*l.semanticAssociation+.20*s0.intentionInference+.15*s0.perspectiveTaking+.10*s0.socialDecisionContext);
  const predictiveExecutive=c(.30*(1-p.globalPredictionError)+.25*p.precisionGain+.20*e.cognitiveControl+.15*e.executiveGain+.10*e.inhibitoryControl);
  const memoryLanguage=c(.35*l.semanticActivation+.25*l.contextualMeaning+.20*memory+.10*broadcast+.10*l.semanticAssociation);
  const socialEmotion=c(.35*s0.socialDecisionContext+.25*s0.mentalizingDrive+.25*emotion+.15*(1-s0.socialPredictionError));
  const executiveAction=c(.35*e.executiveGain+.25*e.inhibitoryControl+.20*action+.20*e.goalMaintenance);
  const languagePrediction=c(1-p.languagePredictionError), socialPrediction=c(1-p.socialPredictionError);
  const coherence=c(.14*languageSocial+.14*predictiveExecutive+.12*memoryLanguage+.12*socialEmotion+.12*executiveAction+.10*languagePrediction+.10*socialPrediction+.08*w.wholeBrainCoherence+.08*broadcast);
  const loop=c(.20*languageSocial+.18*predictiveExecutive+.16*memoryLanguage+.16*socialEmotion+.14*executiveAction+.08*w.recurrentClosedLoop+.08*w.feedbackLearning);
  const gain=c(.35*coherence+.25*loop+.20*w.integrationStability+.10*(1-p.globalPredictionError)+.10*e.executiveGain);
  const target={timeMs:this.state.timeMs+d,languageSocialCoupling:languageSocial,predictiveExecutiveCoupling:predictiveExecutive,memoryLanguageCoupling:memoryLanguage,socialEmotionCoupling:socialEmotion,executiveActionCoupling:executiveAction,languagePredictionAlignment:languagePrediction,socialPredictionAlignment:socialPrediction,crossDomainCoherence:coherence,recurrentCrossDomainLoop:loop,integrationGain:gain};
  for(const k of Object.keys(target) as (keyof WholeBrainIntegrationLayer2State)[]) this.state[k]=k==='timeMs'?target[k]:s(this.state[k],target[k],d);
  return this.getState();
 }
 public getState():WholeBrainIntegrationLayer2State{return {...this.state};}
 public reset():void{this.state={timeMs:0,languageSocialCoupling:0,predictiveExecutiveCoupling:0,memoryLanguageCoupling:0,socialEmotionCoupling:0,executiveActionCoupling:0,languagePredictionAlignment:0,socialPredictionAlignment:0,crossDomainCoherence:0,recurrentCrossDomainLoop:0,integrationGain:0};}
}
