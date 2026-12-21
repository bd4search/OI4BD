import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
export interface EvidenceLesson {key:string;value:string;exercise?:{a:number;b:number;op:string};}
export interface EvidenceDecision {verified:boolean;kind:'deterministic-arithmetic'|'curated-source'|'unverified';referenceId?:string;sourceUrl?:string;documentSha256?:string;statementSha256?:string;reason:string;}
export interface ReferenceCard {id:string;source:string;tags:readonly string[];key:string;value:string;aliases:readonly string[];}
export interface TeacherEvidencePolicy {verify(lesson:EvidenceLesson):EvidenceDecision;next(topic:string,covered:Set<string>):ReferenceCard|undefined;}
export const evidenceKey=(s:string)=>s.normalize('NFC').trim().toLowerCase().replace(/\s+/gu,' ').replace(/[?？.!।]+$/u,'');
export function arithmeticIdentity(v:EvidenceLesson):string|undefined{
 let m:string[]|null=/^math:(-?(?:0|[1-9]\d{0,4}))([+*-])(-?(?:0|[1-9]\d{0,4}))$/u.exec(v.key);
 if(!m){const natural=/^what is (?:the result of )?(-?(?:0|[1-9]\d{0,4})) (multiplied by|times|plus|minus) (-?(?:0|[1-9]\d{0,4}))\??$/iu.exec(v.key);if(natural)m=[natural[0],natural[1],/multiplied|times/i.test(natural[2])?'*':natural[2].toLowerCase()==='plus'?'+':'-',natural[3]];}
 if(!m)return undefined;const a=Number(m[1]),b=Number(m[3]),op=m[2];if(Math.abs(a)>10000||Math.abs(b)>10000)return undefined;
 if(v.key.startsWith('math:')&&v.key!==`math:${a}${op}${b}`)return undefined;
 if(v.exercise&&(v.exercise.a!==a||v.exercise.b!==b||v.exercise.op!==op))return undefined;
 return v.value===String(op==='+'?a+b:op==='-'?a-b:a*b)?`integer:${a}${op}${b}`:undefined;
}
export const arithmeticProof=(v:EvidenceLesson)=>arithmeticIdentity(v)!==undefined;
/** Trusted curriculum DATA, never model-supplied citations. Hashes detect local
 * snapshot tampering; they are not publisher signatures or universal truth proofs. */
export class LocalTeacherEvidence implements TeacherEvidencePolicy {
 readonly cards:ReferenceCard[]=[];private sources=new Map<string,any>();private valid=false;
 constructor(root?:string){
  try{const read=(name:string)=>fs.readFileSync(root?path.join(root,name):new URL('./teacher-evidence/'+name,import.meta.url));const c=JSON.parse(read('catalog.json').toString('utf8'));if(c.version!==1||!Array.isArray(c.sources)||!Array.isArray(c.cards))throw Error('Bad catalog');
   for(const s of c.sources){if(!s||typeof s.id!=='string'||typeof s.file!=='string'||path.basename(s.file)!==s.file||!/^https:\/\//.test(s.url)||!/^[a-f0-9]{64}$/.test(s.sha256)||this.sources.has(s.id))throw Error('Bad source');
    if(crypto.createHash('sha256').update(read(s.file)).digest('hex')!==s.sha256)throw Error('Changed reference');this.sources.set(s.id,Object.freeze(s));}
   const ids=new Set<string>(),keys=new Set<string>();for(const card of c.cards){if(!this.sources.has(card.source)||typeof card.id!=='string'||ids.has(card.id)||!Array.isArray(card.tags)||!card.tags.every((t:any)=>typeof t==='string')||typeof card.key!=='string'||card.key.length>160||typeof card.value!=='string'||card.value.length>1000||!Array.isArray(card.aliases))throw Error('Bad card');
    for(const k of [card.key,...card.aliases]){if(typeof k!=='string'||k.length>160||keys.has(evidenceKey(k)))throw Error('Duplicate reference key');keys.add(evidenceKey(k));}ids.add(card.id);this.cards.push(Object.freeze({...card,tags:Object.freeze([...card.tags]),aliases:Object.freeze([...card.aliases])}));}this.valid=true;
  }catch{this.cards.length=0;this.sources.clear();}
 }
 verify(lesson:EvidenceLesson):EvidenceDecision{
  const arithmetic=arithmeticIdentity(lesson);if(arithmetic)return {verified:true,kind:'deterministic-arithmetic',referenceId:arithmetic,reason:'Closed integer expression calculated locally; no model opinion used as proof.'};
  const card=this.valid?this.cards.find(c=>[c.key,...c.aliases].some(k=>evidenceKey(k)===evidenceKey(lesson.key))&&c.value===lesson.value):undefined;
  if(!card)return {verified:false,kind:'unverified',reason:this.valid?'No exact curator-reviewed question/answer support in the local source catalog.':'Local source catalog unavailable or changed.'};
  const source=this.sources.get(card.source);return {verified:true,kind:'curated-source',referenceId:card.id,sourceUrl:source.url,documentSha256:source.sha256,statementSha256:crypto.createHash('sha256').update(card.key+'\n'+card.value).digest('hex'),reason:'Exact curated reference lesson; local document hash matched. Not general natural-language fact verification.'};
 }
 correction(key:string){return this.valid?this.cards.find(c=>[c.key,...c.aliases].some(k=>evidenceKey(k)===evidenceKey(key))):undefined;}
 next(topic:string,covered:Set<string>){const words=new Set(topic.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]);return this.cards.map(c=>({c,score:c.tags.filter(t=>words.has(t)).length})).filter(x=>x.score>0&&![x.c.key,...x.c.aliases].some(k=>covered.has(evidenceKey(k)))).sort((a,b)=>b.score-a.score)[0]?.c;}
}
export const localTeacherEvidence=new LocalTeacherEvidence();
