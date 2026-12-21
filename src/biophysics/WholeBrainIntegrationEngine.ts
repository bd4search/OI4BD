/**
 * Phase 4 — Whole-brain integration.
 *
 * This engine does not add another isolated brain subsystem. It closes the
 * causal loop between the existing biological, cognitive, learning and
 * reasoning layers:
 *
 * perception -> attention -> global broadcast -> memory/emotion
 * -> prediction/reasoning -> executive decision -> action/body
 * -> outcome/error/reward -> learning -> recurrent update.
 *
 * It is an integration controller, not a claim that the simulation is a
 * human-scale biological brain.
 */

import type { CognitiveMemoryState } from './CognitiveMemoryEngine';
import type { LearningState } from './LearningConsolidationEngine';
import type { ReasoningState } from './MetacognitiveReasoningEngine';
import { validateElapsedMs } from './elapsedTime';

export interface WholeBrainIntegrationState {
  timeMs:number;
  perceptionIntegration:number;
  attentionSelection:number;
  globalBroadcast:number;
  memoryContext:number;
  emotionMotivation:number;
  predictiveAlignment:number;
  executiveControl:number;
  decisionReadiness:number;
  actionReadiness:number;
  sensorimotorCoupling:number;
  brainBodyCoupling:number;
  feedbackLearning:number;
  wholeBrainCoherence:number;
  recurrentClosedLoop:number;
  integrationStability:number;
  predictionError:number;
  rewardSignal:number;
  learningUpdate:number;
}

export interface WholeBrainIntegrationInput {
  dtMs:number;
  sensoryDrive:number;
  thalamicRelay:number;
  corticalIntegration:number;
  corticalCoherence:number;
  hippocampalRecall:number;
  amygdalaSalience:number;
  dopamine:number;
  arousal:number;
  cognitive:CognitiveMemoryState;
  learning:LearningState;
  reasoning:ReasoningState;
  motorPerformance:number;
  motorGoal:number;
  cerebellarCorrection:number;
  bodyCoupling:number;
  externalPredictionError:number;
  executiveDrive:number;
  actionSelection:number;
}

const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=120)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));

export class WholeBrainIntegrationEngine {
  private state:WholeBrainIntegrationState={
    timeMs:0,
    perceptionIntegration:0,
    attentionSelection:0,
    globalBroadcast:0,
    memoryContext:0,
    emotionMotivation:0,
    predictiveAlignment:0,
    executiveControl:0,
    decisionReadiness:0,
    actionReadiness:0,
    sensorimotorCoupling:0,
    brainBodyCoupling:0,
    feedbackLearning:0,
    wholeBrainCoherence:0,
    recurrentClosedLoop:0,
    integrationStability:0,
    predictionError:0,
    rewardSignal:0,
    learningUpdate:0,
  };

  public step(i:WholeBrainIntegrationInput):WholeBrainIntegrationState {
    const dt=validateElapsedMs(i.dtMs,this.state.timeMs);
    if(dt===0)return this.getState();
    const sensory=c(i.sensoryDrive);
    const relay=c(i.thalamicRelay);
    const cortical=c(i.corticalIntegration);
    const coherence=c(i.corticalCoherence);
    const memory=c(i.hippocampalRecall);
    const salience=c(i.amygdalaSalience);
    const reward=c(i.dopamine);
    const arousal=c(i.arousal);
    const motor=c(i.motorPerformance);
    const goal=c(i.motorGoal);
    const correction=c(i.cerebellarCorrection);
    const body=c(i.bodyCoupling);
    const externalError=c(i.externalPredictionError);
    const executive=c(i.executiveDrive);
    const action=c(i.actionSelection);

    const wm=c(i.cognitive.workingDynamics.workingMemoryStability);
    const broadcast=c(i.cognitive.selfEvaluation.adaptiveStrategySelection);
    const uncertainty=c(i.cognitive.confidence.epistemicUncertainty);
    const retrieval=c(i.cognitive.stats.successfulRetrievals/Math.max(1,i.cognitive.stats.retrievals));
    const learning=c(i.learning.learningEfficiency);
    const consolidation=c(i.learning.consolidation);
    const transfer=c(i.learning.transferReadiness);
    const reasoning=c(i.reasoning.decisionQuality);
    const metacog=c(i.reasoning.metacognitiveAwareness);
    const critical=c(i.reasoning.criticalThinking);

    const perceptionTarget=c(.30*sensory+.30*relay+.25*cortical+.15*coherence);
    const attentionTarget=c(.40*i.cognitive.workingDynamics.broadcastReadiness+.25*relay+.20*arousal+.15*(1-uncertainty));
    const broadcastTarget=c(.35*cortical+.20*coherence+.20*wm+.15*attentionTarget+.10*metacog);
    const memoryTarget=c(.40*memory+.25*retrieval+.20*consolidation+.15*wm);
    const emotionTarget=c(.45*salience+.25*reward+.20*arousal+.10*(1-uncertainty));
    const predictiveTarget=c(1-.55*externalError-.20*Math.abs(goal-motor)+.25*correction);
    const executiveTarget=c(.35*executive+.25*metacog+.20*critical+.20*wm);
    const decisionTarget=c(.35*reasoning+.25*executiveTarget+.20*broadcastTarget+.20*(1-externalError));
    const actionTarget=c(.40*action+.25*i.reasoning.decisionQuality+.20*executiveTarget+.15*i.reasoning.strategyUpdate);
    const sensorimotorTarget=c(.40*(1-Math.abs(goal-motor))+.30*correction+.20*actionTarget+.10*transfer);
    const bodyTarget=c(.50*body+.25*arousal+.25*sensorimotorTarget);
    const feedbackTarget=c(.30*(1-externalError)+.25*reward+.20*learning+.15*transfer+.10*correction);
    const coherenceTarget=c(
      .12*perceptionTarget+.12*attentionTarget+.14*broadcastTarget+
      .12*memoryTarget+.10*emotionTarget+.10*predictiveTarget+
      .10*executiveTarget+.08*decisionTarget+.07*actionTarget+
      .05*bodyTarget
    );
    const loopTarget=c(
      .20*broadcastTarget+.18*memoryTarget+.16*predictiveTarget+
      .14*decisionTarget+.12*actionTarget+.10*sensorimotorTarget+
      .10*feedbackTarget
    );
    const stabilityTarget=c(
      .35*coherenceTarget+.25*(1-externalError)+.20*(1-uncertainty)+.20*body
    );

    const target={
      timeMs:this.state.timeMs+dt,
      perceptionIntegration:perceptionTarget,
      attentionSelection:attentionTarget,
      globalBroadcast:broadcastTarget,
      memoryContext:memoryTarget,
      emotionMotivation:emotionTarget,
      predictiveAlignment:predictiveTarget,
      executiveControl:executiveTarget,
      decisionReadiness:decisionTarget,
      actionReadiness:actionTarget,
      sensorimotorCoupling:sensorimotorTarget,
      brainBodyCoupling:bodyTarget,
      feedbackLearning:feedbackTarget,
      wholeBrainCoherence:coherenceTarget,
      recurrentClosedLoop:loopTarget,
      integrationStability:stabilityTarget,
      predictionError:externalError,
      rewardSignal:reward,
      learningUpdate:c(.45*learning+.30*feedbackTarget+.25*consolidation),
    };

    for(const k of Object.keys(target) as (keyof WholeBrainIntegrationState)[]) {
      this.state[k]=k==='timeMs'||k==='predictionError'||k==='rewardSignal'
        ? target[k]
        : s(this.state[k],target[k],dt);
    }
    return this.getState();
  }

  public getState():WholeBrainIntegrationState {
    return {...this.state};
  }

  public reset():void {
    this.state={
      timeMs:0,perceptionIntegration:0,attentionSelection:0,globalBroadcast:0,
      memoryContext:0,emotionMotivation:0,predictiveAlignment:0,executiveControl:0,
      decisionReadiness:0,actionReadiness:0,sensorimotorCoupling:0,
      brainBodyCoupling:0,feedbackLearning:0,wholeBrainCoherence:0,
      recurrentClosedLoop:0,integrationStability:0,predictionError:0,
      rewardSignal:0,learningUpdate:0,
    };
  }
}
