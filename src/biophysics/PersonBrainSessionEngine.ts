/** @license SPDX-License-Identifier: Apache-2.0
 * Per-person Organic Brain session boundary.
 * Phase 3 gives every person a distinct full OrganicBrain instance plus
 * person-scoped language, document, cellular and distributed-memory state.
 */
import fs from 'fs';
import path from 'path';
import { DATA_DIRECTORY } from '../utils/dataDirectory';
import { atomicWriteFileSync } from '../utils/atomicWriteFile';
import { OrganicBrain } from './OrganicBrain';
import { LinguisticCortex } from './LinguisticCortex';
import { OrganicCognitiveLanguageEngine, type Phase1MemoryState, type Phase2MemoryState } from './OrganicCognitiveLanguageEngine';
import { DocumentLearningEngine, type DocumentDetail } from './DocumentLearningEngine';
import {accountLearningSource,validateCognitiveSourceOwner,type LearningSourceIdentity} from './LearningSourceIdentity';
import {validateDocumentCommit} from './validateDocumentCommit';

interface SavedPerson {
 id:string;
 cortex:ReturnType<LinguisticCortex['exportEngramState']>;
 documents:Array<[string,DocumentDetail]>;
 cellular?:ReturnType<DocumentLearningEngine['exportCellularLearningState']>;
 phase1?:Phase1MemoryState;
 phase2?:Phase2MemoryState;
 metabolism?:ReturnType<ReturnType<OrganicBrain['getNeocortex']>['exportMetabolicCheckpoint']>;
 membranes?:ReturnType<ReturnType<OrganicBrain['getNeocortex']>['exportMembraneCheckpoint']>;
}
interface Registry { version:1|2|3|4|5|6|7; people:SavedPerson[]; }

interface PersonRuntime {
 brain:OrganicBrain;
 cortex:LinguisticCortex;
 docs:DocumentLearningEngine;
 cognitive:OrganicCognitiveLanguageEngine;
}

export class PersonBrainSessionEngine {
 private people=new Map<string,PersonRuntime>();
 private readonly file=path.join(DATA_DIRECTORY,'person_brain_engrams.json');

 /**
  * The constructor argument is retained for API compatibility with older callers.
  * Phase 3 deliberately does not reuse that OrganicBrain instance: every person
  * receives a fresh complete OrganicBrain so biological state cannot leak between
  * people.
  */
 constructor(_templateBrain?:OrganicBrain){this.load();}

 public get(id:string){
  let s=this.people.get(id);
  if(!s){
   const brain=new OrganicBrain();
   const cortex=new LinguisticCortex(brain);
   const cognitive=new OrganicCognitiveLanguageEngine(cortex);
   (cortex as any).processIncomingMessage=cognitive.processIncomingMessage.bind(cognitive);
   s={brain,cortex,docs:new DocumentLearningEngine(brain,cortex),cognitive};
   this.people.set(id,s);
  }
  return s;
 }

 public getBrain(id:string):OrganicBrain{return this.get(id).brain;}
 /** Trusted compatibility binding, not a shared-brain migration or ACL grant.
  * account identity must come from authentication, never request-body fields. */
 public learningSource(accountId:string,observationId:string,channel:LearningSourceIdentity['channel']){
  if(!this.people.has(accountId))throw new Error('Learning source needs an existing runtime');
  return accountLearningSource(accountId,accountId,observationId,channel);
 }
 public has(id:string){return this.people.has(id);}
 public brainCount(){return this.people.size;}

 public savePerson(id:string){
  if(!this.people.has(id))return false;
  this.savePersonStateRegistry();
  return true;
 }

 public save(){this.savePersonStateRegistry();}

 /** Stage worker output without changing the live person until it can be saved. */
 public commitDocument(id:string, document:[string,DocumentDetail], cellular:ReturnType<DocumentLearningEngine['exportCellularLearningState']>){
  return this.commitDocuments(id,[document],cellular);
 }
 public commitDocuments(id:string, documents:Array<[string,DocumentDetail]>, cellular:ReturnType<DocumentLearningEngine['exportCellularLearningState']>){
  // Validate before get(): a rejected worker result must not create an owner.
  const candidate=validateDocumentCommit(documents,cellular);
  if(!this.people.has(id))throw new Error('Document commit requires an existing authenticated owner');
  const previous=this.get(id);
  const cortex=new LinguisticCortex(previous.brain);
  cortex.importEngramState(structuredClone(previous.cortex.exportEngramState()));
  const cognitive=new OrganicCognitiveLanguageEngine(cortex);
  cognitive.importState(structuredClone(previous.cognitive.exportState()));
  cognitive.importPhase2State(structuredClone(previous.cognitive.exportPhase2State()));
  (cortex as any).processIncomingMessage=cognitive.processIncomingMessage.bind(cognitive);
  const docs=new DocumentLearningEngine(previous.brain,cortex);
  const entries=new Map(structuredClone(previous.docs.exportEngramState())); for(const document of candidate.documents) entries.set(document[0],document[1]);
  docs.importEngramState([...entries]); docs.importCellularLearningState(candidate.cellular);
  this.people.set(id,{brain:previous.brain,cortex,docs,cognitive});
  try{this.savePersonStateRegistry();}catch(error){this.people.set(id,previous);throw error;}
 }

 private savePersonStateRegistry(){
  for(const [id,s] of this.people)validateCognitiveSourceOwner(s.cognitive.exportState(),'legacy-runtime:'+id);
  fs.mkdirSync(path.dirname(this.file),{recursive:true});
  const people=[...this.people.entries()].map(([id,s])=>({
   id,
   cortex:s.cortex.exportEngramState(),
   documents:s.docs.exportEngramState(),
   cellular:s.docs.exportCellularLearningState(),
   phase1:s.cognitive.exportState(),
   phase2:s.cognitive.exportPhase2State(),
   membranes:s.brain.getNeocortex().exportMembraneCheckpoint(),
  }));
  atomicWriteFileSync(this.file,JSON.stringify({version:7,people},null,2));
 }

 private load(){
  let raw:string;
  try{
   raw=fs.readFileSync(this.file,'utf8');
  }catch(error){
   if((error as NodeJS.ErrnoException).code==='ENOENT')return;
   throw new Error(
    `Person Brain registry is unreadable; refusing empty-state recovery: ${String(error)}`,
   );
  }

  let parsed:unknown;
  try{
   parsed=JSON.parse(raw);
  }catch(error){
   throw new Error(
    `Person Brain registry contains invalid JSON; refusing to overwrite it: ${String(error)}`,
   );
  }

  if(!parsed||typeof parsed!=='object'){
   throw new Error('Person Brain registry has an invalid root object.');
  }
  const r=parsed as Partial<Registry>;
  if(![1,2,3,4,5,6,7].includes(r.version as number)||!Array.isArray(r.people)){
   throw new Error('Person Brain registry has an unsupported version or invalid people list.');
  }
  const seenPeople = new Set<string>();
  for(const person of r.people){
   if(!person||typeof person!=='object'||typeof person.id!=='string'||!person.id.trim()){
    throw new Error('Person Brain registry contains an invalid person record.');
   }
   if(seenPeople.has(person.id)) throw new Error('Person Brain registry contains duplicate person ownership');
   seenPeople.add(person.id);
   if(r.version===6 && !person.metabolism) throw new Error('Person Brain registry missing metabolic checkpoint');
   if(r.version===7 && (!person.membranes || person.metabolism)) throw new Error('Person Brain registry missing membrane checkpoint or conflicting owners');
   validateCognitiveSourceOwner(person.phase1,'legacy-runtime:'+person.id);
  }

  for(const person of r.people){
   const s=this.get(person.id);
   s.cortex.importEngramState(person.cortex);
   s.docs.importEngramState(person.documents||[]);
   if(person.cellular)s.docs.importCellularLearningState(person.cellular);
   if(person.phase1)s.cognitive.importState(person.phase1);
   if(person.phase2)s.cognitive.importPhase2State(person.phase2);
   if(person.membranes)s.brain.getNeocortex().importMembraneCheckpoint(person.membranes);
   else if(person.metabolism)s.brain.getNeocortex().importMetabolicCheckpoint(person.metabolism);
  }
 }

 public list(){return [...this.people.keys()];}
}
