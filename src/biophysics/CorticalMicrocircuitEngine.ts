/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 30: canonical cortical microcircuit integration.
 *
 * Reduced-order population dynamics for excitatory pyramidal neurons and
 * PV/SST/VIP inhibitory classes. Connectivity remains owned by NeuralCircuit.
 */
import {checkpointTree, checkpointRange} from './checkpointValidation';
export interface MicrocircuitInput {
  dtMs: number;
  pyramidalActivity: number;
  pvActivity: number;
  sstActivity: number;
  vipActivity: number;
  recurrentExcitation: number;
}
export interface CorticalMicrocircuitState {
  excitatoryDrive: number;
  pvInhibition: number;
  sstInhibition: number;
  vipDisinhibition: number;
  netDrive: number;
  eiBalance: number;
  gainControl: number;
  recurrentAmplification: number;
  synchronyIndex: number;
}
export class CorticalMicrocircuitEngine {
  private state: CorticalMicrocircuitState = {
    excitatoryDrive: 0, pvInhibition: 0, sstInhibition: 0, vipDisinhibition: 0,
    netDrive: 0, eiBalance: 0.5, gainControl: 1, recurrentAmplification: 0, synchronyIndex: 0,
  };
  public step(input: MicrocircuitInput): CorticalMicrocircuitState {
    if (!Number.isFinite(input.dtMs) || input.dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    for (const v of [input.pyramidalActivity,input.pvActivity,input.sstActivity,input.vipActivity,input.recurrentExcitation]) {
      if (!Number.isFinite(v) || v < 0) throw new Error('microcircuit activity must be finite and non-negative');
    }
    const e = Math.min(1, input.pyramidalActivity);
    const pv = Math.min(1, input.pvActivity);
    const sst = Math.min(1, input.sstActivity);
    const vip = Math.min(1, input.vipActivity);
    const recurrent = Math.min(1, input.recurrentExcitation);
    const pvInh = Math.min(1, 0.55 * pv);
    const sstInh = Math.min(1, 0.35 * sst);
    const disinhibition = Math.min(1, 0.30 * vip);
    const net = Math.max(0, Math.min(1, e + 0.35 * recurrent - pvInh - sstInh + disinhibition));
    const ei = Math.max(0, Math.min(1, (e + 0.05) / (e + pvInh + sstInh + 0.1)));
    const gain = Math.max(0.25, Math.min(2, 1 + disinhibition - pvInh - 0.5 * sstInh));
    const amplification = Math.min(1, 0.35 * recurrent * e);
    const synchrony = Math.max(0, Math.min(1, 1 - Math.abs(e - pv) * 0.6 - Math.abs(pv - sst) * 0.2));
    this.state = { excitatoryDrive: e, pvInhibition: pvInh, sstInhibition: sstInh,
      vipDisinhibition: disinhibition, netDrive: net, eiBalance: ei, gainControl: gain,
      recurrentAmplification: amplification, synchronyIndex: synchrony };
    return { ...this.state };
  }
  public getState(): CorticalMicrocircuitState { return { ...this.state }; }
  public exportCheckpoint(){return {schema:'oi.cortical-microcircuit.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<CorticalMicrocircuitEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint()),{gainControl,...fractions}=cp.state;
    checkpointRange(Object.values(fractions),0,1);checkpointRange([gainControl],.25,2);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset(): void { this.state = { excitatoryDrive: 0,pvInhibition: 0,sstInhibition: 0,vipDisinhibition: 0,netDrive: 0,eiBalance: 0.5,gainControl: 1,recurrentAmplification: 0,synchronyIndex: 0 }; }
}
