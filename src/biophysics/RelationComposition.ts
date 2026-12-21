import {entityKey,type SemanticRelation} from './LearnedRelationModel';
import {canonicalRelationLabel,openRelationTokens} from './OpenRelationModel';
import {nonAssertedTurn} from './DiscourseTurn';

export const compositionHopLimit=4;
export interface RelationPath {subject:string;relations:SemanticRelation[];}
export interface CompositionClaim {id:string;value:string;}
export interface CompositionBelief {subject:string;key:string;relation:SemanticRelation;claims:CompositionClaim[];}
export interface CompositionStep {subject:string;relation:SemanticRelation;value:string;claimId:string;}
export interface CompositionResult {
 status:'derived'|'unknown'|'conflict'|'limit';value:string|null;steps:CompositionStep[];
 blockedAt:number|null;sourceIds:string[];
}
export interface ReasoningSummary {
 status:CompositionResult['status']|'partial';queries:number;hops:number;evidenceCount:number;
 maxHops:4;scope:'bounded-relation-composition-not-general-reasoning';
}
const wordSequence=/^[\p{L}\p{M}\p{N}_-]+(?: [\p{L}\p{M}\p{N}_-]+)*$/u;
const valueKey=(text:string)=>text.normalize('NFKC').toLowerCase().trim();

/** Explicit question composition, not inferred transitivity or general NLP.
 * English: what is the R2 of the R1 of X?
 * Banglish/Bengali tokenizer: X er R1 er R2 ki?
 */
export function parseRelationPath(raw:string):RelationPath|null{
 if(!raw.trim()||raw.length>1200||nonAssertedTurn(raw)||/["“”«»;\r\n।॥.!]/u.test(raw)||
    /\b(?:not|never|if|suppose|imagine|said|says|claims|might|perhaps|maybe)\b|(?:^|\s)(?:না|নয়|নয়|নেই|na|noy|nei)(?=\s|$)/iu.test(raw))return null;
 const text=raw.normalize('NFKC').toLowerCase().trim().replace(/[?؟]+$/u,'').trim();
 let subject:string,relationNames:string[];
 if(text.startsWith('what is the ')){
  const groups=text.slice(12).split(' of ').map(s=>s.replace(/^the /u,'').trim());
  if(groups.length<3)return null;
  subject=groups.at(-1)!;relationNames=groups.slice(0,-1).reverse();
 }else{
  // Reject punctuation we would otherwise silently discard during tokenization.
  if(!/^[\p{L}\p{M}\p{N}\s_'’-]+[?؟]*$/u.test(raw.trim()))return null;
  const words=openRelationTokens(raw);
  if(!['ki','কি','কী'].includes(words.at(-1)==='?'?words.at(-2)!:words.at(-1)!))return null;
  while(['?','ki','কি','কী'].includes(words.at(-1)??''))words.pop();
  const groups:string[][]=[[]];
  for(const word of words){if(word==='genitive'||word==='possessive')groups.push([]);else groups.at(-1)!.push(word);}
  if(groups.length<3)return null;
  subject=groups[0].join(' ');relationNames=groups.slice(1).map(xs=>xs.join(' '));
  if(/^(?:amar|আমার|my)\s/iu.test(raw.trim())&&subject==='speaker')subject='আপনি';
 }
 if(!wordSequence.test(subject)||subject.length>160||subject.split(' ').length>4||
    /^(?:it|this|that|its|his|her|their|tar|etar|otar|তার|এটার|ওটার)$/u.test(subject)||
    relationNames.length>compositionHopLimit||relationNames.some(r=>!wordSequence.test(r)||r.split(' ').length>6))return null;
 const relations=relationNames.map(canonicalRelationLabel);
 return relations.every((r):r is SemanticRelation=>r!==null)?{subject,relations}:null;
}

/** Read-only relational composition. Every hop requires exactly one source claim.
 * Known claims are user assertions, NOT independently verified world facts.
 * Returned conclusions are never inserted back as new asserted beliefs.
 */
export function composeRelations(beliefs:readonly CompositionBelief[],path:RelationPath):CompositionResult{
 const steps:CompositionStep[]=[],sourceIds:string[]=[];
 const blocked=(status:CompositionResult['status'],at:number):CompositionResult=>({status,value:null,steps,blockedAt:at,sourceIds});
 if(!path.relations.length||path.relations.length>compositionHopLimit||beliefs.length>512)return blocked('limit',0);
 const owners=new Map<string,number>();
 for(const belief of beliefs)for(const claim of belief.claims)owners.set(claim.id,(owners.get(claim.id)??0)+1);
 let subject=path.subject;
 for(let i=0;i<path.relations.length;i++){
  const matches=beliefs.filter(b=>b.key===entityKey(subject)&&b.relation===path.relations[i]);
  if(matches.length>1)return blocked('conflict',i);
  if(!matches.length||!matches[0].claims.length)return blocked('unknown',i);
  const claims=matches[0].claims;
  if(claims.length>8)return blocked('limit',i);
  for(const claim of claims)if(!sourceIds.includes(claim.id))sourceIds.push(claim.id);
  if(claims.some(claim=>owners.get(claim.id)!==1))return blocked('conflict',i);
  // Do not choose a route from disagreeing values, even if another branch works.
  if(new Set(claims.map(c=>valueKey(c.value))).size!==1||claims.length!==1)return blocked('conflict',i);
  const claim=claims[0];
  steps.push({subject,relation:path.relations[i],value:claim.value,claimId:claim.id});subject=claim.value;
 }
 return {status:'derived',value:subject,steps,blockedAt:null,sourceIds};
}
export function reasoningSummary(results:CompositionResult[]):ReasoningSummary{
 const statuses=new Set(results.map(r=>r.status));
 return {status:!results.length?'limit':statuses.size===1?results[0].status:'partial',queries:results.length,
  hops:results.reduce((n,r)=>n+r.steps.length,0),evidenceCount:results.reduce((n,r)=>n+r.sourceIds.length,0),
  maxHops:4,scope:'bounded-relation-composition-not-general-reasoning'};
}
export function explainComposition(result:CompositionResult):string{
 const steps=result.steps.map((s,i)=>(i+1)+'. '+s.subject+' — '+(s.relation.startsWith('open:')?s.relation.slice(5):s.relation)+' → '+s.value+' [উৎস: '+s.claimId+']').join('\n');
 const heading=result.status==='derived'?'শেখানো সম্পর্কগুলো মিলিয়ে পাওয়া ফল: '+result.value:
  result.status==='conflict'?'সম্পর্কের ধাপে পরস্পরবিরোধী দাবি আছে; একটি বেছে সিদ্ধান্ত দিইনি।':
  result.status==='limit'?'যুক্তির নির্ধারিত কাজের সীমা পূর্ণ; সিদ্ধান্ত দিইনি।':'সম্পর্কের ধাপ '+((result.blockedAt??0)+1)+'-এর তথ্য নেই; পরের ধাপ অনুমান করিনি।';
 return heading+(steps?'\n\nব্যবহৃত ধাপ:\n'+steps:'')+'\n\nএটি আপনার দেওয়া দাবির শর্তাধীন ফল; স্বাধীনভাবে যাচাইকৃত সত্য বা সাধারণ reasoning-এর প্রমাণ নয়।';
}
