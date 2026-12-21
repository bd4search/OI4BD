/**
 * Phase 3 — Metacognition, reasoning and decision substrate.
 *
 * Provides an explicit loop for:
 * hypothesis -> evidence -> uncertainty -> alternative generation ->
 * contradiction check -> decision -> outcome -> strategy update.
 *
 * This is a bounded reasoning control layer, not a claim of human-level AGI.
 */

import type { CognitiveMemoryState } from './CognitiveMemoryEngine';
import type { LearningState } from './LearningConsolidationEngine';
import { CognitiveFlexibilityEngine, type CognitiveFlexibilityState } from './CognitiveFlexibilityEngine';
import { validateElapsedMs } from './elapsedTime';

export interface HypothesisRecord {
  id:string;
  statement:string;
  evidenceFor:number;
  evidenceAgainst:number;
  confidence:number;
  uncertainty:number;
  alternatives:number;
  tested:boolean;
  createdAtMs:number;
}

export interface DecisionRecord {
  id:string;
  question:string;
  selected:string;
  confidence:number;
  expectedValue:number;
  risk:number;
  reversible:boolean;
  createdAtMs:number;
}

export interface ReasoningState {
  timeMs:number;
  metacognitiveAwareness:number;
  epistemicCalibration:number;
  contradictionSensitivity:number;
  alternativeGeneration:number;
  causalReasoning:number;
  criticalThinking:number;
  decisionQuality:number;
  explorationExploitationBalance:number;
  strategyUpdate:number;
  cognitiveFlexibility:CognitiveFlexibilityState;
  hypotheses:HypothesisRecord[];
  decisions:DecisionRecord[];
}

export interface ReasoningInput {
  dtMs:number;
  cognitive:CognitiveMemoryState;
  learning:LearningState;
  predictionError:number;
  attention:number;
  workingMemoryStability:number;
  curiosity:number;
  goalClarity:number;
  evidenceQuality:number;
  contradictionSignal:number;
  outcomeQuality:number;
  riskTolerance:number;
  actionCompetition:number;
}

const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=180)=>x+(t-x)*(1-Math.exp(-dt/tau));
const clean=(x:string)=>x.trim().slice(0,300);

export class MetacognitiveReasoningEngine {
  private readonly flexibility=new CognitiveFlexibilityEngine();
  private state:ReasoningState={
    timeMs:0,metacognitiveAwareness:0,epistemicCalibration:.5,contradictionSensitivity:0,
    alternativeGeneration:0,causalReasoning:0,criticalThinking:0,decisionQuality:0,
    explorationExploitationBalance:.5,strategyUpdate:0,cognitiveFlexibility:this.flexibility.getState(),
    hypotheses:[],decisions:[],
  };

  public step(i:ReasoningInput):ReasoningState {
    const dt=validateElapsedMs(i.dtMs,this.state.timeMs);
    if(dt===0)return this.snapshot();
    this.state.timeMs+=dt;
    const error=c(i.predictionError),att=c(i.attention),wm=c(i.workingMemoryStability);
    const evidence=c(i.evidenceQuality), contradiction=c(i.contradictionSignal);
    const goal=c(i.goalClarity), outcome=c(i.outcomeQuality);
    const uncertainty=c(i.cognitive.stats.errors/Math.max(1,i.cognitive.stats.retrievals));
    const metacog=c(.35*(1-error)+.25*evidence+.20*wm+.20*(1-uncertainty));
    const calibration=c(.45*(1-Math.abs((1-error)-evidence))+.30*(1-uncertainty)+.25*i.learning.consolidation);
    const alternatives=c(.40*i.curiosity+.25*wm+.20*(1-goal)+.15*contradiction);
    const causal=c(.35*evidence+.25*i.learning.transferReadiness+.20*(1-error)+.20*goal);
    const critical=c(.35*contradiction+.30*evidence+.20*alternatives+.15*metacog);
    const decision=c(.35*critical+.25*goal+.20*outcome+.20*(1-error));
    const balance=c(.50*i.curiosity+.30*(1-i.actionCompetition)+.20*(1-i.riskTolerance));
    const strategy=c(.35*metacog+.25*critical+.20*(1-error)+.20*i.learning.continual.adaptiveCapacity);
    this.state.cognitiveFlexibility=this.flexibility.step({
      dtMs:dt,setShifting:alternatives,goalStrength:goal,workingMemoryStability:wm,
      distractorLoad:1-att,predictionError:error,exploration:i.curiosity,
      attention:att,actionCompetition:i.actionCompetition,learningGate:i.learning.encodingGain,
    });
    const target={
      metacognitiveAwareness:metacog,epistemicCalibration:calibration,
      contradictionSensitivity:contradiction,alternativeGeneration:alternatives,
      causalReasoning:causal,criticalThinking:critical,decisionQuality:decision,
      explorationExploitationBalance:balance,strategyUpdate:strategy,
    };
    for(const k of Object.keys(target) as (keyof typeof target)[])this.state[k]=s(this.state[k],target[k],dt);
    return this.snapshot();
  }

  public proposeHypothesis(statement:string):HypothesisRecord{
    const h:HypothesisRecord={
      id:`hyp-${this.state.timeMs}-${this.state.hypotheses.length+1}`,
      statement:clean(statement),evidenceFor:0,evidenceAgainst:0,
      confidence:this.state.epistemicCalibration,uncertainty:1-this.state.epistemicCalibration,
      alternatives:Math.round(this.state.alternativeGeneration*3),tested:false,createdAtMs:this.state.timeMs,
    };
    this.state.hypotheses=[h,...this.state.hypotheses].slice(0,100);
    return {...h};
  }

  public evaluateHypothesis(id:string,input:{evidenceFor:number;evidenceAgainst:number;quality:number;tested?:boolean}):HypothesisRecord|null{
    const h=this.state.hypotheses.find(x=>x.id===id);
    if(!h)return null;
    const quality=c(input.quality),support=c(input.evidenceFor),against=c(input.evidenceAgainst);
    h.evidenceFor=support; h.evidenceAgainst=against; h.tested=input.tested??true;
    const net=support*(.55+.45*quality)-against*(.55+.45*quality);
    h.confidence=c(.50+net*.50);
    h.uncertainty=c(1-h.confidence);
    return {...h};
  }

  public makeDecision(input:{question:string;options:string[];values?:number[];risks?:number[];reversible?:boolean}):DecisionRecord{
    const options=input.options.map(clean).filter(Boolean).slice(0,8);
    const values=input.values??options.map(()=>this.state.decisionQuality);
    const risks=input.risks??options.map(()=>1-this.state.epistemicCalibration);
    let best=0,bestScore=-Infinity;
    for(let n=0;n<options.length;n++){
      const score=c(values[n]??0)*(.70+.30*this.state.criticalThinking)-c(risks[n]??0)*(.50+.50*(1-(input.reversible??true?1:0)));
      if(score>bestScore){bestScore=score;best=n;}
    }
    const record:DecisionRecord={
      id:`dec-${this.state.timeMs}-${this.state.decisions.length+1}`,
      question:clean(input.question),selected:options[best]??'no-action',
      confidence:c(this.state.decisionQuality*.7+this.state.epistemicCalibration*.3),
      expectedValue:c(bestScore),risk:c(risks[best]??0),
      reversible:input.reversible??true,createdAtMs:this.state.timeMs,
    };
    this.state.decisions=[record,...this.state.decisions].slice(0,100);
    return {...record};
  }

  public recordOutcome(decisionId:string,outcome:number):boolean{
    const decision=this.state.decisions.find(x=>x.id===decisionId);
    if(!decision)return false;
    const quality=c(outcome);
    this.state.strategyUpdate=c(.80*this.state.strategyUpdate+.20*Math.abs(quality-decision.confidence));
    decision.confidence=c(.85*decision.confidence+.15*quality);
    return true;
  }

  public snapshot():ReasoningState{
    return {...this.state,cognitiveFlexibility:{...this.state.cognitiveFlexibility},
      hypotheses:this.state.hypotheses.map(x=>({...x})),decisions:this.state.decisions.map(x=>({...x}))};
  }
  public reset():void{
    this.flexibility.reset();
    this.state={timeMs:0,metacognitiveAwareness:0,epistemicCalibration:.5,contradictionSensitivity:0,
      alternativeGeneration:0,causalReasoning:0,criticalThinking:0,decisionQuality:0,
      explorationExploitationBalance:.5,strategyUpdate:0,cognitiveFlexibility:this.flexibility.getState(),
      hypotheses:[],decisions:[]};
  }
}
