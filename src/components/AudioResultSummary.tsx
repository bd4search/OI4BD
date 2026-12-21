import React from 'react';
const record=(value:unknown):Record<string,any>=>value&&typeof value==='object'?value as Record<string,any>:{};
const count=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0&&value<=16?value:null;
const seconds=(value:unknown,max=600)=>typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=max?value.toLocaleString('bn-BD',{maximumFractionDigits:2}):null;
export function describeAudioResult(input:unknown){
 const r=record(input),comparison=record(r.comparison),meta=record(r.metadata);
 const label=comparison.label==='song'?'গানের':comparison.label==='voice'?'voice অডিওর':null;
 let title='ফলটি নিশ্চিতভাবে পড়া যায়নি।',next='প্রয়োজনে নিচের বিস্তারিত রিপোর্ট পাঠান।';
 if(comparison.status==='reference-similarity'&&label){title='আগের '+label+' নমুনার সঙ্গে মিলেছে।';next='এটি পরিচিত নমুনার সঙ্গে মিল; নতুন সব গান বা কথার অর্থ বোঝার প্রমাণ নয়।';}
 else if(comparison.status==='uncertain'){title='নিশ্চিত মিল পাইনি।';next='জোর করে গান বা voice বলিনি। অন্য একটি পরিষ্কার নমুনা দিয়ে পরীক্ষা করতে পারেন।';}
 else if(comparison.status==='insufficient-signal'){title='শব্দ খুব দুর্বল বা প্রায় নীরব।';next='স্পষ্ট শব্দ আছে এমন অংশ দিন; এই অংশ থেকে নিশ্চিত সিদ্ধান্ত দিইনি।';}
 else if(comparison.status==='insufficient-references'){
  title=r.referenceStatus==='stored-user-label'?'আপনার দেওয়া পরিচয়ে নমুনাটি রাখা হয়েছে।':'তুলনার জন্য যথেষ্ট ধরনের নমুনা নেই।';
  next=r.referenceStatus==='stored-user-label'?'তুলনা হয়েছিল এটি রাখার আগে। এবার “শুধু পরীক্ষা” দিয়ে দিন; গান ও voice—দুই ধরনের নমুনা প্রয়োজন।':'প্রথমে একটি গান ও একটি শুধু voice নমুনা আলাদাভাবে রাখুন।';
 }
 const note=r.referenceStatus==='duplicate'?'এটি আগেই রাখা আছে; নতুন কপি যোগ হয়নি। এটি কোনো ত্রুটি নয়।':
  r.referenceStatus==='stored-user-label'?'নতুন নমুনা রাখা হয়েছে। আপনার দেওয়া পরিচয় স্বাধীনভাবে যাচাই করা হয়নি।':
  r.referenceStatus==='not-requested'?'নমুনার তালিকা বদলানো হয়নি; শুধু পরীক্ষা করেছেন।':'নমুনা রাখার অবস্থা অজানা।';
 const used=seconds(meta.analyzedSeconds,20),total=seconds(meta.originalDurationSeconds),references=count(r.referenceCount);
 return {title,next,note,references,coverage:used!==null&&total!==null?
  (meta.completeFileAnalyzed===true?'পুরো '+used+' সেকেন্ড পরীক্ষা হয়েছে।':'মোট '+total+' সেকেন্ডের প্রথম '+used+' সেকেন্ড পরীক্ষা হয়েছে; বাকিটা নয়।'):'বিশ্লেষণের সময়সীমা পাওয়া যায়নি।',
  persistence:r.persisted===true?'এই অ্যাকাউন্টের বিশ্লেষণের অবস্থা সংরক্ষিত।':'সংরক্ষণ নিশ্চিত হয়নি।',
  rawRecording:r.storedRawAudio===false?'অডিও recording রাখা হয়নি।':'অডিও recording রাখার অবস্থা রিপোর্টে নিশ্চিত নয়।'};
}
export function AudioResultSummary({report}:{report:unknown}){
 const summary=describeAudioResult(report);
 const link=record(record(report).earBrainConnection);
 return <section aria-label="অডিওর সহজ ফল" role="status" className="p-3 my-2 rounded-lg border border-cyan-800 bg-slate-900 space-y-2">
  <p className="font-semibold text-cyan-200">{summary.title}</p><p>{summary.note}</p><p>{summary.next}</p>
  <p>{summary.coverage}</p>{summary.references!==null&&<p>আপনার অ্যাকাউন্টে নমুনা: {summary.references.toLocaleString('bn-BD')}টি।</p>}
  <p>{summary.persistence} {summary.rawRecording}</p>
  {link.schema==='oi.ear-brain-link.v1'&&<p>কানের পরীক্ষামূলক মডেল থেকে মূল brain-এর দুটি sensory কোষে সংকেতের পথ {link.connected===true?'সক্রিয়':'বন্ধ'}। এটি পুরো মানব কান নয়; কোষের simulation সময় অডিওর সময়ের সমান নয়। নমুনা মেলানোর সিদ্ধান্ত এখনও আলাদা পদ্ধতির।</p>}
  <p className="text-slate-400">গানের কথা লেখা, অর্থ বোঝা বা মানুষের মতো শ্রবণক্ষমতা এখানে যোগ হয়নি।</p>
 </section>;
}
