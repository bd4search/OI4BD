import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { WorkingMemoryDynamicsState } from './WorkingMemoryDynamicsEngine';
import type { InformationGainState } from './InformationGainEngine';
import type { IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
export interface ActiveLearningState { timeMs:number; querySelection:number; samplingPriority:number; explorationSelection:number; uncertaintySampling:number; attentionReallocation:number; learningEfficiency:number; actionReadiness:number; activeLearningStability:number; }
export interface ActiveLearningInput { dtMs:number; memory:UnifiedMemoryState; working:WorkingMemoryDynamicsState; information:InformationGainState; curiosity:IntrinsicCuriosityState; uncertainty:number; goalRelevance:number; actionBias:number; attention:number; cognitiveLoad:number; novelty:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0)); const s=(x:number,t:number,dt:number,tau=300)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ActiveLearningEngine {
 private state:ActiveLearningState={timeMs:0,querySelection:0,samplingPriority:0,explorationSelection:0,uncertaintySampling:0,attentionReallocation:0,learningEfficiency:0,actionReadiness:0,activeLearningStability:0};
 public step(i:ActiveLearningInput):ActiveLearningState{
  if(!Number.isFinite(i.dtMs)||i.dtMs<0) throw new Error('dtMs must be finite and non-negative');
  const dt=Math.max(.1,i.dtMs),unc=c(i.uncertainty),goal=c(i.goalRelevance),att=c(i.attention),load=c(i.cognitiveLoad),nov=c(i.novelty);
  const t={timeMs:this.state.timeMs+dt,querySelection:c(.35*i.information.knowledgeGap+.25*i.information.informationGain+.20*goal+.20*i.curiosity.curiosityDrive),samplingPriority:c(.40*i.information.memoryEncodingPriority+.25*unc+.20*nov+.15*(1-load)),explorationSelection:c(.40*i.curiosity.explorationPressure+.25*i.information.informationGain+.20*i.information.modelUpdateDrive+.15*i.curiosity.attentionPriority),uncertaintySampling:c(.50*unc+.25*i.information.knowledgeGap+.25*i.curiosity.uncertainty),attentionReallocation:c(.35*i.curiosity.attentionPriority+.30*i.information.memoryEncodingPriority+.20*unc+.15*(1-load)),learningEfficiency:c(.35*i.information.predictionImprovement+.25*i.information.informationGain+.20*(1-load)+.20*i.information.gainStability),actionReadiness:c(.35*i.actionBias+.25*i.curiosity.explorationPressure+.20*goal+.20*att),activeLearningStability:c(.35*i.memory.unifiedMemoryStability+.25*i.working.broadcastReadiness+.20*i.information.gainStability+.20*(1-load))};
  for(const k of Object.keys(t) as (keyof ActiveLearningState)[]) this.state[k]=k==='timeMs'?t[k]:s(this.state[k],t[k],dt); return {...this.state};
 }
 public reset():void{this.state={timeMs:0,querySelection:0,samplingPriority:0,explorationSelection:0,uncertaintySampling:0,attentionReallocation:0,learningEfficiency:0,actionReadiness:0,activeLearningStability:0};}
}
