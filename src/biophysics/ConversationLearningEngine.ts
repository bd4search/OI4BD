import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { OrganicLanguageLearningState } from './OrganicLanguageLearningEngine';
export interface ConversationLearningState{timeMs:number;turnEncoding:number;contextTracking:number;speakerModel:number;dialoguePrediction:number;semanticIntegration:number;episodicDialogueMemory:number;socialLearning:number;conversationMemoryStability:number;}
export interface ConversationLearningInput{dtMs:number;inputSalience:number;language:OrganicLanguageLearningState;memory:UnifiedMemoryState;novelty:number;feedback:number;socialCue:number;turnCoherence:number;}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=140)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ConversationLearningEngine{
 private state:ConversationLearningState={timeMs:0,turnEncoding:0,contextTracking:0,speakerModel:0,dialoguePrediction:0,semanticIntegration:0,episodicDialogueMemory:0,socialLearning:0,conversationMemoryStability:0};
 public step(i:ConversationLearningInput):ConversationLearningState{
  const dt=Math.max(.1,i.dtMs);
  const t={timeMs:this.state.timeMs+dt,turnEncoding:c(.45*i.inputSalience+.30*i.turnCoherence+.25*i.language.languagePlasticity),contextTracking:c(.45*i.memory.working+.30*i.turnCoherence+.25*i.language.semanticGrounding),speakerModel:c(.45*i.socialCue+.30*i.memory.emotional+.25*i.novelty),dialoguePrediction:c(.45*i.turnCoherence+.30*i.language.compositionalLearning+.25*i.feedback),semanticIntegration:c(.45*i.memory.semantic+.30*i.language.semanticGrounding+.25*i.language.wordConceptBinding),episodicDialogueMemory:c(.45*i.memory.episodic+.30*i.memory.encodingGain+.25*i.inputSalience),socialLearning:c(.40*i.socialCue+.30*i.feedback+.30*i.language.languagePlasticity),conversationMemoryStability:c(.40*i.memory.unifiedMemoryStability+.25*i.memory.crossMemoryCoherence+.20*i.language.languageKnowledgeRetention+.15*i.turnCoherence)};
  for(const k of Object.keys(t) as (keyof ConversationLearningState)[])this.state[k]=s(this.state[k],t[k],dt);
  return {...this.state};
 }
 public reset():void{this.state={timeMs:0,turnEncoding:0,contextTracking:0,speakerModel:0,dialoguePrediction:0,semanticIntegration:0,episodicDialogueMemory:0,socialLearning:0,conversationMemoryStability:0};}
}
