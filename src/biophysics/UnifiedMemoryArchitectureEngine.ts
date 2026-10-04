import type { DistributedEngramState } from './DistributedEngramEngine';
import type { EpisodicMemoryState } from './EpisodicMemoryDynamicsEngine';
import type { WorkingMemoryDynamicsState } from './WorkingMemoryDynamicsEngine';
import type { ProceduralSkillState } from './ProceduralSkillLearningEngine';
import type { LanguageSemanticState } from './LanguageSemanticProcessingEngine';

export interface UnifiedMemoryState {
 timeMs:number; episodic:number; semantic:number; working:number; procedural:number; emotional:number;
 encodingGain:number; retrievalGain:number; crossMemoryCoherence:number; unifiedMemoryStability:number;
}
export interface UnifiedMemoryInput {
 dtMs:number; engram:DistributedEngramState; episodic:EpisodicMemoryState; working:WorkingMemoryDynamicsState;
 procedural:ProceduralSkillState; language:LanguageSemanticState; emotionalSalience:number; attention:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class UnifiedMemoryArchitectureEngine {
 private timeMs=0;
 public step(i:UnifiedMemoryInput):UnifiedMemoryState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
  this.timeMs+=i.dtMs;
  const episodic=c(.45*i.episodic.episodicStrength+.35*i.engram.distributedRecallPriming+.20*i.episodic.contextBinding);
  const semantic=c(.45*i.language.semanticAssociation+.30*i.language.contextualMeaning+.25*i.engram.biochemicalPersistence);
  const working=c(.55*i.working.workingMemoryStability+.25*i.working.activeRepresentation+.20*i.working.broadcastReadiness);
  const procedural=c(.45*i.procedural.skillConsolidation+.35*i.procedural.automaticity+.20*i.procedural.striatalSkillEncoding);
  const emotional=c(.60*i.emotionalSalience+.25*i.engram.allocationStrength+.15*i.episodic.noveltySignal);
  const encoding=c(.25*episodic+.20*semantic+.20*working+.15*procedural+.20*i.attention);
  const retrieval=c(.25*episodic+.25*semantic+.20*working+.15*procedural+.15*i.engram.distributedRecallPriming);
  const coherence=c((episodic+semantic+working+procedural+emotional)/5);
  const stability=c(.35*i.engram.structuralStability+.25*i.engram.biochemicalPersistence+.20*coherence+.20*i.working.workingMemoryStability);
  return {timeMs:this.timeMs,episodic,semantic,working,procedural,emotional,encodingGain:encoding,retrievalGain:retrieval,crossMemoryCoherence:coherence,unifiedMemoryStability:stability};
 }
 public reset():void{this.timeMs=0;}
}
