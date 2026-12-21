import React,{useState} from 'react';
import {devLogger} from '../utils/devLogger';
type Proposal={text:string;words:string[];roles:string[]};
/** Explicit private supervision; never self-label ordinary chat as gold training. */
export function LanguageLearningReview(){
 const [proposals,setProposals]=useState<Proposal[]>([]),[report,setReport]=useState(''),[busy,setBusy]=useState(false);
 const load=async()=>{if(busy)return;setBusy(true);try{
  const response=await fetch('/api/brain/language-learning',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error('Unavailable');const data=await response.json();setProposals(data.proposals??[]);setReport(JSON.stringify(data.learning,null,2));
 }catch{setReport('অবস্থা পাওয়া যায়নি। লগইন/সংযোগ পরীক্ষা করুন।');}finally{setBusy(false);}};
 const confirm=async(index:number)=>{const example=proposals[index];if(!example||busy)return;setBusy(true);try{
  const response=await fetch('/api/brain/language-feedback',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({text:example.text,roles:example.roles,confirmed:true}),signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw new Error('Not committed');const data=await response.json();setReport(JSON.stringify(data.learning,null,2));
  devLogger.recordTestEvent({kind:'language-feedback',httpStatus:response.status,learning:data.learning});
  if(data.learning.accepted)setProposals(previous=>previous.filter((_,i)=>i!==index));
 }catch{setReport('Feedback সংরক্ষণ নিশ্চিত হয়নি। আবার শেখানোর আগে অবস্থা দেখুন।');}finally{setBusy(false);}};
 return <section aria-label="নিশ্চিত ভাষা feedback" className="p-3 text-xs space-y-2">
  <button type="button" className="underline mr-3" disabled={busy} onClick={async()=>{
   if(busy)return;setBusy(true);try{
    const response=await fetch('/api/brain/knowledge/replay',{method:'POST',credentials:'same-origin',signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('Replay unavailable');setReport(JSON.stringify(await response.json(),null,2));
   }catch{setReport('Replay সংরক্ষণ নিশ্চিত হয়নি।');}finally{setBusy(false);}
  }}>স্মৃতি replay / অবস্থা দেখুন</button>
  <button type="button" className="underline" disabled={busy} onClick={load}>ভাষার weights শেখা / পর্যালোচনা</button>
  <p>এটি সীমিত শব্দের ভূমিকা শেখানোর পরীক্ষা, সাধারণ ভাষাবোধ নয়। ব্যক্তিগত বাক্য শুধু এই panel-এ; share report-এ যাবে না। ঠিক থাকলে তবেই নিশ্চিত করুন।</p>
  {proposals.map((ex,i)=><div key={i} className="border p-2 space-y-2"><p>{ex.text}</p><div className="flex flex-wrap gap-2">
   {ex.words.map((word,j)=><label key={j}>{word}<select aria-label={`${word} শব্দের ভূমিকা`} className="bg-slate-900" disabled={busy} value={ex.roles[j]} onChange={e=>{
    const role=e.target.value;setProposals(previous=>previous.map((item,k)=>k===i?{...item,roles:item.roles.map((r,n)=>n===j?role:r)}:item));
   }}>{[['S','বিষয়'],['R','সম্পর্ক'],['V','তথ্য'],['O','সংযোগ']].map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label>)}
  </div><button type="button" disabled={busy} onClick={()=>confirm(i)}>ভূমিকা ঠিক আছে—weights শেখান</button></div>)}
  <textarea aria-label="কপি করার learning রিপোর্ট" readOnly value={report} rows={5} onFocus={e=>e.currentTarget.select()} className="w-full bg-slate-950"/>
 </section>;
}
