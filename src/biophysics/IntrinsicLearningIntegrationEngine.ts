import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { MemoryReconsolidationState } from './MemoryReconsolidationForgettingEngine';
import type { IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
import type { InformationGainState } from './InformationGainEngine';
import type { ActiveLearningState } from './ActiveLearningEngine';
export interface IntrinsicLearningIntegrationState { timeMs:number; intrinsicLearningDrive:number; curiosityMemoryCoupling:number; explorationLearningCoupling:number; plasticityRecruitment:number; schemaFormation:number; longTermKnowledgeGrowth:number; intrinsicLearningStability:number; }
export interface IntrinsicLearningIntegrationInput { dtMs:number; memory:UnifiedMemoryState; reconsolidation:MemoryReconsolidationState; curiosity:IntrinsicCuriosityState; information:InformationGainState; active:ActiveLearningState; languagePlasticity:number; predictionError:number; sleepConsolidation:number; homeostaticReserve:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)); const s=(x:number,t:number,dt:number,tau=220)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class IntrinsicLearningIntegrationEngine {
 private state:IntrinsicLearningIntegrationState={timeMs:0,intrinsicLearningDrive:0,curiosityMemoryCoupling:0,explorationLearningCoupling:0,plasticityRecruitment:0,schemaFormation:0,longTermKnowledgeGrowth:0,intrinsicLearningStability:0};
 public step(i:IntrinsicLearningIntegrationInput):IntrinsicLearningIntegrationState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0) throw new Error('dtMs must be finite and non-negative');
  const dt=Math.max(.1,i.dtMs),pe=c(i.predictionError),sleep=c(i.sleepConsolidation),home=c(i.homeostaticReserve);
  const t={timeMs:this.state.timeMs+dt,intrinsicLearningDrive:c(.30*i.curiosity.curiosityDrive+.25*i.information.informationGain+.25*i.active.learningEfficiency+.20*i.curiosity.intrinsicReward),curiosityMemoryCoupling:c(.50*i.curiosity.informationValue+.25*i.curiosity.intrinsicReward+.15*i.reconsolidation.memoryUpdating+.10*i.memory.crossMemoryCoherence),explorationLearningCoupling:c(.35*i.active.explorationSelection+.25*i.information.modelUpdateDrive+.20*i.active.learningEfficiency+.20*i.curiosity.explorationPressure),plasticityRecruitment:c(.30*i.curiosity.intrinsicReward+.25*pe+.20*i.information.modelUpdateDrive+.15*i.languagePlasticity+.10*(1-home)),schemaFormation:c(.30*i.information.semanticExpansion+.25*i.information.predictionImprovement+.20*i.active.learningEfficiency+.15*i.memory.semantic+.10*i.reconsolidation.retainedMemoryStrength),longTermKnowledgeGrowth:c(.35*i.information.semanticExpansion+.25*i.information.informationGain+.15*i.reconsolidation.retainedMemoryStrength+.15*sleep+.10*i.active.learningEfficiency),intrinsicLearningStability:c(.35*i.memory.unifiedMemoryStability+.25*i.reconsolidation.interferenceResistance+.20*home+.20*(1-pe))};
  for(const k of Object.keys(t) as (keyof IntrinsicLearningIntegrationState)[]) this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt); return {...this.state};
 }
 public reset():void{this.state={timeMs:0,intrinsicLearningDrive:0,curiosityMemoryCoupling:0,explorationLearningCoupling:0,plasticityRecruitment:0,schemaFormation:0,longTermKnowledgeGrowth:0,intrinsicLearningStability:0};}
}
