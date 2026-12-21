/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * Module 5: Microglia — নিউরাল ইমিউন নজরদারি ও সিন্যাপ্টিক প্রুনিং ইঞ্জিন
 * 
 * প্রধান দায়িত্ব:
 *   ১. সিন্যাপ্টিক অ্যাক্টিভিটি স্ক্যানিং (Ramified Surveillance State)।
 *   ২. দীর্ঘ সময় নিষ্ক্রিয় বা অনুত্তেজিত সিন্যাপ্সকে C1q/C3 কমপ্লিমেন্ট প্রোটিন দ্বারা ট্যাগ করা
 *      এবং ফ্যাগোসাইটোসিস দ্বারা অপসারিত করা (Synaptic Pruning)।
 *   ৩. তীব্র স্পাইকিং চলাকালীন উৎপন্ন সেলুলার মেটাবলিক ডেব্রিস পরিষ্কার করা।
 */

export type MicroglialState = 'Resting_Ramified' | 'Active_Phagocytic';
import {checkpointTree,checkpointRange,checkpointChoice,compatibleConfig} from './checkpointValidation';

export interface SynapseTrackRecord {
  id: string;
  lastActiveTimeMs: number;
  totalTransmissions: number;
  isPruned: boolean;
  complementTagCount: number;
}

export interface MicrogliaConfig {
  silenceThresholdMs: number;    // প্রমিত: 100 ms নীরব থাকলে প্রুনিং বিবেচনা
  debrisClearanceRate: number;   // মেটাবলিক আবর্জনা পরিষ্কার হার (s^-1)
}

export interface MicrogliaReport {
  state: MicroglialState;
  activeSynapsesCount: number;
  prunedSynapsesCount: number;
  totalDebrisCleared: number;
  currentDebrisLevel: number;
}

export class Microglia {
  private config: MicrogliaConfig;
  private state: MicroglialState = 'Resting_Ramified';
  private trackedSynapses: Map<string, SynapseTrackRecord> = new Map();
  private metabolicDebrisUnits: number = 0;
  private totalDebrisCleared: number = 0;

  constructor(customConfig?: Partial<MicrogliaConfig>) {
    this.config = {
      silenceThresholdMs: 100.0,
      debrisClearanceRate: 0.85,
      ...customConfig,
    };
  }

  /**
   * সিন্যাপ্স রেজিস্টার করা
   */
  public registerSynapse(synapseId: string, initialTimeMs: number = 0): void {
    this.trackedSynapses.set(synapseId, {
      id: synapseId,
      lastActiveTimeMs: initialTimeMs,
      totalTransmissions: 0,
      isPruned: false,
      complementTagCount: 0,
    });
  }

  /**
   * সিন্যাপ্সে অ্যাক্টিভিটি রিপোর্ট করা
   */
  public recordSynapticActivity(synapseId: string, currentTimeMs: number): void {
    const record = this.trackedSynapses.get(synapseId);
    if (record && !record.isPruned) {
      record.lastActiveTimeMs = currentTimeMs;
      record.totalTransmissions++;
      record.complementTagCount = 0; // সক্রিয় হলে ট্যাগিং মুছে যায়
    }
  }

  /**
   * স্পাইকিং থেকে মেটাবলিক আবর্জনা যোগ হওয়া
   */
  public depositDebris(amountUnits: number): void {
    this.metabolicDebrisUnits += amountUnits;
  }

  /**
   * এক টাইম স্টেপ dt (ms)-এ নজরদারি, প্রুনিং ও ফ্যাগোসাইটোসিস
   */
  public step(currentTimeMs: number, dtMs: number): {
    prunedAny: boolean;
    prunedSynapseIds: string[];
  } {
    const prunedSynapseIds: string[] = [];
    let hasHighActivity = false;

    // ১. সিন্যাপ্স স্ক্যানিং ও প্রুনিং
    this.trackedSynapses.forEach((synapse) => {
      if (synapse.isPruned) return;

      const idleDuration = currentTimeMs - synapse.lastActiveTimeMs;

      // যদি সিন্যাপ্স নীরবতা থ্রেশহোল্ড (১০০ ms) অতিক্রম করে
      if (idleDuration > this.config.silenceThresholdMs) {
        synapse.complementTagCount++;

        // কমপ্লিমেন্ট ট্যাগ পর্যাপ্ত হলে ফ্যাগোসাইটিক প্রুনিং কার্যকর
        if (synapse.complementTagCount >= 3) {
          synapse.isPruned = true;
          prunedSynapseIds.push(synapse.id);
          hasHighActivity = true;
        }
      }
    });

    // ২. মেটাবলিক ডেব্রিস ফ্যাগোসাইটোসিস
    if (this.metabolicDebrisUnits > 0) {
      const clearance = this.metabolicDebrisUnits * (this.config.debrisClearanceRate / 1000.0) * dtMs;
      const actualCleared = Math.min(this.metabolicDebrisUnits, clearance);
      this.metabolicDebrisUnits -= actualCleared;
      this.totalDebrisCleared += actualCleared;
      if (actualCleared > 0.05) hasHighActivity = true;
    }

    // ৩. মাইক্রোগ্লিয়ার রূপান্তর অবস্থা (Phenotype Transition)
    this.state = hasHighActivity ? 'Active_Phagocytic' : 'Resting_Ramified';

    return {
      prunedAny: prunedSynapseIds.length > 0,
      prunedSynapseIds,
    };
  }

  public isSynapsePruned(synapseId: string): boolean {
    return this.trackedSynapses.get(synapseId)?.isPruned ?? false;
  }

  public getTrackedSynapses(): SynapseTrackRecord[] {
    return Array.from(this.trackedSynapses.values());
  }

  public getState(): MicrogliaReport {
    const records = Array.from(this.trackedSynapses.values());
    const prunedCount = records.filter((r) => r.isPruned).length;
    const activeCount = records.length - prunedCount;

    return {
      state: this.state,
      activeSynapsesCount: activeCount,
      prunedSynapsesCount: prunedCount,
      totalDebrisCleared: this.totalDebrisCleared,
      currentDebrisLevel: this.metabolicDebrisUnits,
    };
  }

  /** Includes the actual surveillance ledger, not only derived report counts. */
  public exportCheckpoint(){return {schema:'oi.microglia.v1' as const,config:{...this.config},state:this.state,
    metabolicDebrisUnits:this.metabolicDebrisUnits,totalDebrisCleared:this.totalDebrisCleared,
    trackedSynapses:[...this.trackedSynapses.values()].map(row=>({...row}))};}
  public validateCheckpoint(input:unknown):ReturnType<Microglia['exportCheckpoint']>{
    const raw=input as ReturnType<Microglia['exportCheckpoint']>,template=this.exportCheckpoint();
    if(!raw||!Array.isArray(raw.trackedSynapses))throw new Error('Invalid microglial checkpoint ledger');
    template.state=checkpointChoice(raw.state,['Resting_Ramified','Active_Phagocytic']);
    const ids=new Set<string>();
    template.trackedSynapses=raw.trackedSynapses.map(row=>{
      if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id))throw new Error('Invalid microglial synapse identity');
      ids.add(row.id);
      const r=checkpointTree(row,{id:row.id,lastActiveTimeMs:0,totalTransmissions:0,isPruned:false,complementTagCount:0});
      checkpointRange([r.lastActiveTimeMs,r.totalTransmissions,r.complementTagCount]);
      if(!Number.isSafeInteger(r.totalTransmissions)||!Number.isSafeInteger(r.complementTagCount)||
        r.isPruned!==(r.complementTagCount>=3))throw new Error('Inconsistent microglial pruning ledger');
      return r;
    });
    const cp=checkpointTree(raw,template);compatibleConfig(cp.config,this.config);
    checkpointRange(Object.values(cp.config));checkpointRange([cp.metabolicDebrisUnits,cp.totalDebrisCleared]);return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);this.state=cp.state;this.metabolicDebrisUnits=cp.metabolicDebrisUnits;
    this.totalDebrisCleared=cp.totalDebrisCleared;this.trackedSynapses=new Map(cp.trackedSynapses.map(row=>[row.id,row]));
  }

  public reset(): void {
    this.state = 'Resting_Ramified';
    this.metabolicDebrisUnits = 0;
    this.totalDebrisCleared = 0;
    this.trackedSynapses.clear();
  }
}
