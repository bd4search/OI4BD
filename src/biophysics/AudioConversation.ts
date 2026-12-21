export interface AudioConversationState {
 version:1;count:number;latest:{seconds:number;hasSignal:boolean;label:'song'|'voice'|null;connected:boolean};
}
export function validateAudioConversation(input:unknown):AudioConversationState|undefined{
 if(input===undefined)return;
 const s=input as AudioConversationState,v=s?.latest;
 if(s?.version!==1||!Number.isSafeInteger(s.count)||s.count<1||!v||!Number.isFinite(v.seconds)||v.seconds<1||v.seconds>20||
  typeof v.hasSignal!=='boolean'||typeof v.connected!=='boolean'||!['song','voice',null].includes(v.label))throw new Error('Invalid audio conversation checkpoint');
 return {version:1,count:s.count,latest:{seconds:v.seconds,hasSignal:v.hasSignal,label:v.label,connected:v.connected}};
}
export function describeAudioConversation(state?:AudioConversationState){
 if(!state)return 'এই অ্যাকাউন্টে কোনো সংরক্ষিত অডিও-পর্যবেক্ষণ পাইনি।';
 const a=state.latest;
 return !a.hasSignal?'অডিওতে স্পষ্ট শব্দ পাইনি। আরেকবার পাঠাবেন?':
  'অডিও পেয়েছি, কিন্তু কী বলা হয়েছে এখনও বুঝতে পারিনি। শেখাতে অডিওর পাশে “সঠিক পাঠ যুক্ত করুন” ব্যবহার করতে পারেন; সাধারণ chat-এ লেখা নিজে থেকে অডিওর পাঠ হিসেবে ধরে নেব না।';
}
/** This is a teacher's stored text for identical PCM, never an ASR result. */
export function describeConfirmedReadback(transcript:string){
 return 'এই একই অডিওর জন্য আপনার আগে নিশ্চিত করা পাঠ মনে আছে:\n“'+transcript+'”\nএটি শেখানো পাঠের স্মৃতি; নতুন করে স্বাধীনভাবে শুনে লেখা নয়।';
}
export function isAudioSpeakerQuestion(text:string){
 return isAudioFollowup(text)&&/(?:\b(?:female|male|child|speaker|whose)\b|নারী|পুরুষ|শিশু|বক্তা|(?:^|\s)কার(?:\s|[?।!]|$))/iu.test(text);
}
// Bounded, explicit audio follow-up intents, not general conversational understanding.
export function isAudioFollowup(text:string){
 return text.length<=200&&/^(?:(?:সর্বশেষ|শেষ|এই|ওই)?\s*(?:অডিও|ভয়েস|ভয়েস|রেকর্ডিং).{0,80}(?:কী|কি|বুঝ|শুন|কার|নারী|পুরুষ|শিশু).{0,80}|(?:কি|কী) শুনলে|তুমি কি শুনেছ|(?:ei|oi|last|latest) (?:audio|voice|recording).{0,80}|(?:ki shunle|ki shunlen|ki shunecho)|what did you hear|what (?:was|is) (?:said|in the audio)|(?:is|was) (?:this|that) (?:a )?(?:female|male|child) voice)[?!.।\s]*$/iu.test(text.trim());
}
