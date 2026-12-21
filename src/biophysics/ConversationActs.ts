import {nonAssertedTurn} from './DiscourseTurn';
export type ConfirmationAct='accept'|'reject'|'uncertain';
/** Vocabulary for a conversational act, never an answer/name lookup table.
 * Whole-turn grounding prevents an embedded yes from authorizing a mutation. */
export function confirmationAct(raw:string):ConfirmationAct|null{
 if(raw.length>160||nonAssertedTurn(raw)||/[?؟]/u.test(raw))return null;
 const text=raw.normalize('NFC').toLowerCase().replace(/[.!।,;]+/gu,' ').replace(/\s+/gu,' ').trim();
 const positive=/^(?:yes|yeah|yep|yup|ha|haa|han|hya|hyan|ji|jee|হ্যাঁ|হ্যা|হাঁ|জি|জী|confirm|confirmed|নিশ্চিত|নিশ্চিত করছি|ঠিক আছে|thik ache|thik ase|okay|ok|i confirm|yes please|please confirm|go ahead|proceed|ata sotto|এটা সত্য)$/u;
 const negative=/^(?:no|nope|na|nah|না|নাহ|নাই|nai|cancel|cancel it|বাতিল|বাতিল করুন|batil|do not change it|don't change it|পরিবর্তন করবেন না)$/u;
 if(positive.test(text))return 'accept';
 if(negative.test(text))return 'reject';
 if(/^(?:maybe|perhaps|not sure|hmm|হুম|জানি না|নিশ্চিত নই|পরে|later)$/u.test(text))return 'uncertain';
 // Mixed or qualified assent is not an unambiguous authorization.
 if(/^(?:yes|yeah|ha|haa|জি|হ্যাঁ|no|না|na)\s/u.test(text))return 'uncertain';
 return null;
}

/** These are implemented operations and their bounds, not a model-generated
 * biography. All paraphrases of the capability intent use this same report. */
export const dialogueCapabilities=Object.freeze([
 {id:'memory',description:'আপনার দেওয়া নাম, তথ্য ও শেখানো শব্দের সম্পর্ক উৎসসহ রেখে পরে উদ্ধার করতে পারি।'},
 {id:'relations',description:'চেনা ভাষা/ব্যাকরণে কিছু সম্পর্ক ও প্রশ্ন বুঝি; নতুনভাবে বলা প্রশ্নে স্থানীয় সহায়ক model দিয়ে অর্থ মেলানোর চেষ্টা করি।'},
 {id:'audio',description:'পাঠানো অডিওর সংকেত বিশ্লেষণ করতে পারি এবং আপনার নিশ্চিত করা পাঠ থেকে শিখতে পারি; নতুন সব কথার নির্ভরযোগ্য transcript নিজে করতে পারি না।'},
]);
export function describeDialogueCapabilities(){return 'এই website-এ আমার কাজ হলো আপনার সঙ্গে কথা বলা এবং আপনার শেখানো তথ্য ব্যবহার করা।\n'+dialogueCapabilities.map(c=>c.description).join('\n')+'\nসব ভাষা, প্রশ্ন বা reasoning নির্ভুলভাবে পারি না। কিছু না বুঝলে স্পষ্ট করে জানানো উচিত।';}
