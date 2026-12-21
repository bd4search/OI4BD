import React,{useEffect,useRef,useState} from 'react';
import {decodeAudioForAnalysis} from '../utils/audioDecodeClient';
import {devLogger} from '../utils/devLogger';
import {AudioResultSummary} from './AudioResultSummary';
import {evaluateAudioManually,type ExpectedAudioKind,type AudioPriorExposure} from '../utils/audioManualEvaluation';

export function AudioInputPanel({selectedFile,onClose,onResult}:{selectedFile?:File;onClose?:()=>void;onResult?:(report:unknown)=>void}={}){
 const [label,setLabel]=useState(''),[busy,setBusy]=useState(false),[report,setReport]=useState('');
 const [result,setResult]=useState<unknown>(null);
 const [expected,setExpected]=useState<ExpectedAudioKind>(''),[exposure,setExposure]=useState<AudioPriorExposure>('');
 const [file,setFile]=useState<File|null>(selectedFile??null);
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 const run=async()=>{
  if(!file||busy)return;setBusy(true);setResult(null);setExpected('');setExposure('');setReport('অডিও খোলা হচ্ছে…');
  const controller=new AbortController();request.current=controller;
  const timer=setTimeout(()=>controller.abort(),180000);
  try{
   if(!/\.(mp3|wav)$/iu.test(file.name)||file.size>8*1024**2)throw new Error('MP3/WAV, সর্বোচ্চ 8 MiB দিন।');
   const decoded=await decodeAudioForAnalysis(await file.arrayBuffer());
   if(controller.signal.aborted)throw new Error('সময় শেষ হয়েছে বা পরীক্ষা বন্ধ হয়েছে; সফল ফল নিশ্চিত হয়নি।');
   setReport('নিজের laptop server-এ neural-time পরীক্ষা হচ্ছে; কয়েক মিনিট লাগতে পারে…');
   const response=await fetch('/api/brain/audio',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream',...(label?{'X-OI-Audio-Label':label}:{})},body:decoded.pcm,signal:controller.signal});
   const data=await response.json();if(!response.ok||!data.persisted)throw new Error('অডিও state সংরক্ষণ নিশ্চিত হয়নি। লগইন, signal ও reference সীমা পরীক্ষা করুন।');
   const full={...data.report,metadata:decoded.metadata,persisted:data.persisted};
   devLogger.recordAudioDiagnostic(full);
   setResult(full);setReport(JSON.stringify(full,null,2));setLabel('');
   devLogger.recordTestEvent({kind:'audio-result',httpStatus:response.status,audio:{seconds:data.report.features.seconds,frames:data.report.features.frames,
    status:data.report.comparison.status,label:data.report.comparison.label,referenceCount:data.report.referenceCount,referenceStatus:data.report.referenceStatus,persisted:true}});
   onResult?.(full);
  }catch(error){setReport(error instanceof Error?error.message:'অডিও পরীক্ষা ব্যর্থ।');}
  finally{clearTimeout(timer);setBusy(false);}
 };
 const review=evaluateAudioManually(result,expected,exposure);
 const copyReport=result?JSON.stringify({...result as object,manualEvaluation:review},null,2):report;
 return <section className="text-xs text-slate-200 bg-slate-950 p-2 border border-slate-700 rounded-lg max-h-80 overflow-auto">
  <div className="flex justify-between"><h4 className="text-cyan-300">অডিও পরীক্ষা — MP3/WAV</h4>{onClose&&<button type="button" onClick={onClose}>বন্ধ করুন</button>}</div>
  <p className="my-2">শুধু পরীক্ষা করতে নিচের বোতাম চাপুন। নতুন নমুনা শেখাতে চাইলে আগে ধরন বেছে নিন। সর্বোচ্চ প্রথম ২০ সেকেন্ড নিজের laptop server-এ যায়; বাইরের service লাগে না।</p>
  {file&&<p className="break-all">বেছে নিয়েছেন: {file.name}</p>}
  {!selectedFile&&<input aria-label="অডিও ফাইল" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]??null);setLabel('');setResult(null);setExpected('');setExposure('');setReport('');}}/>}
  <label className="block my-2">কী করতে চান? <select aria-label="অডিও reference label" value={label} disabled={busy} onChange={e=>setLabel(e.target.value)} className="bg-slate-900 border rounded ml-2">
   <option value="">শুধু পরীক্ষা</option><option value="song">এটি গান—নমুনা রাখুন</option><option value="voice">এটি শুধু voice—নমুনা রাখুন</option>
  </select></label>
  <button type="button" disabled={!file||busy} className="underline text-cyan-300 my-2" onClick={run}>{busy?'পরীক্ষা চলছে…':label?'নমুনা রাখুন':'অডিও পরীক্ষা করুন'}</button>
  {result?(onResult?<p role="status">ফল নিচে brain-এর chat উত্তরে এসেছে। পর্যালোচনা ও একত্রিত রিপোর্ট এখানে আছে।</p>:<AudioResultSummary report={result}/>):<p role="status">{report||'ফল এখানে সহজ বাংলায় দেখাবে।'}</p>}
  {!!result&&<details><summary className="cursor-pointer text-cyan-300">ফল যাচাই / একত্রিত রিপোর্ট কপি</summary><fieldset className="border border-slate-700 p-2 my-2 space-y-2">
   <legend>এবার ফল যাচাই করুন</legend>
   <p>নতুন পরীক্ষা: আগে না শেখানো অন্য একটি MP3/WAV দিন, “শুধু পরীক্ষা” রাখুন। পরিচিত ফাইল বারবার মেলা নতুন শব্দ চেনার পরীক্ষা নয়।</p>
   <label className="block">অডিওটি আসলে কী? <select aria-label="পরীক্ষার সঠিক পরিচয়" value={expected} onChange={e=>setExpected(e.target.value as ExpectedAudioKind)} className="bg-slate-900 border rounded">
    <option value="">বেছে নিন</option><option value="song">গান</option><option value="voice">শুধু কথা / voice</option>
   </select></label>
   <label className="block">আগে নমুনা রেখেছিলেন? <select aria-label="আগে শেখানোর অবস্থা" value={exposure} onChange={e=>setExposure(e.target.value as AudioPriorExposure)} className="bg-slate-900 border rounded">
    <option value="">বেছে নিন</option><option value="new">না—অন্য নতুন recording</option><option value="previously-saved">হ্যাঁ—এই recording আগেই রেখেছি</option><option value="unknown">নিশ্চিত নই</option>
   </select></label>
   <p role="status">{review.outcome==='not-reviewed'?'ফল দেখার পরে এই দুটি উত্তর দিন।':review.outcome==='enrollment-not-test'?'এইবার নমুনা রাখা হয়েছিল; নতুন নমুনার স্বতন্ত্র পরীক্ষা হিসেবে গণনা হয়নি।':review.outcome==='abstained'?'সিস্টেম নিশ্চিত পরিচয় দেয়নি; এটিকে সঠিক শনাক্তকরণ বলছি না।':review.outcome==='matched-user-label'?'ফল আপনার দেওয়া পরিচয়ের সঙ্গে মিলেছে।':'ফল আপনার দেওয়া পরিচয়ের সঙ্গে মেলেনি—রিপোর্ট পাঠান।'}</p>
   <p>এই উত্তর শুধু রিপোর্টে যাবে; নমুনা বা শেখার weights বদলাবে না। ফোনে page reload করলে এই পর্যালোচনা মুছে যাবে। “নতুন” বলা স্বাধীনভাবে যাচাই হয়নি।</p>
   <label className="block">একসঙ্গে কপি করে পাঠান
    <textarea aria-label="ফল ও যাচাইয়ের একত্রিত রিপোর্ট" readOnly rows={4} value={copyReport} onFocus={e=>e.currentTarget.select()} className="w-full bg-slate-950 font-mono"/>
   </label>
  </fieldset></details>}
  <details><summary className="cursor-pointer text-slate-400">বিস্তারিত রিপোর্ট — সমস্যা হলে পাঠাবেন</summary>
   <p>এখানে technical features আছে। সাধারণ ব্যবহারে এটি খুলতে হবে না। Lyrics/transcription করা হয়নি।</p>
   <textarea aria-label="কপি করার অডিও রিপোর্ট" readOnly rows={7} value={copyReport} onFocus={e=>e.currentTarget.select()} className="w-full bg-slate-950 font-mono"/>
  </details>
 </section>;
}
