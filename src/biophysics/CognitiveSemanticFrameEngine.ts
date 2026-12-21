export type CognitiveIntent='teach_user_identity'|'recall_user_identity'|'recall_recent_identity'|'assign_brain_identity'|'recall_brain_identity'|'social'|'unknown';
export interface SemanticFrame{rawText:string;normalizedText:string;intent:CognitiveIntent;subject:'self'|'user'|'unknown';predicate:'identity'|'wellbeing'|'social'|'unknown';entity?:string;referent?:'user_identity'|'brain_identity'|'recent_user_identity';confidence:number;cues:string[];}
const normalize=(text:string)=>text.toLowerCase().normalize('NFKC').replace(/[“”‘’"']/g,' ').replace(/[!?؟@.,;:।॥]/g,' ').replace(/\s+/g,' ').trim();
const cleanEntity=(value:string)=>value.replace(/^[\s"'“”‘’]+|[\s"'“”‘’!?.,;:।॥]+$/g,'').trim();
/** Conservative syntax gate, not a detector of real human names. */
export const safeIdentityValue=(value:string)=>value.length<=80&&value.trim()===value&&
 /^[\p{L}\p{M}][\p{L}\p{M}\p{N}_ '\u2019-]*$/u.test(value)&&value.split(/\s+/u).length<=5&&
 !/(?:^|\s)(?:ki|কি|কী|what|sotto|সত্য|mittha|মিথ্যা|na|না|nai|নাই|kono|kuno|কোনো|ata|এটা|eta|is|হয়|হলো|ليس|لا|ما|ماذا|هل)(?:\s|$)/iu.test(value);
export class CognitiveSemanticFrameEngine{
 /** Ground deictic roles independently of a teacher's guessed intent. These
  * are the same pronouns already used by the supported grammar, not names or
  * answer aliases. Unknown/both roles deliberately remain unresolved. */
 public identityQuestionSubject(raw:string):'self'|'user'|'unknown'{
  const words=new Set(normalize(raw).split(/\s+/u));
  const self=['apnar','apner','apni','tumar','tomar','tumi','আপনার','আপনি','তোমার','তুমি','your','you'].some(w=>words.has(w));
  const user=['amar','আমার','my'].some(w=>words.has(w));
  return self===user?'unknown':self?'self':'user';
 }
 public parse(rawText:string):SemanticFrame{
  const frame=this.parseNormalized(rawText);
  if(frame.entity){
   // Match normalized syntax while preserving the original identity spelling.
   const spans=[...rawText.matchAll(/[\p{L}\p{M}\p{N}_’'-]+/gu)];
   for(let end=0;end<spans.length;end++)for(let start=Math.max(0,end-4);start<=end;start++){
    const candidate=cleanEntity(rawText.slice(spans[start].index!,spans[end].index!+spans[end][0].length));
    if(normalize(candidate)===normalize(frame.entity)&&safeIdentityValue(candidate))frame.entity=candidate;
   }
  }
  return frame;
 }
 private parseNormalized(rawText:string):SemanticFrame{
  const normalizedText=normalize(rawText);const cues:string[]=[];
  if(/^["“”'‘«]/u.test(rawText.trim()))return {rawText,normalizedText,intent:'unknown',subject:'unknown',predicate:'unknown',confidence:.1,cues:['non-asserted-input']};
  if(/^(?:ما اسمك|ما هو اسمك)$/u.test(normalizedText))return {rawText,normalizedText,intent:'recall_brain_identity',subject:'self',predicate:'identity',referent:'brain_identity',confidence:.9,cues:['brain-identity-query']};
  const arabicUser=/^(?:اسمي|انا اسمي)\s+(?:هو\s+)?(.+)$/u.exec(normalizedText);
  const arabicBrain=/^(?:اسمك|سأسميك|من اليوم اسمك)\s+(?:هو\s+)?(.+)$/u.exec(normalizedText);
  if(arabicUser||arabicBrain){
   const entity=(arabicUser??arabicBrain)![1].trim();
   if(safeIdentityValue(entity)&&!/[?؟]/u.test(rawText))return {rawText,normalizedText,intent:arabicUser?'teach_user_identity':'assign_brain_identity',subject:arabicUser?'user':'self',predicate:'identity',entity,confidence:.9,cues:['explicit-identity-assignment']};
   return {rawText,normalizedText,intent:'unknown',subject:'unknown',predicate:'identity',confidence:.1,cues:['ambiguous-identity-assignment']};
  }
  if(/^(?:(?:apnar|apner|tumar|tomar|আপনার|তোমার)\s+(?:nam|নাম)\s+(?:ki|কী|কি|(?:kono|kuno|কোনো)\s+(?:nam|নাম)\s+(?:nai|নেই))|(?:apnar|apner|আপনার)\s+(?:kono|kuno|কোনো)\s+(?:nam|নাম)\s+(?:nai|নেই)|what is your name|do you have a name)$/iu.test(normalizedText))return {rawText,normalizedText,intent:'recall_brain_identity',subject:'self',predicate:'identity',referent:'brain_identity',confidence:.9,cues:['brain-identity-query']};
  const brainName=normalizedText.match(/^(?:ajke theke|from today|today|আজকে থেকে|আজ থেকে)?\s*(?:tumar nam|tomar nam|your name|তোমার নাম)\s*(?:hochse|hobe|is|হচ্ছে|হবে|হলো|হল)?\s+(.+)$/i);
  if(brainName){const entity=cleanEntity(brainName[1]);if(safeIdentityValue(entity)&&!/[?؟]/u.test(rawText)){cues.push('explicit-brain-identity-assignment');return {rawText,normalizedText,intent:'assign_brain_identity',subject:'self',predicate:'identity',entity,confidence:.99,cues};}}
  // Retrieval/question cues must win over assignment cues. A human listener
  // interprets "my name, what is it?" as a request to recall an existing
  // identity, not as a new identity whose value happens to be the question.
  const identityQuestion=/(?:amar|আমার|my)\s+(?:nam|নাম|name)\s+(?:ki|কী|কি|what)(?:\s+(?:bolo|বলো|bol|বল|to|তো|please|দাও|বলুন))?/i.test(normalizedText)||/(?:who am i|amake\s+(?:ki|কী)\s+bole|আমাকে\s+(?:কি|কী)\s+বলে)/i.test(normalizedText);
  const followupIdentity=/(?:ami je|i\s+(?:just|previously)\s+said|যে\s+নাম|আগে\s+যে\s+নাম|একটু আগে|just now|recently)/i.test(normalizedText)&&/(?:nam|নাম|name|bole|বলে|বলেছিলাম|said)/i.test(normalizedText);
  if(identityQuestion){cues.push('user-identity-query');return {rawText,normalizedText,intent:'recall_user_identity',subject:'user',predicate:'identity',referent:'user_identity',confidence:.99,cues};}
  if(followupIdentity){cues.push('recent-user-identity-query');return {rawText,normalizedText,intent:'recall_recent_identity',subject:'user',predicate:'identity',referent:'recent_user_identity',confidence:.93,cues};}

  const userTeach=normalizedText.match(/^(?:amar nam|আমার নাম|my name is)\s+(.+)$/iu);
  if(userTeach){
    const entity=cleanEntity(userTeach[1])
      .replace(/\s+(?:mone rakho|মনে রাখো|remember me|remember it)$/i,'')
      .trim();
    const questionLike=/^(?:ki|কী|কি|what)(?:\s+(?:bolo|বলো|bol|বল|to|তো|please))?$/i.test(entity)
      || /^(?:ki|কী|কি|what)\s+(?:bolo|বলো|bol|বল|to|তো)/i.test(entity);
    if(safeIdentityValue(entity)&&!questionLike&&!/[?؟]/u.test(rawText)){
      cues.push('explicit-user-identity-assignment');
      return {rawText,normalizedText,intent:'teach_user_identity',subject:'user',predicate:'identity',entity,confidence:.99,cues};
    }
  }
  if(userTeach||brainName)return {rawText,normalizedText,intent:'unknown',subject:'unknown',predicate:'identity',confidence:.1,cues:['ambiguous-identity-assignment']};
  if(/(?:tumar nam ki|তোমার নাম কী|তোমার নাম কি|what is your name|do you have a name)/i.test(normalizedText)){cues.push('brain-identity-query');return {rawText,normalizedText,intent:'recall_brain_identity',subject:'self',predicate:'identity',referent:'brain_identity',confidence:.99,cues};}
  if(/(?:kemon acho|কেমন আছো|how are you|kemon aso|কেমন আছ|alhamdulillah|আলহামদুলিল্লাহ|valo asi|ভালো আছি)/i.test(normalizedText)){cues.push('social-or-wellbeing');return {rawText,normalizedText,intent:'social',subject:'unknown',predicate:'social',confidence:.9,cues};}
  return {rawText,normalizedText,intent:'unknown',subject:'unknown',predicate:'unknown',confidence:.15,cues};
 }
}
