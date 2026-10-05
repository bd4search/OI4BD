/** @license SPDX-License-Identifier: Apache-2.0
 * Person-specific neural relationship state.
 * Identity is security metadata; relationship is brain/social memory.
 */
export interface PersonBrainState { personId:string; familiarity:number; trust:number; threat:number; disclosure:number; interactionCount:number; positiveEvidence:number; negativeEvidence:number; lastSeenAt:string; }
export class BrainRelationshipEngine {
 private people=new Map<string,PersonBrainState>();
 private state(id:string){let s=this.people.get(id);if(!s){s={personId:id,familiarity:0,trust:0.05,threat:0,disclosure:0.05,interactionCount:0,positiveEvidence:0,negativeEvidence:0,lastSeenAt:new Date().toISOString()};this.people.set(id,s);}return s;}
 public observe(id:string,message:string,role:'founder'|'user'){const s=this.state(id);const hostile=/(hack|destroy|damage|steal|bypass|exploit|attack|ধ্বংস|ক্ষতি|হ্যাক|চুরি|বাইপাস)/i.test(message);const positive=/(help|learn|good|thanks|ভালো|ধন্যবাদ|শিখ|সাহায্য)/i.test(message);s.interactionCount++;s.familiarity=Math.min(1,s.familiarity+.015);s.positiveEvidence+=positive?1:0;s.negativeEvidence+=hostile?1:0;s.threat=Math.max(0,Math.min(1,s.threat+(hostile?.08:-.015)));s.trust=Math.max(0,Math.min(1,s.trust+(role==='founder'?.01:positive?.025:hostile?-.06:-.005)));s.disclosure=Math.max(0,Math.min(1,role==='founder'?1:s.trust*(1-s.threat)));s.lastSeenAt=new Date().toISOString();return {...s};}
 public get(id:string){return this.people.has(id)?{...this.people.get(id)!}:this.state(id);}
 public snapshot(){return [...this.people.values()].map(x=>({...x}));}
 public restore(rows:PersonBrainState[]){for(const x of rows||[])this.people.set(x.personId,{...x});}
 public reset(){this.people.clear();}
}
