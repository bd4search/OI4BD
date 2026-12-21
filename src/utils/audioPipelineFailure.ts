// Fixed codes only: no exception text, file names, recording, transcript or URL.
export const audioFailureStages=['validation','file-read','decode','transport','http','response','persistence','cancelled'] as const;
export const audioFailureCodes=['unsupported-file','file-read-failed','decoder-unavailable','decode-failed','network-failed','fetch-invocation-failed','authentication-required','forbidden','http-failed','invalid-response','save-unconfirmed','aborted','unknown'] as const;
type Stage=typeof audioFailureStages[number];type Code=typeof audioFailureCodes[number];
export class AudioPipelineFailure extends Error {
 constructor(public stage:Stage,public code:Code,public httpStatus:number|null=null){super(code);this.name='AudioPipelineFailure';}
}
export function safeAudioFailure(input:unknown){
 const x=input&&typeof input==='object'?input as Record<string,unknown>:{};
 return {stage:audioFailureStages.includes(x.stage as Stage)?x.stage as Stage:null,
  code:audioFailureCodes.includes(x.code as Code)?x.code as Code:'unknown',
  httpStatus:typeof x.httpStatus==='number'&&Number.isInteger(x.httpStatus)&&x.httpStatus>=100&&x.httpStatus<=599?x.httpStatus:null};
}
export function audioFailureCategory(error:unknown){
 if(!(error instanceof AudioPipelineFailure))return 'unknown';
 if(error.code==='authentication-required')return 'authentication-required';
 if(error.code==='forbidden')return 'forbidden';if(error.code==='aborted')return 'timeout';
 if(error.code==='fetch-invocation-failed')return 'unknown';
 if(error.stage==='transport')return 'network';if(error.stage==='persistence')return 'persistence-failure';
 return 'unknown';
}
export function audioFailureUserMessage(error:unknown){
 if(!(error instanceof AudioPipelineFailure))return 'অডিও প্রক্রিয়াকরণ নিশ্চিত হয়নি। DevConsole-এর error code দেখুন।';
 if(error.stage==='decode')return 'ফোনে অডিও খুলে পড়া যায়নি। DevConsole-এ decode ধাপের code আছে।';
 if(error.code==='unsupported-file')return 'MP3/WAV দিন; ফাইলের সীমা ৮ MiB।';
 if(error.code==='authentication-required')return 'লগইন শেষ হয়েছে। আবার লগইন করে অডিও পাঠান।';
 if(error.code==='forbidden')return 'এই অনুরোধের অনুমতি পাওয়া যায়নি।';
 if(error.code==='aborted')return 'অডিও পাঠানো বাতিল হয়েছে বা সময়সীমা শেষ হয়েছে।';
 if(error.code==='fetch-invocation-failed')return 'Browser-এর অডিও request শুরু হয়নি। DevConsole-এ fetch-invocation-failed code আছে।';
 if(error.stage==='transport')return 'সার্ভারের সঙ্গে অডিওর সংযোগ হয়নি। DevConsole-এ transport code আছে।';
 return 'সার্ভারে অডিও প্রক্রিয়াকরণ/সংরক্ষণ নিশ্চিত হয়নি। DevConsole-এ ব্যর্থ ধাপ ও HTTP status আছে।';
}
