import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { OrganicLanguageLearningState } from './OrganicLanguageLearningEngine';
import type { ContinuousConversationContextState } from './ContinuousConversationContextEngine';

export interface IntrinsicCuriosityState { timeMs:number; novelty:number; uncertainty:number; curiosityDrive:number; informationValue:number; attentionPriority:number; explorationPressure:number; intrinsicReward:number; curiosityStability:number; }
export interface IntrinsicCuriosityInput { dtMs:number; memory:UnifiedMemoryState; language:OrganicLanguageLearningState; context:ContinuousConversationContextState; predictionError:number; novelty:number; uncertainty:number; attention:number; learningProgress:number; homeostaticReserve:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=240)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class IntrinsicCuriosityEngine {
 private state:IntrinsicCuriosityState={timeMs:0,novelty:0,uncertainty:0,curiosityDrive:0,informationValue:0,attentionPriority:0,explorationPressure:0,intrinsicReward:0,curiosityStability:0};
 public step(i:IntrinsicCuriosityInput):IntrinsicCuriosityState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0) throw new Error('dtMs must be finite and non-negative');
  const dt=Math.max(.1,i.dtMs),pe=c(i.predictionError),nov=c(i.novelty),unc=c(i.uncertainty),att=c(i.attention),prog=c(i.learningProgress),home=c(i.homeostaticReserve);
  const t={timeMs:this.state.timeMs+dt,novelty:nov,uncertainty:unc,
   curiosityDrive:c(.35*nov+.30*unc+.20*pe+.15*(1-prog)),
   informationValue:c(.40*unc+.25*nov+.20*pe+.15*i.memory.crossMemoryCoherence),
   attentionPriority:c(.35*att+.30*nov+.20*unc+.15*i.context.unresolvedPrediction),
   explorationPressure:c(.40*nov+.25*unc+.20*(1-prog)+.15*(1-home)),
   intrinsicReward:c(.40*nov+.30*unc+.20*pe+.10*i.language.languagePlasticity),
   curiosityStability:c(.35*i.memory.unifiedMemoryStability+.25*i.language.languageKnowledgeRetention+.20*(1-pe)+.20*home)};
  for(const k of Object.keys(t) as (keyof IntrinsicCuriosityState)[]) this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt);
  return {...this.state};
 }
 public reset():void{this.state={timeMs:0,novelty:0,uncertainty:0,curiosityDrive:0,informationValue:0,attentionPriority:0,explorationPressure:0,intrinsicReward:0,curiosityStability:0};}
}
