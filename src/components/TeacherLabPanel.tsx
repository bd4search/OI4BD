import React,{useEffect,useRef,useState} from 'react';
type Event={seq:number;at:number;kind:string;payload:unknown};
const schoolReasons:Record<string,string>={EVIDENCE_REQUIRED:'পাঠের পক্ষে স্থানীয় যাচাইকৃত উৎস বা হিসাব নেই; স্মৃতিতে যোগ হয়নি। অন্য topic চলবে।',NO_NEW_LESSON:'এই চক্রে নতুন তথ্য যোগ হয়নি; পুরোনো একই পাঠ বারবার শক্ত করা হয়নি।',APPLICATION_UNCERTAIN:'শেখানো commit নিশ্চিত নয়; পরীক্ষা পর্যন্ত শিক্ষা বিরতিতে।',RECALL_NOT_CONFIRMED:'তথ্য রাখা হলেও ছাত্রের readback নিশ্চিত হয়নি; পরীক্ষা প্রয়োজন।',STUDENT_INDEX_CAPACITY:'স্মৃতি-index-এর জায়গা বাড়ানো প্রয়োজন; পুরোনো তথ্য সরিয়ে নতুন পাঠ ঢোকানো হয়নি।',STUDENT_REPLAY_PENDING:'স্মৃতির index হালনাগাদ হচ্ছে।',STUDENT_BUSY:'ছাত্রের অন্য শেখার কাজ চলছে।',LOW_DISK_SPACE:'Disk space কম; নতুন পাঠ অপেক্ষায়।',LOG_CAPACITY:'Log-এর সংরক্ষণসীমা পূর্ণ; পুরোনো log মুছে চলা হয়নি।',INTERACTIVE_PREEMPTED:'আপনার কথোপকথনকে আগে সময় দেওয়া হচ্ছে।',LOCAL_TEACHER_NOT_READY_OR_BUSY:'স্থানীয় teacher এখন প্রস্তুত নয় বা ব্যস্ত; পরে আবার চেষ্টা হবে।'};
async function request(path:string,body?:unknown){
 const r=await fetch('/api/brain/teachers/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',
  headers:body===undefined?undefined:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 const d=await r.json();if(!r.ok)throw new Error(d.error??'Teacher request failed');return d;
}
export function TeacherLabPanel(){
 const [status,setStatus]=useState<any>(),[lessons,setLessons]=useState<any[]>([]),[events,setEvents]=useState<Event[]>([]);
 const [topic,setTopic]=useState('Basic science and everyday knowledge; concise English lessons'),[rounds,setRounds]=useState(3);
 const [auto,setAuto]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const [school,setSchool]=useState<any>(),[schoolMinutes,setSchoolMinutes]=useState(0),[schoolAuto,setSchoolAuto]=useState(true),[progress,setProgress]=useState<any>();
 const schoolLoaded=useRef(false);
 const cursor=useRef(0);
 const refresh=async()=>{
  const [s,l,e,c,p]=await Promise.all([request('status'),request('lessons'),request('events?after='+cursor.current),request('school/status'),request('progress')]);
  setStatus(s);setLessons(l.lessons);setSchool(c);setProgress(p);
  if(!schoolLoaded.current){schoolLoaded.current=true;setSchoolMinutes(c.intervalMinutes);setSchoolAuto(c.autoApplyReviewed);}
  if(e.events.length){cursor.current=Math.max(cursor.current,e.events.at(-1).seq);setEvents(old=>[...new Map([...old,...e.events].map(row=>[row.seq,row])).values()].sort((a,b)=>a.seq-b.seq).slice(-200));}
 };
 useEffect(()=>{let stopped=false,working=false;
  const tick=async()=>{if(stopped||working)return;working=true;try{await refresh();if(!stopped)setError('');}catch(e){if(!stopped)setError((e as Error).message);}finally{working=false;}};
  void tick();const timer=setInterval(()=>void tick(),3000);return()=>{stopped=true;clearInterval(timer);};
 },[]);
 const act=async(path:string,body:unknown)=>{setBusy(true);setError('');try{await request(path,body);await refresh();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 const schoolConfig=(enabled:boolean)=>({enabled,intervalMinutes:schoolMinutes,roundsPerCycle:school?.roundsPerCycle??1,topics:school?.topics??[],autoApplyReviewed:schoolAuto});
 return <section className="rounded-2xl border border-cyan-800 bg-slate-950 text-slate-100 p-4 space-y-4" aria-label="Local AI Teacher Lab">
  <h2 className="text-lg font-semibold">Local AI Teacher Lab</h2>
  <p className="text-sm text-slate-400">আপনি শুধু topic জমা দিন; দুই local model স্বয়ংক্রিয়ভাবে পাঠ ও review চালাবে। Topic না থাকলে curriculum চলবে। এককালীন পাঠ হাতে review করা যায়; ধারাবাহিক শিক্ষায় teacher-review পাস করা পাঠ স্বয়ংক্রিয়ভাবে রাখার আলাদা নিয়ন্ত্রণ আছে। Auto memory-তে স্থানীয় curator-reviewed reference-এর canonical পাঠ বা হিসাব করা অঙ্কই যায়; model-এর বাড়তি বক্তব্য যায় না। এই reference corpus সীমিত; অন্য topic-এর প্রস্তাব উৎসের অপেক্ষায় থাকে। শেখা এখানে উৎসসহ explicit memory; ভাষার weights বা মানবসম বোঝার প্রমাণ নয়।</p>
  <div className="rounded-xl border border-emerald-800 p-3 space-y-2" aria-label="ধারাবাহিক শিক্ষক">
   <h3 className="font-semibold">ধারাবাহিক শিক্ষক ও topic queue</h3>
   <p className="text-sm">অবস্থা: {school?(school.enabled?'চালু':'বিরতিতে'):'সংযোগের অপেক্ষায়'} · {school?.continuous?'বিরতিহীন ধারাবাহিক পাঠ':'নির্ধারিত বিরতি'} · চক্র: {school?.cycles??0} · {school?.activeRun?'পাঠ চলছে':'পরের সুযোগের অপেক্ষা'}</p>
   {school?.lastError&&<p className="text-xs text-amber-300">{schoolReasons[school.lastError]??'শেষ কাজ নিশ্চিত হয়নি; বিস্তারিত teacher log দেখুন।'} ({school.lastError})</p>}
   <label className="block text-sm">চক্রের বিরতি (০ = একটির পরে আরেকটি) <input aria-label="শিক্ষার বিরতি" type="number" min={0} max={1440} className="w-20 bg-slate-900 p-2 rounded" value={schoolMinutes} onChange={e=>setSchoolMinutes(Number(e.target.value))}/></label>
   <label className="flex gap-2 text-sm"><input type="checkbox" checked={schoolAuto} onChange={e=>setSchoolAuto(e.target.checked)}/>Teacher-review এবং source/হিসাব যাচাই পাস করা পাঠ স্বয়ংক্রিয়ভাবে স্মৃতিতে রাখুন—স্বাধীন সত্য যাচাই হিসেবে নয়</label>
   <div className="flex flex-wrap gap-2">
    <button className="bg-emerald-800 rounded px-3 py-2 disabled:opacity-40" disabled={busy||!school} onClick={()=>void act('school/configure',schoolConfig(true))}>চালু / সেটিং সংরক্ষণ</button>
    <button className="bg-rose-800 rounded px-3 py-2 disabled:opacity-40" disabled={busy||!school?.enabled} onClick={()=>void act('school/configure',schoolConfig(false))}>ধারাবাহিক শিক্ষা বিরতি</button>
   </div>
   <p className="text-xs text-slate-400">প্রতিটি lesson-এ আপনার approval লাগে না। পুরোনো জ্ঞানের সঙ্গে বিরোধ থাকলে সেই পাঠ আলাদা থাকে, সেটিকে শেখা হয়েছে বলা হয় না। PC/server চালু থাকলে বিষয় ঘুরিয়ে পাঠ চলে; browser খোলা রাখা লাগে না। নিচের topic queue-তে দিলে সেটি আগে শেখানো হয়। Chat/audio এলে background পাঠ থামে ও পরে সুযোগ নেয়। অসম্পূর্ণ commit নিজে থেকে আবার প্রয়োগ হয় না।</p>
   <details><summary>Queue ও নির্ধারিত বিষয়</summary><p className="text-xs">{school?.topics?.join(' · ')}</p>
    <div className="max-h-48 overflow-auto text-xs">{school?.jobs?.map((j:any)=><p key={j.id}>{j.status} · {j.topic}{j.assessment?` · নতুন সংরক্ষণ ${j.assessment.newlyArchived} · readback নিশ্চিত ${j.assessment.readbackConfirmed}`:''}</p>)}</div>
   </details>
  </div>
  <p className="text-sm">Runtime: {status?.runtimeReady?'স্থানীয় সংযোগ আছে':'প্রস্তুত নয়'} · Models: {status?.available?.map((m:any)=>m.name).join(', ')||'কোনোটিই পাওয়া যায়নি'}</p>
  <p className="text-xs text-slate-400">পাঠ যাচাইয়ের সংস্করণ: {status?.policyRevision??'সংযোগের অপেক্ষায়'}। Placeholder ও শুধু পাঠের বর্ণনা বাদ দেওয়া হয়; এই পরীক্ষা সাধারণ fact verification নয়।</p>
  <details className="rounded-xl border border-cyan-900 p-3"><summary>শেখার অগ্রগতি, উৎসের ঘাটতি ও নতুন প্রশ্নের পরীক্ষা</summary>
   <p className="text-sm">স্থানীয় উৎসসমর্থিত পাঠ: {status?.referenceCards??0}। নতুনভাবে করা প্রশ্ন/উত্তর না দেওয়ার পরীক্ষা: {progress?.assessmentSummary?.tested??0}টি · পাস {progress?.assessmentSummary?.passed??0} · ব্যর্থ {progress?.assessmentSummary?.failed??0}।</p>
   <p className="text-xs text-slate-400">প্রতি পাঁচ চক্র পরে একটি evaluation-only প্রশ্ন পরীক্ষা হয়। এই প্রশ্ন teaching prompt বা training corpus-এ যায় না। এটি সংরক্ষিত উত্তর খুঁজে পাওয়ার পরীক্ষা; সাধারণ reasoning বা language weights শেখার প্রমাণ নয়।</p>
   <div className="text-xs space-y-1 mt-2">{progress?.coverage?.map((c:any)=><p key={c.topic}>{c.topic} · উৎসের পাঠ {c.referenceLessons} · সংরক্ষিত {c.learned} · বাকি {c.remaining} · বিরোধ {c.conflicts}{c.status==='source-gap'?' · উৎস প্রয়োজন':''}</p>)}</div>
   <div className="text-xs space-y-1 mt-2">{progress?.assessments?.slice(0,20).map((a:any)=><p key={a.id}>{a.passed?'পাস':'ব্যর্থ'} · {a.language} · {a.query} · {a.retrievalStatus}</p>)}</div>
   <a className="inline-block underline mt-2 text-sm" href="/api/brain/teachers/training-corpus.json" download>শুধু উৎসসমর্থিত training/test প্রস্তুতি ডাউনলোড</a>
   <p className="text-xs text-slate-400">একই source document-এর পাঠ এক partition-এ থাকে। Private chat/নাম এবং evaluation প্রশ্ন নেই। Download করা বা স্মৃতি রাখা মানেই weights train হওয়া নয়।</p>
  </details>
  <p className="text-xs text-slate-400">Chat-এ ভিন্ন ভাষায় প্রশ্ন করলে শুধু বর্তমান প্রশ্ন ও আপনার অনুমোদিত teacher-পাঠ স্থানীয় model দিয়ে মেলানো হতে পারে। পুরোনো chat-history পাঠানো হয় না; উত্তরে সংরক্ষিত লেখাই ফেরে। মিল নিশ্চিত না হলে উত্তর চাপিয়ে দেওয়া হয় না। এটি মানব ভাষাবোধের পূর্ণ মডেল নয়।</p>
  <p className="text-xs text-slate-400">শব্দের অর্থ শেখালে বর্তমান বক্তব্যটি স্থানীয় সহায়ক model ব্যাখ্যা করতে পারে। বোঝা সম্পর্ক আপনার বক্তব্যের উৎসসহ রাখা হয় এবং পরের প্রশ্নে ব্যবহার হতে পারে; এটি স্বাধীনভাবে যাচাইকৃত অর্থ নয়। নতুন সম্পর্ক বুঝতে সময় লাগতে পারে।</p>
  <label className="block text-sm">শুধু নির্বাচিত curriculum বিষয় (পুরোনো private chat পাঠানো হয় না)
   <input className="block w-full bg-slate-900 border border-slate-700 rounded p-2 mt-1" maxLength={300} value={topic} onChange={e=>setTopic(e.target.value)}/></label>
  <button className="bg-emerald-800 rounded px-3 py-2 disabled:opacity-40" disabled={busy||!school||!topic.trim()} onClick={()=>void act('school/topics',{topic:topic.trim()})}>Topic জমা দিন — বাকিটা স্বয়ংক্রিয়</button>
  <details><summary>ঐচ্ছিক: এককালীন পাঠ ও নিজের review</summary><label className="block text-sm">পাঠ সংখ্যা (১–২০) <input aria-label="পাঠ সংখ্যা" className="bg-slate-900 rounded p-2 w-20" type="number" min={1} max={20} value={rounds} onChange={e=>setRounds(Number(e.target.value))}/></label>
  <label className="flex gap-2 text-sm"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>শুধু server-যাচাইকৃত সঠিক অঙ্ক স্বয়ংক্রিয়ভাবে শেখাতে অনুমতি দিন</label>
  <div className="flex flex-wrap gap-2">
   <button disabled={busy||!!status?.activeRun||status?.available?.length!==2} className="bg-cyan-700 rounded px-4 py-2 disabled:opacity-40" onClick={()=>void act('start',{topic:topic.trim(),models:['qwen3:4b','granite3.3:2b'],rounds,autoArithmetic:auto})}>শিক্ষা চালু করুন</button>
   <button disabled={busy||!status?.activeRun} className="bg-rose-800 rounded px-4 py-2 disabled:opacity-40" onClick={()=>void act('stop',{})}>বর্তমান পাঠ বন্ধ করুন</button>

  </div>
  </details>
  <div className="flex gap-2">   <a className="border rounded px-3 py-2" href="/api/brain/teachers/report.json" download>Report JSON</a>
   <a className="border rounded px-3 py-2" href="/api/brain/teachers/events.ndjson" download>সব teacher log</a></div>
  {error&&<p role="alert" className="text-amber-300">{error}</p>}
  <p className="text-xs text-slate-400">PC/server চালু থাকা অবস্থায় background কাজ চলে; browser বন্ধ করলেও log থাকে। Restart-এ পুরোনো interrupted run replay হয় না; ধারাবাহিক সূচি চালু থাকলে পরে নতুন চক্র শুরু হয়। Agree করা fact verification নয়।</p>
  <p className="text-xs text-slate-400">পাঠ English-এ তৈরি হয় (reviewer-এর ভাষা-সীমার জন্য)। সর্বশেষ ১০০টি পাঠ ও ২০০টি event এখানে দেখা যায়; সব event download-এ। সক্রিয় log {status?.eventCount??0}/{status?.eventCapacity??100000} · compressed history {status?.journal?.archivedEvents??0}। পুরোনো event lossless compression-এ থাকে; সব log download-এ পাওয়া যায়। Disk কম বা archive যাচাই ব্যর্থ হলে শিক্ষা থামে।</p>
  <div className="space-y-3">{lessons.map(l=><article key={l.id} className="border border-slate-700 rounded p-3 break-words">
   <div className="text-xs text-cyan-300">{l.status} · round {l.round}</div><h3 className="font-semibold">{l.payload.key}</h3><p>{l.payload.value}</p>
   {l.review&&<p className="text-sm text-slate-400">Reviewer: {l.review.decision} — {l.review.reason}</p>}
   {l.review&&typeof l.review.topicRelevant==='boolean'&&<p className="text-xs text-slate-400">Topic-এর সঙ্গে মিল: {l.review.topicRelevant?'হ্যাঁ':'না'} · দাবির পুনরাবৃত্তি: {l.status==='awaiting-evidence'?'উৎসের অপেক্ষায়':l.review.novel?'screen পাস':'পুনরাবৃত্তি'}। এটি model ও স্থানীয় নিয়মের screen; স্বাধীন সত্যযাচাই নয়।</p>}
   <p className="text-xs text-slate-400">শেখানোর পরে প্রশ্ন: মনে করো: {l.payload.key}</p>
   {l.status==='awaiting-evidence'&&<p className="text-amber-300 text-sm">শুধু model-এর সম্মতি যথেষ্ট নয়। যাচাইকৃত স্থানীয় উৎস বা হিসাব না থাকায় এই পাঠ স্মৃতিতে যোগ হয়নি।</p>}
   {l.status==='quarantined'&&<p className="text-amber-300 text-sm">আগের যাচাইহীন AI-পাঠ সক্রিয় স্মৃতি থেকে প্রত্যাহার করা হয়েছে; মূল history রাখা আছে।</p>}
   {l.status==='corrected'&&<p className="text-emerald-300 text-sm">মূল history রেখে উৎসসহ সংশোধিত revision যোগ হয়েছে।</p>}
   {l.status==='pending'&&<button className="mt-2 bg-emerald-800 rounded px-3 py-2 disabled:opacity-40" disabled={busy} onClick={()=>void act('lessons/'+l.id+'/approve',{confirmed:true})}>পাঠটি review করেছি—শেখান</button>}
   {l.status==='withheld'&&<p className="text-amber-300 text-sm">পুরোনো জ্ঞানের সঙ্গে বিরোধ থাকায় এই পাঠ মূল স্মৃতিতে যোগ হয়নি; অন্য পাঠ চলবে।</p>}
   {l.status==='deferred'&&<p className="text-amber-300 text-sm">পুরোনো স্মৃতি পড়া নিশ্চিত না হওয়ায় নতুন তথ্য লেখা হয়নি। পরে নিয়মিত চক্রে আবার চেষ্টা করা যাবে; এটিকে শেখা বা uncertain commit বলা হয়নি।</p>}
   {l.status==='uncertain'&&<p className="text-amber-300 text-sm">শেখা commit নিশ্চিত নয়; পরীক্ষা ছাড়া retry হবে না।</p>}
   {l.receipt?.evidence?.kind==='curated-source'&&<p className="text-sm text-emerald-300">Canonical reference-এর পাঠ সংরক্ষিত; model-এর বাড়তি বক্তব্য নয়। <a className="underline" href={l.receipt.evidence.sourceUrl} target="_blank" rel="noreferrer">প্রকাশিত উৎস</a></p>}
   {l.receipt?.deterministicArithmeticVerified&&<p className="text-sm text-emerald-300">অঙ্কটি স্থানীয় হিসাব দিয়ে যাচাই হয়েছে।</p>}
   {l.receipt&&<pre className="text-xs whitespace-pre-wrap mt-2">{JSON.stringify(l.receipt,null,2)}</pre>}
  </article>)}</div>
  <details><summary>চলমান teacher log (সর্বশেষ ২০০টি; সব log download-এ)</summary>
   <div className="max-h-80 overflow-auto text-xs space-y-2 mt-2">{events.map(e=><pre className="whitespace-pre-wrap break-words" key={e.seq}>{new Date(e.at).toLocaleString()} · {e.kind}{'\n'}{JSON.stringify(e.payload)}</pre>)}</div>
  </details>
 </section>;
}
