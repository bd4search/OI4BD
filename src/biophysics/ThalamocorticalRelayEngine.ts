/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 31: Thalamocortical relay and sensory gating.
 *
 * Reduced-order population mechanism: thalamic relay neurons switch between
 * tonic transmission and burst-prone gating as membrane polarization changes.
 * It does not duplicate the synaptic graph owned by NeuralCircuit.
 */
import {checkpointTree, checkpointRange, checkpointChoice} from './checkpointValidation';
export interface ThalamocorticalInput {
  dtMs: number;
  sensoryDrive: number;
  corticothalamicFeedback: number;
  neuromodulatoryGain: number;
  sleepFraction?: number;
  membranePotentialMv?: number;
}

export interface ThalamocorticalState {
  relayDrive: number;
  burstProbability: number;
  tonicTransmission: number;
  sensoryGate: number;
  corticothalamicGain: number;
  relayMode: 'tonic' | 'burst' | 'gated';
}

export class ThalamocorticalRelayEngine {
  private state: ThalamocorticalState = {
    relayDrive: 0,
    burstProbability: 0,
    tonicTransmission: 0,
    sensoryGate: 0,
    corticothalamicGain: 0,
    relayMode: 'gated',
  };

  public step(input: ThalamocorticalInput): ThalamocorticalState {
    const sensory = Math.max(0, Math.min(1, input.sensoryDrive));
    const feedback = Math.max(0, Math.min(1, input.corticothalamicFeedback));
    const gain = Math.max(0.1, Math.min(2.5, input.neuromodulatoryGain));
    const sleep = Math.max(0, Math.min(1, input.sleepFraction ?? 0));
    const vm = input.membranePotentialMv ?? -65;

    const hyperpolarization = Math.max(0, Math.min(1, (-55 - vm) / 35));
    const burst = Math.max(0, Math.min(1, 0.65 * hyperpolarization + 0.35 * sleep));
    const gate = Math.max(0, Math.min(1, (0.55 * sensory + 0.45 * feedback) * gain * (1 - 0.55 * burst)));
    const tonic = Math.max(0, Math.min(1, gate * (1 - burst)));
    const drive = Math.max(0, Math.min(1, sensory * gate + feedback * 0.25));

    this.state = {
      relayDrive: drive,
      burstProbability: burst,
      tonicTransmission: tonic,
      sensoryGate: gate,
      corticothalamicGain: feedback * (0.5 + 0.5 * gain),
      relayMode: burst > 0.62 ? 'burst' : gate < 0.2 ? 'gated' : 'tonic',
    };
    return this.getState();
  }

  public getState(): ThalamocorticalState { return { ...this.state }; }
  public exportCheckpoint(){return {schema:'oi.thalamocortical-relay.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<ThalamocorticalRelayEngine['exportCheckpoint']>{
    const raw=input as ReturnType<ThalamocorticalRelayEngine['exportCheckpoint']>;
    const template=this.exportCheckpoint();template.state.relayMode=checkpointChoice(raw?.state?.relayMode,['tonic','burst','gated']);
    const cp=checkpointTree(input,template),{relayMode,corticothalamicGain,...fractions}=cp.state;
    checkpointRange(Object.values(fractions),0,1);checkpointRange([corticothalamicGain],0,1.75);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset(): void {
    this.state = { relayDrive: 0, burstProbability: 0, tonicTransmission: 0, sensoryGate: 0, corticothalamicGain: 0, relayMode: 'gated' };
  }
}
