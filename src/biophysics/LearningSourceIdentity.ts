/** Brain ownership, a speaker account, and an observation are separate roles.
 * This records input provenance, never independently verified factual truth.
 * Only trusted server/session code may construct authenticated attribution;
 * no authentication claim is inferred from uploaded text, audio or JSON. */
import type {Phase1MemoryState} from './OrganicCognitiveLanguageEngine';
export interface LearningSourceIdentity {
  schema:'oi.learning-source.v1';
  brainId:string;
  speakerId:string;
  observationId:string;
  channel:'chat-text'|'confirmed-audio-transcript';
  authority:'authenticated-account-input';
}
const id=(x:unknown):x is string=>typeof x==='string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,199}$/.test(x);
export function validateLearningSource(input:unknown):LearningSourceIdentity {
  const s=input as LearningSourceIdentity;
  if(!s||typeof s!=='object'||Object.keys(s).sort().join(',')!=='authority,brainId,channel,observationId,schema,speakerId'||
    s.schema!=='oi.learning-source.v1'||!id(s.brainId)||!id(s.speakerId)||!id(s.observationId)||
    !['chat-text','confirmed-audio-transcript'].includes(s.channel)||s.authority!=='authenticated-account-input')throw new Error('Invalid learning source identity');
  return {...s};
}
export function validateLearningSources(input:unknown):void {
  if(input===undefined)return; // Historical records stay unattributed, not invented.
  if(!Array.isArray(input)||!input.length||input.length>32)throw new Error('Invalid learning source list');
  const seen=new Set<string>();let owner:string|undefined;
  for(const item of input){const s=validateLearningSource(item);
    if(seen.has(s.observationId)||(owner!==undefined&&owner!==s.brainId))throw new Error('Duplicate observation or mixed brain ownership');
    owner=s.brainId;seen.add(s.observationId);
  }
}
/** Reject overflow/conflicting replay before changing the original record. */
export function withLearningSource(previous:LearningSourceIdentity[]|undefined,source?:LearningSourceIdentity):LearningSourceIdentity[]|undefined {
  validateLearningSources(previous);
  if(!source)return previous?.map(s=>({...s}));
  const next=validateLearningSource(source),old=previous?.find(s=>s.observationId===next.observationId);
  if(old && Object.keys(next).some(k=>old[k as keyof LearningSourceIdentity]!==next[k as keyof LearningSourceIdentity]))throw new Error('Conflicting observation attribution');
  const result=old?[...previous!]:[...(previous??[]),next];
  validateLearningSources(result);return result.map(s=>({...s}));
}

/** Existing runtime storage keys do not change. Namespaces keep the two roles
 * explicit even while the compatibility deployment still maps one account to
 * one runtime. This function does not grant access or merge stored memories. */
export function accountLearningSource(runtimeKey:string,accountId:string,observationId:string,channel:LearningSourceIdentity['channel']):LearningSourceIdentity {
  if(!id(runtimeKey)||!id(accountId))throw new Error('Invalid runtime or account identity');
  return validateLearningSource({schema:'oi.learning-source.v1',brainId:'legacy-runtime:'+runtimeKey,
    speakerId:'account:'+accountId,observationId,channel,authority:'authenticated-account-input'});
}

/** Registry owner check over every P04-attributed owner, before any runtime is
 * loaded or saved. Historical absent metadata remains absent. */
export function validateCognitiveSourceOwner(state:Phase1MemoryState|undefined,brainId:string):void {
  if(!state)return;
  const check=(sources:LearningSourceIdentity[]|undefined)=>{
    validateLearningSources(sources);
    for(const source of sources??[])if(source.brainId!==brainId)throw new Error('Learning source belongs to a different brain runtime');
  };
  for(const e of state.identityEngrams??[])check(e.sources);
  for(const c of state.lexicon?.claims??[])check(c.sources);
  for(const e of state.identityDialogue?.previous??[])check(e.sources);
  const pending=state.identityDialogue?.pending?.attribution;if(pending)check([pending]);
  for(const r of state.conversationRules?.rules??[]){check(r.sources);for(const old of r.previous)check(old.sources);}
  for(const b of state.semanticBeliefs?.beliefs??[])for(const c of b.claims)check(c.sources);
  for(const q of state.semanticBeliefs?.inquiries??[])for(const a of q.answers??[])check(a.sources);
  for(const p of state.audioLanguage?.examples??[])if(p.confirmedBy)check([p.confirmedBy]);
}
