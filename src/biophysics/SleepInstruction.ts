/** Conservative control-intent safeguard, NOT general language understanding.
 * A quotation/topic/negation mentioning rest must never become a body command.
 * Only an entire, bounded, explicit assistant-directed instruction is accepted.
 */
export function sleepInstruction(text:string):'sleep'|'wake'|null{
 const s=text.trim().toLowerCase().replace(/[.!।]+$/u,'').trim();
 if(s.length>160||/["'“”‘’«»\n\r]/u.test(s))return null;
 const prefix='(?:(?:এখন অনেক রাত|এখন রাত|এখন|অনেক রাত|ekhon onek rat|ekhon rat|ekhon|এবার)[,،]?\\s+)?';
 const person='(?:(?:তুমি|আপনি|তোমরা|tumi|apni|তাহলে তুমি)\\s+)?';
 if(new RegExp('^'+prefix+person+'(?:ঘুমাও|ঘুমান|ঘুমিয়ে পড়ো|ঘুমিয়ে পড়ো|বিশ্রাম নাও|ghumao|ghuman)$','u').test(s)||
  /^(?:please )?(?:(?:you|brain) )?(?:go to sleep|sleep now|take a rest)$/u.test(s))return 'sleep';
 if(new RegExp('^'+prefix+person+'(?:জেগে ওঠো|জেগে উঠুন|জাগো|উঠে পড়ো|উঠে পড়ো|jege otho|jago)$','u').test(s)||
  /^(?:please )?(?:(?:you|brain) )?wake up(?: now)?$/u.test(s))return 'wake';
 return null;
}
