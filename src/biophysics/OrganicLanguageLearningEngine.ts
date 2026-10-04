import type { LanguageSemanticState } from './LanguageSemanticProcessingEngine';
import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
export interface OrganicLanguageLearningState{timeMs:number;phonologyLearning:number;lexiconLearning:number;grammarLearning:number;semanticGrounding:number;wordConceptBinding:number;compositionalLearning:number;languagePlasticity:number;languageKnowledgeRetention:number;}
export interface OrganicLanguageLearningInput{dtMs:number;language:LanguageSemanticState;memory:UnifiedMemoryState;exposure:number;feedback:number;novelty:number;attention:number;reward:number;}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=160)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class OrganicLanguageLearningEngine{
 private state:OrganicLanguageLearningState={timeMs:0,phonologyLearning:0,lexiconLearning:0,grammarLearning:0,semanticGrounding:0,wordConceptBinding:0,compositionalLearning:0,languagePlasticity:0,languageKnowledgeRetention:0};
 public step(i:OrganicLanguageLearningInput):OrganicLanguageLearningState{
  const dt=Math.max(.1,i.dtMs),ex=c(i.exposure),fb=c(i.feedback),att=c(i.attention),rew=c(i.reward);
  const t={timeMs:this.state.timeMs+dt,phonologyLearning:c(.55*i.language.auditoryPhonology+.25*ex+.20*att),lexiconLearning:c(.45*i.language.lexicalAccess+.30*ex+.25*i.memory.semantic),grammarLearning:c(.50*i.language.syntacticIntegration+.25*fb+.25*i.language.semanticAssociation),semanticGrounding:c(.50*i.language.contextualMeaning+.30*i.memory.semantic+.20*ex),wordConceptBinding:c(.45*i.language.semanticAssociation+.35*i.memory.semantic+.20*rew),compositionalLearning:c(.45*i.language.syntacticIntegration+.35*i.language.semanticAssociation+.20*fb),languagePlasticity:c(.30*ex+.25*fb+.20*att+.15*rew+.10*i.novelty),languageKnowledgeRetention:c(.40*i.memory.semantic+.25*i.memory.unifiedMemoryStability+.20*ex+.15*rew)};
  for(const k of Object.keys(t) as (keyof OrganicLanguageLearningState)[])this.state[k]=s(this.state[k],t[k],dt);
  return {...this.state};
 }
 public reset():void{this.state={timeMs:0,phonologyLearning:0,lexiconLearning:0,grammarLearning:0,semanticGrounding:0,wordConceptBinding:0,compositionalLearning:0,languagePlasticity:0,languageKnowledgeRetention:0};}
}
