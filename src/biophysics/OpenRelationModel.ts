import {Softmax,type RelationPrediction,type SemanticRelation} from './LearnedRelationModel';

export type Role='S'|'R'|'V'|'O';
export interface RoleExample {words:string[];roles:Role[];}
type Example=RoleExample;
export const openRelationRevision='open-slots-sgd-v1';
const copulas=new Set(['is','holo','hocche','hochse','হলো','হল','হচ্ছে']);
const questionWords=new Set(['what','ki','কি','কী']);
const grammar=new Set(['the','of','possessive','genitive','?',...copulas,...questionWords]);
const normalize=(raw:string)=>raw.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu,' ');
export function openRelationTokens(raw:string):string[]{
 const words=normalize(raw).replace(/['’]s\b/gu,' possessive ')
  .replace(/([\p{L}\p{M}]+)ের(?=\s)/gu,'$1 genitive')
  .match(/\p{N}+(?:[.,]\p{N}+)+|[\p{L}\p{M}\p{N}_-]+|\?/gu)??[];
 for(let i=0;i<words.length;i++)if(words[i]==='er'||words[i]==='ar')words[i]='genitive';
 if(['amar','আমার','my'].includes(words[0]))words.splice(0,1,'speaker','genitive');
 else if(words.slice(0,3).join(' ')==='what is my')words.splice(2,1,'speaker','genitive');
 return words;
}
const known:Record<string,SemanticRelation>=Object.fromEntries(([
 ['capital',['capital','capital city','rajdhani','rajdhani shohor','রাজধানী','রাজধানী শহর']],
 ['national-fruit',['national fruit','jatio fol','jatio foler nam','jatiyo fol','জাতীয় ফল','জাতীয় ফল','জাতীয় ফলের নাম','জাতীয় ফলের নাম']],
 ['favorite-color',['favorite color','favourite colour','priyo rong','pochonder rong','প্রিয় রং','পছন্দের রং']],
] as Array<[SemanticRelation,string[]]>).flatMap(([kind,aliases])=>aliases.map(alias=>[normalize(alias),kind])));
export const validSemanticRelation=(r:unknown):r is SemanticRelation=>typeof r==='string'&&(
 ['capital','national-fruit','favorite-color'].includes(r)||
 (r.startsWith('open:')&&r.length<=165&&r.length>5&&r.slice(5)===normalize(r.slice(5))&&/^[\p{L}\p{M}\p{N}_-]+(?: [\p{L}\p{M}\p{N}_-]+){0,5}$/u.test(r.slice(5))));
const protectedPredicate=(s:string)=>/^(?:name|nam|নাম|password|পাসওয়ার্ড|পাসওয়ার্ড|token|api key|auth token)$/iu.test(s);
export function canonicalRelationLabel(raw:string):SemanticRelation|null{
 const predicate=normalize(raw);
 if(protectedPredicate(predicate))return null;
 const relation=Object.hasOwn(known,predicate)?known[predicate]:('open:'+predicate);
 return validSemanticRelation(relation)?relation:null;
}

/** Small supervised slot tagger over declared relational grammar.
 * Predicates and answers are NOT an enumerated world-fact list. This is not
 * arbitrary language comprehension or online weight learning.
 */
export class OpenRelationModel {
 private static seedWeights?:Array<[string,number[]]>;
 private readonly tagger=new Softmax(['S','R','V','O']);
 private readonly examples:Example[]=[];
 constructor(){
  const add=(parts:Array<[string,Role]>)=>{
   const words:string[]=[],roles:Role[]=[];
   for(const [part,role] of parts){const tokens=part.split(' ');words.push(...tokens);roles.push(...tokens.map(()=>role));}
   this.examples.push({words,roles});
  };
  for(const subject of ['salpha','salpha sbravo'])for(const relation of ['ralpha','ralpha rbravo','ralpha rbravo rcharlie'])for(const value of ['valpha','valpha vbravo']){
   add([['the','O'],[relation,'R'],['of','O'],[subject,'S'],['is','O'],[value,'V']]);
   add([['what is the','O'],[relation,'R'],['of','O'],[subject,'S'],['?','O']]);
   add([[subject,'S'],['possessive','O'],[relation,'R'],['is','O'],[value,'V']]);
   add([[subject,'S'],['possessive','O'],[relation,'R'],['is what ?','O']]);
   add([['what is','O'],[subject,'S'],['possessive','O'],[relation,'R'],['?','O']]);
   for(const copula of ['holo','hocche','hochse','হলো','হল','হচ্ছে'])add([[subject,'S'],['genitive','O'],[relation,'R'],[copula,'O'],[value,'V']]);
   for(const q of ['ki','কি','কী'])add([[subject,'S'],['genitive','O'],[relation,'R'],[q+' ?','O']]);
  }
  if(OpenRelationModel.seedWeights){this.tagger.importWeights(OpenRelationModel.seedWeights);return;}
  for(let epoch=0;epoch<32;epoch++)for(let j=0;j<this.examples.length;j++){
   const ex=this.examples[(j+epoch*19)%this.examples.length];
   ex.words.forEach((_,i)=>this.tagger.fit(this.features(ex.words,i),ex.roles[i],.06/(1+epoch*.04)));
  }
  OpenRelationModel.seedWeights=this.tagger.exportWeights();
 }
 private features(words:string[],i:number):string[]{
  const of=words.indexOf('of'),gen=words.findIndex(w=>w==='possessive'||w==='genitive');
  let cop=-1;words.forEach((w,j)=>{if(copulas.has(w))cop=j;});
  const q=words.slice(0,2).join(' ')==='what is'||questionWords.has(words.filter(w=>w!=='?').at(-1)??'');
  const style=of>=0?'of':'gen',zone=(n:number)=>n<0?'none':i<n?'before':i===n?'at':'after';
  const lex=(j:number)=>j<0||j>=words.length?'BOUNDARY':grammar.has(words[j])?words[j]:'CONTENT';
  return ['bias','word:'+lex(i),'style:'+style,'question:'+q,
   'zone:'+style+':'+q+':'+zone(of)+':'+zone(gen)+':'+zone(cop),
   'word-zone:'+lex(i)+':'+style+':'+q+':'+zone(of)+':'+zone(gen)+':'+zone(cop),
   'start:'+(i===0),'end:'+(i===words.length-1),'previous:'+lex(i-1),'next:'+lex(i+1)];
 }
 /** Low-level supervised-training hooks; never train the shared singleton. */
 public roleScores(words:string[]){return words.map((_,i)=>this.tagger.scores(this.features(words,i)));}
 public fitRoles(example:RoleExample,rate:number){example.words.forEach((_,i)=>this.tagger.fit(this.features(example.words,i),example.roles[i],rate));}
 public seedRoleExamples():RoleExample[]{return structuredClone(this.examples);}
 public exportRoleWeights(){return this.tagger.exportWeights();}
 public importRoleWeights(input:unknown){this.tagger.importWeights(input);}
 public predict(raw:string,confirmedQuestionStructure?:readonly Role[]):RelationPrediction|null{
  const clause=raw.trim().replace(/[.।॥]+$/u,'');
  if(!clause||raw.length>1200||/["“”«»\r\n;।]/u.test(clause)||/^['‘]/u.test(clause))return null;
  const words=openRelationTokens(raw);if(words.length<4||words.length>32)return null;
  if(words.some(w=>['not','never','না','নয়','নয়','নেই','na','noy','nei','if','suppose','imagine','said','says','claims','might','perhaps','maybe'].includes(w)))return null;
  const of=words.indexOf('of'),gen=words.findIndex(w=>w==='genitive'||w==='possessive');
  if(words.filter(w=>w==='of'||w==='genitive'||w==='possessive').length!==1)return null;
  const bare=words.filter(w=>w!=='?');
  const q=!!confirmedQuestionStructure||bare.slice(0,2).join(' ')==='what is'||questionWords.has(bare.at(-1)??'');
  let cop=-1;bare.forEach((w,i)=>{if(copulas.has(w))cop=i;});
  // Grammar guards delimit the supported input family, not a learned fact list.
  if(!confirmedQuestionStructure&&of>=0){if(q&&bare.slice(0,3).join(' ')!=='what is the')return null;if(!q&&(bare[0]!=='the'||cop<=of))return null;}
  else if(!confirmedQuestionStructure&&of<0&&(gen<1||(!q&&cop<=gen)))return null;
  if(!q&&/[?؟]/u.test(raw))return null;
  const tagged=words.map((_,i)=>this.tagger.predict(this.features(words,i)));
  if(confirmedQuestionStructure&&tagged.some((t,i)=>t.label!==confirmedQuestionStructure[i]))return null;
  const positions=(role:Role)=>tagged.flatMap((t,i)=>t.label===role?[i]:[]);
  const fields=(['S','R','V'] as Role[]).map(role=>positions(role));
  if(fields.some(xs=>xs.some((x,i)=>i>0&&x!==xs[i-1]+1)))return null;
  const [s,r,v]=fields.map(xs=>xs.map(i=>words[i]));
  if(!s.length||s.length>4||!r.length||r.length>6||(q?v.length!==0:!v.length||v.length>8))return null;
  if(tagged.some(t=>t.label!=='O'&&t.score<.8))return null;
  // A skipped content token would silently lose part of the user's statement.
  if(!confirmedQuestionStructure&&words.some((w,i)=>!grammar.has(w)&&tagged[i].label==='O'))return null;
  const predicate=r.join(' '),subject=s.join(' '),value=v.length?v.join(' '):null;
  if(protectedPredicate(predicate)||subject.length>160||(value?.length??0)>240)return null;
  const relation=canonicalRelationLabel(predicate);
  if(!relation)return null;
  const speakerAlias=/^(?:amar|আমার|my|what is my)\s/iu.test(normalize(raw));
  return {act:q?'question':'assertion',subject:speakerAlias&&subject==='speaker'?'আপনি':subject,relation,value,
   modelScore:Math.min(...tagged.filter(t=>t.label!=='O').map(t=>t.score)),modelRevision:openRelationRevision,speakerScoped:speakerAlias&&subject==='speaker'};
 }
 public getTrainingSummary(){return {revision:openRelationRevision,examples:this.examples.length,epochs:32,scope:'declared-relational-grammar-unseen-predicates-not-general-language'};}
}
let shared:OpenRelationModel|undefined;
export const localOpenRelationModel=()=>shared??=new OpenRelationModel();
