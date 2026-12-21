/**
 * Phase 2 — Learning, consolidation and transfer substrate.
 *
 * Turns Phase 1 memory traces into an explicit learning loop:
 * encode -> retrieve -> evaluate -> correct -> consolidate -> space -> apply.
 * The engine is deliberately bounded so it can run inside the existing
 * OrganicBrain simulation without unbounded queues.
 */

import type { CognitiveMemoryState } from './CognitiveMemoryEngine';
import { ContinualLearningEngine, type ContinualLearningState } from './ContinualLearningEngine';
import { ActiveLearningSelectionEngine, type ActiveLearningSelectionState } from './ActiveLearningSelectionEngine';
import type { IntrinsicCuriosityState } from './IntrinsicCuriosityEngine';
import type { UnifiedMemoryState } from './UnifiedMemoryArchitectureEngine';
import type { ConversationKnowledgeAdaptationState } from './ConversationKnowledgeAdaptationEngine';
import {validateElapsedMs} from './elapsedTime';

export interface LearningTrace {
  id:string;
  concept:string;
  strength:number;
  retrievalCount:number;
  successfulRetrievals:number;
  errorCount:number;
  lastRetrievedMs:number;
  nextReviewMs:number;
  intervalMs:number;
  stability:number;
  transferScore:number;
  consolidated:boolean;
}

export interface LearningState {
  timeMs:number;
  encodingGain:number;
  retrievalPractice:number;
  consolidation:number;
  replayDrive:number;
  spacingReadiness:number;
  forgettingPressure:number;
  transferReadiness:number;
  interferenceRisk:number;
  learningEfficiency:number;
  traces:LearningTrace[];
  continual:ContinualLearningState;
  activeSelection:ActiveLearningSelectionState;
}

export interface LearningInput {
  dtMs:number;
  cognitive:CognitiveMemoryState;
  sleepFraction:number;
  attention:number;
  novelty:number;
  predictionError:number;
  reward:number;
  plasticity:number;
  semanticSimilarity:number;
  applicationSuccess:number;
  workingMemoryStability:number;
  curiosity?:IntrinsicCuriosityState;
  memory?:UnifiedMemoryState;
  adaptation?:ConversationKnowledgeAdaptationState;
}

const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=240)=>x+(t-x)*(1-Math.exp(-dt/tau));
const clean=(x:string)=>x.trim().slice(0,240);

export class LearningConsolidationEngine {
  private readonly maxTraces=200;
  private readonly continual=new ContinualLearningEngine();
  private readonly activeSelection=new ActiveLearningSelectionEngine();
  private state:LearningState={
    timeMs:0,encodingGain:0,retrievalPractice:0,consolidation:0,replayDrive:0,
    spacingReadiness:0,forgettingPressure:0,transferReadiness:0,interferenceRisk:0,
    learningEfficiency:0,traces:[],continual:this.continual.getState(),
    activeSelection:{timeMs:0,informationValue:0,uncertaintyReduction:0,learningOpportunity:0,attentionAllocation:0,explorationSelection:0,exploitationSelection:0,samplePriority:0,activeLearningStability:0},
  };

  public step(i:LearningInput):LearningState {
    const dt=validateElapsedMs(i.dtMs,this.state.timeMs);
    if(dt===0)return this.snapshot();
    this.state.timeMs+=dt;
    const sleep=c(i.sleepFraction), att=c(i.attention), novelty=c(i.novelty), error=c(i.predictionError);
    const reward=c(i.reward), plasticity=c(i.plasticity), transfer=c(i.applicationSuccess);
    const retrievals=i.cognitive.stats.retrievals;
    const successful=i.cognitive.stats.successfulRetrievals;
    const retrievalPractice=c(successful/Math.max(1,retrievals));
    const evidence=c(i.cognitive.stats.evidenceEvents/20);
    const correction=c(i.cognitive.stats.corrections/Math.max(1,i.cognitive.stats.errors));
    const encoding=c(.30*att+.25*novelty+.20*plasticity+.15*evidence+.10*reward);
    const replay=c(.50*sleep+.20*error+.15*novelty+.15*plasticity);
    const consolidation=c(.40*replay+.25*retrievalPractice+.20*(1-error)+.15*plasticity);
    const forgetting=c(.55*(1-consolidation)+.25*(1-retrievalPractice)+.20*(1-sleep));
    const spacing=c(.50*retrievalPractice+.25*consolidation+.25*(1-forgetting));
    const transferReady=c(.35*transfer+.25*retrievalPractice+.20*consolidation+.20*i.semanticSimilarity);
    this.state.continual=this.continual.step({
      dtMs:dt,newLearningSignal:novelty,existingMemoryStrength:retrievalPractice,
      predictionError:error,attention:att,plasticityGate:plasticity,
      consolidationGain:consolidation,replayDrive:replay,taskSimilarity:c(i.semanticSimilarity),
      interferencePressure:forgetting*.6,
    });
    if(i.curiosity&&i.memory&&i.adaptation){
      this.state.activeSelection=this.activeSelection.step({
        dtMs:dt,curiosity:i.curiosity,memory:i.memory,adaptation:i.adaptation,
        feedback:correction,confidence:c(1-error),
      });
    } else {
      this.state.activeSelection={...this.state.activeSelection,timeMs:this.state.timeMs};
    }
    const target={
      encodingGain:encoding,retrievalPractice,replayDrive:replay,consolidation,
      spacingReadiness:spacing,forgettingPressure:forgetting,transferReadiness:transferReady,
      interferenceRisk:this.state.continual.interferenceRisk,
      learningEfficiency:c(.35*encoding+.25*retrievalPractice+.20*consolidation+.20*transferReady),
    };
    for(const k of Object.keys(target) as (keyof typeof target)[]) this.state[k]=s(this.state[k],target[k],dt);
    this.syncTraces(i.cognitive, transfer);
    return this.snapshot();
  }

  private syncTraces(cognitive:CognitiveMemoryState, applicationSuccess:number):void {
    for(const ret of cognitive.retrievals.slice(0,20)){
      const item=cognitive.workingMemory.items.find(x=>x.id===ret.itemId);
      if(!item)continue;
      let trace=this.state.traces.find(x=>x.concept===item.text);
      if(!trace){
        trace={id:`learn-${item.id}`,concept:clean(item.text),strength:.35,retrievalCount:0,
          successfulRetrievals:0,errorCount:0,lastRetrievedMs:ret.createdAtMs,nextReviewMs:this.state.timeMs+60_000,
          intervalMs:60_000,stability:.25,transferScore:0,consolidated:false};
        this.state.traces.unshift(trace);
      }
      if(trace.lastRetrievedMs!==ret.createdAtMs){
        trace.retrievalCount++;
        if(ret.itemId)trace.successfulRetrievals++;
        trace.lastRetrievedMs=ret.createdAtMs;
        trace.strength=c(.65*trace.strength+.35*ret.confidence);
        trace.stability=c(.70*trace.stability+.30*this.state.consolidation);
        trace.intervalMs=Math.min(30*24*60*60*1000,Math.max(60_000,trace.intervalMs*(1.4+0.8*trace.stability)));
        trace.nextReviewMs=this.state.timeMs+trace.intervalMs;
        trace.consolidated=trace.stability>.65&&this.state.consolidation>.55;
      }
    }
    for(const err of cognitive.errors.slice(0,20)){
      const trace=this.state.traces.find(x=>x.concept===err.query||x.concept.includes(err.query));
      if(trace&&err.corrected)trace.errorCount=Math.max(trace.errorCount,1);
    }
    for(const trace of this.state.traces) {
      if(this.state.timeMs>trace.nextReviewMs) trace.strength=c(trace.strength*.995);
      trace.transferScore=c(.90*trace.transferScore+.10*applicationSuccess);
    }
    this.state.traces=this.state.traces.slice(0,this.maxTraces);
  }

  public getDueReviews(limit=12):LearningTrace[]{
    return this.state.traces.filter(x=>x.nextReviewMs<=this.state.timeMs).sort((a,b)=>a.nextReviewMs-b.nextReviewMs).slice(0,limit).map(x=>({...x}));
  }
  public snapshot():LearningState{
    return {...this.state,traces:this.state.traces.map(x=>({...x})),continual:{...this.state.continual},activeSelection:{...this.state.activeSelection}};
  }
  public reset():void{
    this.continual.reset(); this.activeSelection.reset();
    this.state={timeMs:0,encodingGain:0,retrievalPractice:0,consolidation:0,replayDrive:0,spacingReadiness:0,forgettingPressure:0,transferReadiness:0,interferenceRisk:0,learningEfficiency:0,traces:[],continual:this.continual.getState(),activeSelection:this.state.activeSelection};
  }
}
