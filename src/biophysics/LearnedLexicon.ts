import {nonAssertedTurn} from './DiscourseTurn';
import {validateLearningSources,validateLearningSource,withLearningSource,type LearningSourceIdentity} from './LearningSourceIdentity';
export type ReadOnlyLanguageIntent='recall_brain_identity'|'recall_user_identity'|'self_capabilities'|'social'|'none';
export interface WordPair {left:string;right:string;equivalent:boolean;}
export interface UtteranceAnalysis {act:'equivalence'|'question'|'other';intent:ReadOnlyLanguageIntent;pairs:WordPair[];}
interface LexicalClaim extends WordPair {sourceText:string;sources?:LearningSourceIdentity[];}
export interface LearnedLexiconState {version:1;claims:LexicalClaim[];}
const key=(s:string)=>s.normalize('NFC').toLowerCase();
const validTerm=(s:unknown):s is string=>typeof s==='string'&&s===key(s)&&/^[\p{L}\p{M}][\p{L}\p{M}\p{N}_-]{0,47}$/u.test(s);
const tokens=(s:string)=>[...s.matchAll(/[\p{L}\p{M}][\p{L}\p{M}\p{N}_-]*/gu)];
const intents=['recall_brain_identity','recall_user_identity','self_capabilities','social','none'];
/** Validates a local teacher's interpretation of THIS utterance. No generated
 * name/answer, history, mutation instruction or privileged action is accepted. */
export function validateUtteranceAnalysis(raw:string,input:unknown):UtteranceAnalysis{
 const v=input as UtteranceAnalysis;
 if(!v||Object.keys(v).sort().join()!=='act,intent,pairs'||!['equivalence','question','other'].includes(v.act)||!intents.includes(v.intent)||!Array.isArray(v.pairs)||v.pairs.length>4)throw new Error('INVALID_UTTERANCE_ANALYSIS');
 if(raw.length>1200||nonAssertedTurn(raw))return {act:'other',intent:'none',pairs:[]};
 if(v.act!=='equivalence'&&(v.pairs.length||v.act!=='question'&&v.intent!=='none'))throw new Error('INVALID_UTTERANCE_ANALYSIS');
 if(v.act==='equivalence'&&(!v.pairs.length||v.intent!=='none'||/[?؟]/u.test(raw)))throw new Error('NON_ASSERTED_LEXICAL_CLAIM');
 const words=new Set(tokens(raw).map(m=>key(m[0]))),seen=new Set<string>();
 const pairs=v.pairs.map(pair=>{
  if(!pair||Object.keys(pair).sort().join()!=='equivalent,left,right'||!validTerm(pair.left)||!validTerm(pair.right)||pair.left===pair.right||typeof pair.equivalent!=='boolean'||!words.has(pair.left)||!words.has(pair.right))throw new Error('UNGROUNDED_LEXICAL_CLAIM');
  const id=[pair.left,pair.right].sort().join('|');if(seen.has(id))throw new Error('DUPLICATE_LEXICAL_PAIR');seen.add(id);return {...pair};
 });
 return {act:v.act,intent:v.intent,pairs};
}
/** Experience-created lexical connections, NOT a predefined synonym table or
 * full language model. Only bounded read-only query resolution uses the graph. */
export class LearnedLexicon {
 private claims:LexicalClaim[]=[];
 exportState():LearnedLexiconState{return structuredClone({version:1,claims:this.claims});}
 importState(input:LearnedLexiconState|undefined){
  const state=input??{version:1,claims:[]};if(state.version!==1||!Array.isArray(state.claims)||state.claims.length>128)throw new Error('INVALID_LEXICON');
  const seen=new Set<string>();
  for(const c of state.claims){
   if(!c||Object.keys(c).some(k=>!['left','right','equivalent','sourceText','sources'].includes(k))||!validTerm(c.left)||!validTerm(c.right)||c.left===c.right||typeof c.equivalent!=='boolean'||typeof c.sourceText!=='string'||c.sourceText.length>1200)throw new Error('INVALID_LEXICON');
   const id=[c.left,c.right].sort().join('|')+'|'+c.equivalent;if(seen.has(id))throw new Error('DUPLICATE_LEXICAL_CLAIM');seen.add(id);
   validateLearningSources(c.sources);
   if(validateUtteranceAnalysis(c.sourceText,{act:'equivalence',intent:'none',pairs:[{left:c.left,right:c.right,equivalent:c.equivalent}]}).act!=='equivalence')throw new Error('NON_ASSERTED_LEXICAL_CLAIM');
  }
  this.claims=structuredClone(state.claims);
 }
 learn(raw:string,analysis:UtteranceAnalysis,source?:LearningSourceIdentity){
  const v=validateUtteranceAnalysis(raw,analysis);if(v.act!=='equivalence')throw new Error('NO_LEXICAL_ASSERTION');
  if(source)source=validateLearningSource(source);
  const next=structuredClone(this.claims);let added=0;
  for(const p of v.pairs){const [left,right]=[p.left,p.right].sort();const old=next.find(c=>c.left===left&&c.right===right&&c.equivalent===p.equivalent);
   if(old){const sources=withLearningSource(old.sources,source);if(sources)old.sources=sources;continue;}
   if(next.length>=128)throw new Error('LEXICON_CAPACITY');
   next.push({left,right,equivalent:p.equivalent,sourceText:raw,...(source?{sources:[source]}:{})});added++;
  }
  const candidate=new LearnedLexicon();candidate.importState({version:1,claims:next});this.claims=candidate.claims;
  return {added,claims:this.claims.length,userAsserted:true,independentlyVerified:false};
 }
 variants(raw:string):{texts:string[];blocked:boolean}{
  if(raw.length>1200||nonAssertedTurn(raw))return {texts:[],blocked:true};
  const matches=tokens(raw);if(matches.length>64)return {texts:[],blocked:true};
  const connected=(word:string)=>{const words=new Set([word]);let changed=true;
   while(changed){changed=false;for(const c of this.claims)if(c.equivalent&&(words.has(c.left)||words.has(c.right))){for(const w of [c.left,c.right])if(!words.has(w)){words.add(w);changed=true;}}}
   if(words.size>16||this.claims.some(c=>!c.equivalent&&words.has(c.left)&&words.has(c.right)))return null;
   return [...words].sort();};
  let variants=[''],end=0;
  for(const m of matches){const alternatives=connected(key(m[0]));if(!alternatives)return {texts:[],blocked:true};
   if(variants.length*alternatives.length>32)return {texts:[],blocked:true};
   const prefix=raw.slice(end,m.index!);variants=variants.flatMap(v=>alternatives.map(w=>v+prefix+w));end=m.index!+m[0].length;
  }
  return {texts:variants.map(v=>v+raw.slice(end)).filter(v=>v!==raw),blocked:false};
 }
}
