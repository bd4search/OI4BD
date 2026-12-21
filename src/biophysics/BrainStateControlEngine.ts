/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 32: neuromodulatory and oscillatory brain-state controller.
 *
 * Integrates existing neuromodulator/oscillator outputs without taking ownership
 * of their chemistry or synaptic dynamics.
 */
import {checkpointTree, checkpointRange, checkpointChoice} from './checkpointValidation';
export interface BrainStateControlInput {
  dtMs: number;
  dopamineUm: number;
  serotoninUm: number;
  acetylcholineUm: number;
  norepinephrineUm: number;
  thetaPower: number;
  gammaPower: number;
  sleepFraction: number;
}

export interface BrainStateControlState {
  arousal: number;
  attention: number;
  exploration: number;
  learningGate: number;
  signalToNoiseGain: number;
  consolidationDrive: number;
  state: 'sleep' | 'focused' | 'exploratory' | 'aroused';
}

export class BrainStateControlEngine {
  private state: BrainStateControlState = {
    arousal: 0, attention: 0, exploration: 0, learningGate: 0,
    signalToNoiseGain: 1, consolidationDrive: 0, state: 'focused',
  };

  public step(input: BrainStateControlInput): BrainStateControlState {
    const clamp = (v: number) => Math.max(0, Math.min(1, v));
    const da = clamp(input.dopamineUm / 0.8);
    const ach = clamp(input.acetylcholineUm / 0.6);
    const ne = clamp(input.norepinephrineUm / 0.6);
    const serotonin = clamp(input.serotoninUm / 0.8);
    const theta = clamp(input.thetaPower);
    const gamma = clamp(input.gammaPower);
    const sleep = clamp(input.sleepFraction);

    const arousal = clamp(0.55 * ne + 0.25 * gamma + 0.2 * (1 - sleep));
    const attention = clamp(0.55 * ach + 0.25 * ne + 0.2 * gamma);
    const exploration = clamp(0.5 * theta + 0.25 * da + 0.25 * (1 - sleep));
    const learningGate = clamp(0.45 * da + 0.35 * ach + 0.2 * attention);
    const signalToNoiseGain = 0.8 + 0.7 * ne + 0.25 * serotonin;
    const consolidationDrive = clamp(0.65 * sleep + 0.2 * theta + 0.15 * serotonin);

    const state: BrainStateControlState['state'] =
      sleep > 0.65 ? 'sleep' :
      arousal > 0.72 ? 'aroused' :
      exploration > 0.62 ? 'exploratory' : 'focused';

    this.state = { arousal, attention, exploration, learningGate, signalToNoiseGain, consolidationDrive, state };
    return this.getState();
  }

  public getState(): BrainStateControlState { return { ...this.state }; }
  public exportCheckpoint(){return {schema:'oi.brain-state-control.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<BrainStateControlEngine['exportCheckpoint']>{
    const raw=input as ReturnType<BrainStateControlEngine['exportCheckpoint']>;
    const template=this.exportCheckpoint();template.state.state=checkpointChoice(raw?.state?.state,['sleep','focused','exploratory','aroused']);
    const cp=checkpointTree(input,template),{state,signalToNoiseGain,...fractions}=cp.state;
    checkpointRange(Object.values(fractions),0,1);checkpointRange([signalToNoiseGain],.8,1.75);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset(): void {
    this.state = { arousal: 0, attention: 0, exploration: 0, learningGate: 0, signalToNoiseGain: 1, consolidationDrive: 0, state: 'focused' };
  }
}
