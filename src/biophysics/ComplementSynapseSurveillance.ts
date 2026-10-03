/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 23: complement-aware microglial synapse surveillance.
 */
export interface ComplementSynapseState{
  complementC1q:number; complementC3:number; phagocyticDrive:number; protectedByActivity:boolean;
}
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
  public reset():void{this.records.clear();}
}