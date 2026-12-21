/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 23: complement-aware microglial synapse surveillance.
 */
export interface ComplementSynapseState{
  complementC1q:number; complementC3:number; phagocyticDrive:number; protectedByActivity:boolean;
}
import {checkpointTree,checkpointRange} from './checkpointValidation';
export class ComplementSynapseSurveillance{
  private records=new Map<string,ComplementSynapseState>();
  public update(id:string,activityScore:number,activityAgeMs:number,protection=0):ComplementSynapseState{
    if(!id||!Number.isFinite(activityScore)||!Number.isFinite(activityAgeMs)||!Number.isFinite(protection)) throw new Error('invalid complement surveillance input');
    const a=Math.max(0,Math.min(1,activityScore)), p=Math.max(0,Math.min(1,protection));
    const inactivity=Math.max(0,Math.min(1,activityAgeMs/1000));
    const c1q=Math.max(0,inactivity*(1-a)*(1-p));
    const c3=Math.min(1,c1q*(0.5+0.5*inactivity));
    const drive=Math.min(1,c3*(1-p));
    const state={complementC1q:c1q,complementC3:c3,phagocyticDrive:drive,protectedByActivity:a>0.35||p>0.5};
    this.records.set(id,state); return {...state};
  }
  public get(id:string):ComplementSynapseState|undefined{const v=this.records.get(id);return v?{...v}:undefined;}
  public exportCheckpoint(){return {schema:'oi.complement-surveillance.v1' as const,
    records:[...this.records].map(([id,state])=>({id,state:{...state}}))};}
  public validateCheckpoint(input:unknown):ReturnType<ComplementSynapseSurveillance['exportCheckpoint']>{
    const raw=input as ReturnType<ComplementSynapseSurveillance['exportCheckpoint']>;
    if(!raw||!Array.isArray(raw.records))throw new Error('Invalid complement checkpoint');
    const ids=new Set<string>(),records=raw.records.map(row=>{
      if(!row||typeof row.id!=='string'||!row.id||ids.has(row.id))throw new Error('Invalid complement owner identity');
      ids.add(row.id);
      const r=checkpointTree(row,{id:row.id,state:{complementC1q:0,complementC3:0,phagocyticDrive:0,protectedByActivity:false}});
      const {protectedByActivity,...fractions}=r.state;checkpointRange(Object.values(fractions),0,1);
      if(r.state.complementC3>r.state.complementC1q||r.state.phagocyticDrive>r.state.complementC3)
        throw new Error('Inconsistent complement checkpoint');
      return r;
    });
    return checkpointTree(raw,{schema:'oi.complement-surveillance.v1' as const,records});
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);this.records=new Map(cp.records.map(row=>[row.id,row.state]));
  }
  public reset():void{this.records.clear();}
}
