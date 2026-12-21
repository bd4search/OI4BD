/** Bounded discourse plumbing, not a general language or emotion model. */
export interface ClauseSpan { start:number; end:number; text:string; }
export interface DiscourseContext { version:1; turn:number; focus:string[]; updatedAt:number; }

export function splitDiscourseTurn(raw:string):{clauses:ClauseSpan[];refusal:string|null}{
  const clauses:ClauseSpan[]=[];
  let start=0,quote:string|null=null;
  const push=(end:number)=>{
    const part=raw.slice(start,end),left=part.search(/\S/u);
    if(left>=0){const text=part.trim();clauses.push({start:start+left,end:start+left+text.length,text});}
    start=end;
  };
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(c==='"'||c==='“'||c==='”'){
      if(quote===null)quote=c==='“'?'”':c;
      else if(c===quote)quote=null;
      continue;
    }
    if(quote!==null)continue;
    const boundary=/[!?।॥;\n\r]/u.test(c)||(c==='.'&&(i+1===raw.length||/\s/u.test(raw[i+1])));
    if(boundary)push(i+1);
  }
  push(raw.length);
  if(quote!==null)return {clauses:[],refusal:'unclosed-quote'};
  if(clauses.length>8)return {clauses:[],refusal:'too-many-clauses'};
  return {clauses,refusal:null};
}

/** Conservative policy gates. Marked reports/fiction are not promoted to direct user assertions. */
export function nonAssertedTurn(raw:string):boolean{
  return /^['"“”‘«]/u.test(raw.trim())||/(?:^|[.!?।;]\s*)(?:if\b|suppose\b|imagine\b|for example\b|ধরুন|ধরো|যদি|উদাহরণ)/iu.test(raw.trim())||
    /\b(?:someone|somebody|my friend|a friend|he|she|they)\s+(?:said|says|claims?|told me)\b|\b(?:keu|keo)\s+bol(?:e|se|lo)\b|(?:সে|তিনি|বন্ধু|কেউ)\s+(?:বলেছে|বললেন|বলে)|\b(?:might|may be|perhaps)\b/iu.test(raw);
}

/** Only supported question forms; no pronoun is ever rewritten inside an assertion. */
export function referenceQuestion(raw:string):((subject:string)=>string)|null{
  const s=raw.trim().replace(/[?।॥]+$/u,'').trim();
  let m=/^what is (?:its|his|her|their) (.+)$/iu.exec(s);
  if(m){const relation=m[1];return subject=>'what is the '+relation+' of '+subject+'?';}
  m=/^what is the (.+) of (?:it|this|that)$/iu.exec(s);
  if(m){const relation=m[1];return subject=>'what is the '+relation+' of '+subject+'?';}
  m=/^(?:tar|etar|otar) (.+ ki)$/iu.exec(s);
  if(m){const relation=m[1];return subject=>subject+' er '+relation+'?';}
  m=/^(?:তার|এটার|ওটার|তাঁর) (.+ (?:কি|কী))$/u.exec(s);
  if(m){const relation=m[1];return subject=>(subject.endsWith('ের')?subject:subject+'ের')+' '+relation+'?';}
  return null;
}
