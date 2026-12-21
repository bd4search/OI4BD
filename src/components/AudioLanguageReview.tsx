import React,{useState} from 'react';import {devLogger} from '../utils/devLogger';
/** Private, explicit teacher input. Not part of normal chat or a share-text log. */
export function AudioLanguageReview(){
 const [review,setReview]=useState<any>(null),[text,setText]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const load=async()=>{if(busy)return;setBusy(true);try{
  const r=await fetch('/api/brain/audio-language',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw new Error();
  setReview((await r.json()).review);setMessage('');
 }catch{setMessage('ব্যক্তিগত অডিও observation পাওয়া যায়নি। লগইন পরীক্ষা করুন।');}finally{setBusy(false);}};
 const teach=async()=>{if(busy||!review?.observationId||!text.trim())return;setBusy(true);try{
  const r=await fetch('/api/brain/audio-language',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({observationId:review.observationId,transcript:text,confirmed:true}),signal:AbortSignal.timeout(90000)});
  const data=await r.json();if(!r.ok||data.persisted!==true)throw new Error();
  setMessage(data.reply);setReview(null);setText('');
  devLogger.recordTestEvent({kind:'audio-language-feedback',httpStatus:r.status,speechLearning:data.learning});
 }catch{setMessage('পাঠ-জোড়া সংরক্ষণ নিশ্চিত হয়নি। পুরোনো observation, বেশি দীর্ঘ পাঠ, দ্বন্দ্ব বা capacity পরীক্ষা করুন; পুনরায় পাঠানোর আগে অবস্থা দেখুন।');}finally{setBusy(false);}};
 return <section className="p-3 text-xs space-y-2" aria-label="নিশ্চিত অডিও পাঠ শেখানো">
  <p>এটি supervised audio–text শেখানো; সাধারণ কথাবোঝা প্রমাণিত নয়। Routed spike/cell features ও আপনার লেখা পাঠ এই অ্যাকাউন্টে সংরক্ষিত হয়; recording রাখা হয় না। Share report-এ পাঠ/weights যায় না।</p>
  <button type="button" disabled={busy} className="underline" onClick={load}>সর্বশেষ শোনা অডিওর শেখার অবস্থা দেখুন</button>
  {review&&<p>অপেক্ষমাণ অডিও: {review.available?'আছে':'নেই'} · শেখানো জোড়া: {review.examples} · weight updates: {review.updates}</p>}
  {!!review?.candidateText&&<details><summary>নিজস্ব model-এর অযাচাইকৃত অনুমান—সঠিক ধরে নেবেন না</summary><p>{review.candidateText}</p></details>}
  {!!review?.available&&<><textarea aria-label="আপনার নিশ্চিত করা অডিওর সঠিক পাঠ" maxLength={1024} rows={4} value={text} onChange={e=>setText(e.target.value)} className="w-full bg-slate-950"/>
   <button type="button" disabled={busy||!text.trim()} onClick={teach}>আমি পাঠটি শুনে যাচাই করেছি—জুড়ে শেখান</button></>}
  <p role="status">{message}</p>
 </section>;
}
