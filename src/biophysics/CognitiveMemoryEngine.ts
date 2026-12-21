/**
 * Phase 1: Organic AI cognitive memory substrate.
 *
 * This layer owns the cognitive bookkeeping that the biological engines
 * already model only as signals: bounded working memory, retrieval history,
 * evidence provenance, confidence/uncertainty and persistent error traces.
 *
 * It is intentionally independent of the live/deployment repo. Runtime
 * persistence is supplied by the host that keeps this engine instance alive.
 */

import { WorkingMemoryDynamicsEngine, type WorkingMemoryDynamicsState } from './WorkingMemoryDynamicsEngine';
import { UncertaintyConfidenceEngine, type UncertaintyConfidenceState } from './UncertaintyConfidenceEngine';
import { SelfEvaluationLearningEngine, type SelfEvaluationLearningState } from './SelfEvaluationLearningEngine';
import { validateElapsedMs } from './elapsedTime';

export interface CognitiveMemoryItem {
  id:string;
  text:string;
  salience:number;
  createdAtMs:number;
  lastAccessMs:number;
}

export interface WorkingMemorySnapshot {
  goal:string|null;
  focus:string|null;
  items:CognitiveMemoryItem[];
  constraints:string[];
  hypotheses:string[];
  updatedAtMs:number;
}

export interface RetrievalRecord {
  id:string;
  query:string;
  itemId:string|null;
  score:number;
  evidenceCount:number;
  confidence:number;
  uncertainty:number;
  createdAtMs:number;
}

export interface EvidenceRecord {
  id:string;
  sourceType:string;
  sourceTitle:string;
  sourceFingerprint:string;
  factCount:number;
  confidence:number;
  createdAtMs:number;
}

export interface ErrorMemoryRecord {
  id:string;
  query:string;
  expected:string;
  actual:string;
  note:string;
  retrievalId:string|null;
  corrected:boolean;
  createdAtMs:number;
}

export interface CognitiveMemoryStats {
  retrievals:number;
  successfulRetrievals:number;
  evidenceEvents:number;
  errors:number;
  corrections:number;
}

export interface CognitiveMemoryState {
  timeMs:number;
  workingMemory:WorkingMemorySnapshot;
  retrievals:RetrievalRecord[];
  evidence:EvidenceRecord[];
  errors:ErrorMemoryRecord[];
  confidence:UncertaintyConfidenceState;
  workingDynamics:WorkingMemoryDynamicsState;
  selfEvaluation:SelfEvaluationLearningState;
  stats:CognitiveMemoryStats;
}

export interface CognitiveStepInput {
  dtMs:number;
  incomingInformation:number;
  goalRelevance:number;
  attention:number;
  distractorLoad:number;
  prefrontalMaintenance:number;
  globalBroadcast:number;
  recurrentAmplification:number;
  novelty:number;
  capacityPressure:number;
  predictionError:number;
  worldPredictionError:number;
  memoryAccess:number;
  actionOutcome:number;
  confidenceEstimate:number;
  errorAwareness:number;
  policyAdaptation:number;
  strategyMonitoring:number;
  reward:number;
}

const clamp=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const clean=(x:string)=>x.trim().slice(0,500);
const tokens=(x:string)=>new Set(clean(x).toLowerCase().split(/[^a-z0-9_\u0980-\u09ff]+/u).filter(Boolean));
const overlap=(a:Set<string>,b:Set<string>)=>{if(!a.size||!b.size)return 0;let n=0;for(const x of a)if(b.has(x))n++;return n/Math.max(1,a.size);};

export class CognitiveMemoryEngine {
  private readonly maxWorkingItems=12;
  private readonly maxRetrievals=100;
  private readonly maxEvidence=200;
  private readonly maxErrors=100;

  private readonly workingDynamics=new WorkingMemoryDynamicsEngine();
  private readonly uncertaintyEngine=new UncertaintyConfidenceEngine();
  private readonly selfEvaluationEngine=new SelfEvaluationLearningEngine();

  private state:CognitiveMemoryState={
    timeMs:0,
    workingMemory:{goal:null,focus:null,items:[],constraints:[],hypotheses:[],updatedAtMs:0},
    retrievals:[],
    evidence:[],
    errors:[],
    confidence:this.uncertaintyEngine.step({dtMs:0,predictionError:0,confidenceEstimate:0,worldPredictionError:0,memoryAccess:0,actionOutcome:0,novelty:0}),
    workingDynamics:this.workingDynamics.getState(),
    selfEvaluation:this.selfEvaluationEngine.step({dtMs:0,errorAwareness:0,confidenceUpdating:0,actionOutcome:0,policyAdaptation:0,strategyMonitoring:0,uncertainty:0,reward:0}),
    stats:{retrievals:0,successfulRetrievals:0,evidenceEvents:0,errors:0,corrections:0},
  };

  public step(input:CognitiveStepInput):CognitiveMemoryState{
    const dt=validateElapsedMs(input.dtMs,this.state.timeMs);
    if(dt===0)return this.snapshot();
    this.state.timeMs+=dt;
    this.state.workingDynamics=this.workingDynamics.step({
      dtMs:dt,
      incomingInformation:clamp(input.incomingInformation),
      goalRelevance:clamp(input.goalRelevance),
      attention:clamp(input.attention),
      distractorLoad:clamp(input.distractorLoad),
      prefrontalMaintenance:clamp(input.prefrontalMaintenance),
      globalBroadcast:clamp(input.globalBroadcast),
      recurrentAmplification:clamp(input.recurrentAmplification),
      novelty:clamp(input.novelty),
      capacityPressure:clamp(input.capacityPressure),
    });
    this.state.confidence=this.uncertaintyEngine.step({
      dtMs:dt,
      predictionError:clamp(input.predictionError),
      confidenceEstimate:clamp(input.confidenceEstimate),
      worldPredictionError:clamp(input.worldPredictionError),
      memoryAccess:clamp(input.memoryAccess),
      actionOutcome:clamp(input.actionOutcome),
      novelty:clamp(input.novelty),
    });
    this.state.selfEvaluation=this.selfEvaluationEngine.step({
      dtMs:dt,
      errorAwareness:clamp(input.errorAwareness),
      confidenceUpdating:this.state.confidence.confidenceUpdating,
      actionOutcome:clamp(input.actionOutcome),
      policyAdaptation:clamp(input.policyAdaptation),
      strategyMonitoring:clamp(input.strategyMonitoring),
      uncertainty:this.state.confidence.epistemicUncertainty,
      reward:clamp(input.reward),
    });
    return this.snapshot();
  }

  public updateWorkingMemory(input:{goal?:string|null;focus?:string|null;items?:string[];constraints?:string[];hypotheses?:string[]}):WorkingMemorySnapshot{
    const now=this.state.timeMs;
    const items=(input.items??[]).map(text=>clean(text)).filter(Boolean).slice(0,this.maxWorkingItems).map((text,index)=>({
      id:`wm-${now}-${index}`,text,salience:1,createdAtMs:now,lastAccessMs:now,
    }));
    this.state.workingMemory={
      goal:input.goal===undefined?this.state.workingMemory.goal:clean(input.goal??'')||null,
      focus:input.focus===undefined?this.state.workingMemory.focus:clean(input.focus??'')||null,
      items:items.length?items:this.state.workingMemory.items,
      constraints:(input.constraints??this.state.workingMemory.constraints).map(clean).filter(Boolean).slice(0,12),
      hypotheses:(input.hypotheses??this.state.workingMemory.hypotheses).map(clean).filter(Boolean).slice(0,12),
      updatedAtMs:now,
    };
    return {...this.state.workingMemory,items:[...this.state.workingMemory.items],constraints:[...this.state.workingMemory.constraints],hypotheses:[...this.state.workingMemory.hypotheses]};
  }

  public addWorkingItem(text:string,salience=1):CognitiveMemoryItem{
    const now=this.state.timeMs;
    const item={id:`wm-${now}-${Math.random().toString(36).slice(2,8)}`,text:clean(text),salience:clamp(salience),createdAtMs:now,lastAccessMs:now};
    this.state.workingMemory.items=[item,...this.state.workingMemory.items.filter(x=>x.text!==item.text)].slice(0,this.maxWorkingItems);
    this.state.workingMemory.updatedAtMs=now;
    return {...item};
  }

  public learnEvidence(input:{sourceType:string;sourceTitle:string;sourceFingerprint:string;factCount:number;confidence?:number}):EvidenceRecord{
    const record:EvidenceRecord={
      id:`ev-${this.state.timeMs}-${this.state.stats.evidenceEvents+1}`,
      sourceType:clean(input.sourceType),
      sourceTitle:clean(input.sourceTitle),
      sourceFingerprint:clean(input.sourceFingerprint),
      factCount:Math.max(0,Math.floor(input.factCount)),
      confidence:clamp(input.confidence??0.75),
      createdAtMs:this.state.timeMs,
    };
    this.state.evidence=[record,...this.state.evidence].slice(0,this.maxEvidence);
    this.state.stats.evidenceEvents++;
    return {...record};
  }

  public retrieve(query:string):{item:CognitiveMemoryItem|null;record:RetrievalRecord}{
    const q=tokens(query);
    let best:CognitiveMemoryItem|null=null;
    let bestScore=0;
    for(const item of this.state.workingMemory.items){
      const score=overlap(q,tokens(item.text))*.75+item.salience*.25;
      if(score>bestScore){bestScore=score;best=item;}
    }
    if(best)best.lastAccessMs=this.state.timeMs;
    const evidenceCount=this.state.evidence.length;
    const confidence=clamp(bestScore*(0.65+0.35*Math.min(1,evidenceCount/10)));
    const record:RetrievalRecord={
      id:`ret-${this.state.timeMs}-${this.state.stats.retrievals+1}`,
      query:clean(query),itemId:best?.id??null,score:bestScore,evidenceCount,
      confidence,uncertainty:1-confidence,createdAtMs:this.state.timeMs,
    };
    this.state.retrievals=[record,...this.state.retrievals].slice(0,this.maxRetrievals);
    this.state.stats.retrievals++;
    if(best)this.state.stats.successfulRetrievals++;
    return {item:best?{...best}:null,record:{...record}};
  }

  public recordError(input:{query:string;expected:string;actual:string;note?:string;retrievalId?:string|null;corrected?:boolean}):ErrorMemoryRecord{
    const record:ErrorMemoryRecord={
      id:`err-${this.state.timeMs}-${this.state.stats.errors+1}`,
      query:clean(input.query),expected:clean(input.expected),actual:clean(input.actual),
      note:clean(input.note??''),retrievalId:input.retrievalId??null,corrected:Boolean(input.corrected),createdAtMs:this.state.timeMs,
    };
    this.state.errors=[record,...this.state.errors].slice(0,this.maxErrors);
    this.state.stats.errors++;
    if(record.corrected)this.state.stats.corrections++;
    return {...record};
  }

  public correctError(errorId:string,note=''):boolean{
    const error=this.state.errors.find(x=>x.id===errorId);
    if(!error)return false;
    if(!error.corrected)this.state.stats.corrections++;
    error.corrected=true;
    if(note)error.note=clean(note);
    return true;
  }

  public snapshot():CognitiveMemoryState{
    return {
      ...this.state,
      workingMemory:{...this.state.workingMemory,items:this.state.workingMemory.items.map(x=>({...x})),constraints:[...this.state.workingMemory.constraints],hypotheses:[...this.state.workingMemory.hypotheses]},
      retrievals:this.state.retrievals.map(x=>({...x})),
      evidence:this.state.evidence.map(x=>({...x})),
      errors:this.state.errors.map(x=>({...x})),
      confidence:{...this.state.confidence},
      workingDynamics:{...this.state.workingDynamics},
      selfEvaluation:{...this.state.selfEvaluation},
      stats:{...this.state.stats},
    };
  }

  public reset():void{
    this.workingDynamics.reset();
    this.uncertaintyEngine.reset();
    this.selfEvaluationEngine.reset();
    this.state={
      timeMs:0,
      workingMemory:{goal:null,focus:null,items:[],constraints:[],hypotheses:[],updatedAtMs:0},
      retrievals:[],evidence:[],errors:[],
      confidence:this.uncertaintyEngine.step({dtMs:0,predictionError:0,confidenceEstimate:0,worldPredictionError:0,memoryAccess:0,actionOutcome:0,novelty:0}),
      workingDynamics:this.workingDynamics.getState(),
      selfEvaluation:this.selfEvaluationEngine.step({dtMs:0,errorAwareness:0,confidenceUpdating:0,actionOutcome:0,policyAdaptation:0,strategyMonitoring:0,uncertainty:0,reward:0}),
      stats:{retrievals:0,successfulRetrievals:0,evidenceEvents:0,errors:0,corrections:0},
    };
  }
}
