/** @license SPDX-License-Identifier: Apache-2.0
 * Per-person Organic Brain session/memory boundary.
 * Runtime neural language state is isolated by authenticated person ID.
 * Disk persistence is recovery only; live maps remain authoritative during runtime.
 */
import fs from 'fs';
import path from 'path';
import { OrganicBrain } from './OrganicBrain';
import { LinguisticCortex } from './LinguisticCortex';
import { DocumentLearningEngine, type DocumentDetail } from './DocumentLearningEngine';

interface SavedPerson { id:string; cortex:ReturnType<LinguisticCortex['exportEngramState']>; documents:Array<[string,DocumentDetail]>; cellular?:ReturnType<DocumentLearningEngine['exportCellularLearningState']>; }
interface Registry { version:1|2; people:SavedPerson[]; }

export class PersonBrainSessionEngine {
 private people=new Map<string,{cortex:LinguisticCortex;docs:DocumentLearningEngine}>();
 private readonly file=path.resolve(process.cwd(),'data','person_brain_engrams.json');
 constructor(private brain:OrganicBrain){this.load();}
 public get(id:string){let s=this.people.get(id);if(!s){const cortex=new LinguisticCortex(this.brain);s={cortex,docs:new DocumentLearningEngine(this.brain,cortex)};this.people.set(id,s);}return s;}
 public has(id:string){return this.people.has(id);}
 public savePerson(id:string){const s=this.people.get(id);if(!s)return false;fs.mkdirSync(path.dirname(this.file),{recursive:true});const people=[...this.people.entries()].map(([personId,person])=>({id:personId,cortex:person.cortex.exportEngramState(),documents:person.docs.exportEngramState(),cellular:person.docs.exportCellularLearningState()}));fs.writeFileSync(this.file,JSON.stringify({version:2,people},null,2),'utf8');return true;}
 public save(){this.savePersonStateRegistry();}
 private savePersonStateRegistry(){fs.mkdirSync(path.dirname(this.file),{recursive:true});const people=[...this.people.entries()].map(([id,s])=>({id,cortex:s.cortex.exportEngramState(),documents:s.docs.exportEngramState(),cellular:s.docs.exportCellularLearningState()}));fs.writeFileSync(this.file,JSON.stringify({version:2,people},null,2),'utf8');}
 private load(){try{const r=JSON.parse(fs.readFileSync(this.file,'utf8')) as Registry;for(const p of r.people||[]){const s=this.get(p.id);s.cortex.importEngramState(p.cortex);s.docs.importEngramState(p.documents||[]);if(p.cellular)s.docs.importCellularLearningState(p.cellular);}}catch{}}
 public list(){return [...this.people.keys()];}
}
