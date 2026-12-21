import React,{useState} from 'react';
import {devLogger} from '../utils/devLogger';
export async function submitConfirmedAudioText(observationId:string,transcript:string,request:typeof fetch=globalThis.fetch){
 const review=await request.call(globalThis,'/api/brain/audio-language',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!review.ok)throw new Error('Private audio review unavailable');
 const current=(await review.json()).review;
 if(!current?.available||current.observationId!==observationId)throw new Error('Audio observation is no longer current');
 const response=await request.call(globalThis,'/api/brain/audio-language',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({observationId,transcript,confirmed:true}),signal:AbortSignal.timeout(90000)});
 const data=await response.json();
 if(!response.ok||data.persisted!==true||typeof data.reply!=='string')throw new Error('Confirmed audio pairing not saved');
 return {reply:data.reply,learning:data.learning,httpStatus:response.status};
}
/** Explicit teacher text, not an inferred transcript or an automatic chat fact. */
export function ChatAudioTranscriptTeacher({observationId,onConfirmed}:{observationId:string;onConfirmed:(text:string)=>void}){
 const [stage,setStage]=useState<'closed'|'edit'|'confirm'|'done'>('closed'),[text,setText]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const confirm=async()=>{if(busy||stage!=='confirm')return;setBusy(true);setError('');
  try{const data=await submitConfirmedAudioText(observationId,text);setStage('done');setText('');
   devLogger.recordTestEvent({kind:'audio-language-feedback',httpStatus:data.httpStatus,speechLearning:data.learning});onConfirmed(data.reply);
  }catch{setError('এই অডিওর সঙ্গে পাঠ সংরক্ষণ নিশ্চিত হয়নি। নতুন অডিও এসে থাকলে সেটির পাশে চেষ্টা করুন।');
   devLogger.recordTestEvent({kind:'client-error',errorCategory:'persistence-failure'});
  }finally{setBusy(false);}
 };
 return <section className="mt-2 text-xs space-y-2" aria-label="এই অডিওর নিশ্চিত পাঠ">
  {stage==='closed'&&<button type="button" onClick={()=>setStage('edit')} className="underline">সঠিক পাঠ যুক্ত করুন</button>}
  {(stage==='edit'||stage==='confirm')&&<>
   <p>এই অডিওতে কী বলা হয়েছে, নিজে শুনে যাচাই করা পাঠ দিন। এটি আপনার শেখানো লেখা হবে—আমার নিজে উদ্ধার করা কথা নয়।</p>
   <textarea aria-label="এই অডিওর যাচাই করা পাঠ" value={text} maxLength={1024} rows={4} disabled={busy||stage==='confirm'} onChange={e=>setText(e.target.value)} className="w-full bg-slate-950 rounded p-2"/>
   {stage==='edit'?<button type="button" disabled={!text.trim()||Array.from(text).length>512} onClick={()=>setStage('confirm')} className="underline">পাঠটি পর্যালোচনা করুন</button>:<>
    <p>নিশ্চিত করছেন: উপরের পাঠটি এই অডিওর সঠিক পাঠ? সম্মতি দিলে এই অ্যাকাউন্টে পাঠ ও derived features রাখা হবে; recording নয়।</p>
    <button type="button" disabled={busy} onClick={confirm} className="underline">হ্যাঁ, এই অডিওর সঙ্গে পাঠটি যুক্ত করে শেখান</button>
    <button type="button" disabled={busy} onClick={()=>setStage('edit')} className="ml-3 underline">সম্পাদনা করুন</button>
   </>}
   <button type="button" disabled={busy} onClick={()=>{setText('');setError('');setStage('closed');}} className="ml-3 underline">বাতিল</button>
  </>}
  {stage==='done'&&<p>নিশ্চিত পাঠের জোড়া সংরক্ষিত হয়েছে। এতে স্বয়ংক্রিয় শ্রবণ বোঝা প্রমাণিত হয় না।</p>}
  {!!error&&<p role="alert">{error}</p>}
 </section>;
}
