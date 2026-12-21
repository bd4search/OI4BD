/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 29: cellular memory substrate.
 *
 * Memory is retained as live cellular state: sparse engram allocation,
 * synaptic-strength traces, consolidation and activity-dependent decay.
 * No external database or file storage is required by this engine.
 */
export interface MemorySubstrateState {
  activeEngramCells: number;
  traceStrength: number;
  consolidationFraction: number;
  retrievalPriming: number;
  pnnStabilization: number;
  decayFraction: number;
  memoryLoad: number;
}
interface EngramTrace { strength: number; consolidation: number; lastActivityMs: number; }

import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';
export class BiologicalMemorySubstrateEngine {
  private traces = new Map<string, EngramTrace>();
  private timeMs = 0;
  private readonly maxTraces: number;

  constructor(maxTraces = 256) {
    if (!Number.isInteger(maxTraces) || maxTraces < 1) throw new Error('maxTraces must be a positive integer');
    this.maxTraces = maxTraces;
  }

  public encode(patternId: string, activityFraction: number, plasticityGain = 1): MemorySubstrateState {
    this.validateFraction(activityFraction);
    this.validateFraction(plasticityGain);
    const existing = this.traces.get(patternId);
    const increment = 0.08 + 0.32 * activityFraction * plasticityGain;
    const trace: EngramTrace = existing
      ? { strength: Math.min(1, existing.strength + increment), consolidation: existing.consolidation, lastActivityMs: this.timeMs }
      : { strength: Math.min(1, increment + 0.1), consolidation: 0, lastActivityMs: this.timeMs };
    if (!existing && this.traces.size >= this.maxTraces) {
      const weakest = [...this.traces.entries()].sort((a, b) => a[1].strength - b[1].strength)[0]?.[0];
      if (weakest) this.traces.delete(weakest);
    }
    this.traces.set(patternId, trace);
    return this.stateFor(trace);
  }

  public step(dtMs: number, sleeping: boolean, pnnStability = 0.5): MemorySubstrateState {
    if (!Number.isFinite(dtMs) || dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    this.validateFraction(pnnStability);
    this.timeMs += dtMs;
    const consolidationRate = sleeping ? 0.004 : 0.0004;
    const decayRate = sleeping ? 0.00002 : 0.00008;
    let totalStrength = 0;
    let totalConsolidation = 0;
    for (const [id, trace] of this.traces) {
      trace.consolidation = Math.min(1, trace.consolidation + consolidationRate * dtMs * (0.5 + 0.5 * pnnStability));
      const decayProtection = 0.35 * trace.consolidation + 0.25 * pnnStability;
      trace.strength = Math.max(0, trace.strength - decayRate * dtMs * (1 - decayProtection));
      if (trace.strength <= 0.001) this.traces.delete(id);
      else { totalStrength += trace.strength; totalConsolidation += trace.consolidation; }
    }
    const count = this.traces.size;
    return {
      activeEngramCells: count,
      traceStrength: count ? totalStrength / count : 0,
      consolidationFraction: count ? totalConsolidation / count : 0,
      retrievalPriming: count ? Math.min(1, totalStrength / Math.max(1, count)) : 0,
      pnnStabilization: pnnStability,
      decayFraction: decayRate * dtMs,
      memoryLoad: Math.min(1, count / this.maxTraces),
    };
  }

  public retrieve(patternId: string): MemorySubstrateState {
    const trace = this.traces.get(patternId);
    if (!trace) return this.emptyState();
    trace.lastActivityMs = this.timeMs;
    trace.strength = Math.min(1, trace.strength + 0.03 * (1 - trace.strength));
    return this.stateFor(trace);
  }

  public getState(): MemorySubstrateState {
    let strength = 0, consolidation = 0;
    for (const trace of this.traces.values()) { strength += trace.strength; consolidation += trace.consolidation; }
    const count = this.traces.size;
    return { ...this.emptyState(), activeEngramCells: count, traceStrength: count ? strength / count : 0,
      consolidationFraction: count ? consolidation / count : 0, retrievalPriming: count ? strength / count : 0,
      memoryLoad: Math.min(1, count / this.maxTraces) };
  }

  public exportCheckpoint(){return {schema:'oi.biological-memory-substrate.v1' as const,config:{maxTraces:this.maxTraces},
    timeMs:this.timeMs,traces:[...this.traces].map(([id,trace])=>({id,...trace}))};}
  public validateCheckpoint(input:unknown):ReturnType<BiologicalMemorySubstrateEngine['exportCheckpoint']>{
    const raw=input as ReturnType<BiologicalMemorySubstrateEngine['exportCheckpoint']>;
    if(!raw||!Array.isArray(raw.traces)||raw.traces.length>this.maxTraces||!Number.isFinite(raw.timeMs)||raw.timeMs<0)
      throw new Error('Invalid memory trace clock/capacity');
    const seen=new Set<string>(),traces=Array.from(raw.traces,row=>{
      if(!row||typeof row.id!=='string'||seen.has(row.id))throw new Error('Invalid/duplicate engram identity');
      seen.add(row.id);
      const r=checkpointTree(row,{id:row.id,strength:0,consolidation:0,lastActivityMs:0});
      checkpointRange([r.strength,r.consolidation],0,1);checkpointRange([r.lastActivityMs],0,raw.timeMs);return r;
    });
    const cp=checkpointTree(raw,{...this.exportCheckpoint(),traces});compatibleConfig(cp.config,{maxTraces:this.maxTraces});return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);
    this.traces=new Map(cp.traces.map(({id,...trace})=>[id,trace]));this.timeMs=cp.timeMs;
  }
  public reset(): void { this.traces.clear(); this.timeMs = 0; }
  private stateFor(trace: EngramTrace): MemorySubstrateState {
    return { activeEngramCells: 1, traceStrength: trace.strength, consolidationFraction: trace.consolidation,
      retrievalPriming: trace.strength * (0.5 + 0.5 * trace.consolidation), pnnStabilization: trace.consolidation,
      decayFraction: 0, memoryLoad: this.traces.size / this.maxTraces };
  }
  private emptyState(): MemorySubstrateState {
    return { activeEngramCells: 0, traceStrength: 0, consolidationFraction: 0, retrievalPriming: 0,
      pnnStabilization: 0, decayFraction: 0, memoryLoad: 0 };
  }
  private validateFraction(value: number): void {
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('fraction must be between 0 and 1');
  }
}
