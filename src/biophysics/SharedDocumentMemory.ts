import {validateDocumentCommit} from './validateDocumentCommit';
import type {DocumentDetail,DocumentLearningEngine} from './DocumentLearningEngine';
type Cellular=ReturnType<DocumentLearningEngine['exportCellularLearningState']>;
export interface SharedDocumentCheckpoint {
  schema:'oi.shared-document-memory.v1';
  scope:'speaker-private-document-and-abstract-cellular-records';
  owners:Array<{accountId:string;revision:number;jobs:Array<{jobId:string;sourceSha256:string;
    authority:'authenticated-upload-not-independent-verification';documents:Array<[string,DocumentDetail]>;cellular:Cellular}>}>;
}
const empty=():SharedDocumentCheckpoint=>({schema:'oi.shared-document-memory.v1',scope:'speaker-private-document-and-abstract-cellular-records',owners:[]});
export class SharedDocumentMemory {
  private state=empty();
  constructor(private readonly accounts:ReadonlySet<string>){}
  private authorize(account:string){if(!this.accounts.has(account))throw new Error('Unauthorized document owner');}
  checkpoint(){return structuredClone(this.state);}
  committed(account:string,jobId:string){this.authorize(account);return this.state.owners.find(o=>o.accountId===account)?.jobs.some(j=>j.jobId===jobId)??false;}
  validate(input:unknown):SharedDocumentCheckpoint{
    const cp=structuredClone(input) as SharedDocumentCheckpoint;
    if(!cp||cp.schema!=='oi.shared-document-memory.v1'||cp.scope!=='speaker-private-document-and-abstract-cellular-records'||
      Object.keys(cp).sort().join(',')!=='owners,schema,scope'||!Array.isArray(cp.owners)||cp.owners.length>this.accounts.size)throw new Error('Invalid document checkpoint');
    const seen=new Set<string>();
    for(const owner of cp.owners){
      if(!owner||!this.accounts.has(owner.accountId)||seen.has(owner.accountId)||Object.keys(owner).sort().join(',')!=='accountId,jobs,revision'||
        !Number.isSafeInteger(owner.revision)||owner.revision<1||!Array.isArray(owner.jobs)||owner.jobs.length!==owner.revision||owner.jobs.length>128)throw new Error('Invalid document owner');
      seen.add(owner.accountId);const jobs=new Set<string>();
      for(const job of owner.jobs){
        if(!job||Object.keys(job).sort().join(',')!=='authority,cellular,documents,jobId,sourceSha256'||
          !/^[a-f0-9-]{36}$/u.test(job.jobId)||jobs.has(job.jobId)||!/^[a-f0-9]{64}$/u.test(job.sourceSha256)||
          job.authority!=='authenticated-upload-not-independent-verification')throw new Error('Invalid document provenance');
        jobs.add(job.jobId);const value=validateDocumentCommit(job.documents,job.cellular);job.documents=value.documents;job.cellular=value.cellular;
      }
    }
    // Explicit corpus budget; never silently evict earlier source records.
    if(JSON.stringify(cp).length>32*1024*1024)throw new Error('Shared document corpus budget reached');
    return cp;
  }
  restore(input:unknown){this.state=this.validate(input);}
  seed(account:string){this.authorize(account);const owner=this.state.owners.find(o=>o.accountId===account);
    return {revision:owner?.revision??0,cellular:structuredClone(owner?.jobs.at(-1)?.cellular??{})};}
  commit(account:string,jobId:string,sourceSha256:string,revision:number,documents:Array<[string,DocumentDetail]>,cellular:Cellular){
    this.authorize(account);const next=this.checkpoint();let owner=next.owners.find(o=>o.accountId===account);
    const previous=owner?.jobs.find(j=>j.jobId===jobId);
    const value=validateDocumentCommit(documents,cellular);
    const job={jobId,sourceSha256,authority:'authenticated-upload-not-independent-verification' as const,...value};
    if(previous){if(JSON.stringify(previous)!==JSON.stringify(job))throw new Error('Conflicting document job replay');return {duplicate:true,revision:owner!.revision};}
    if(!Number.isSafeInteger(revision)||revision!==(owner?.revision??0))throw new Error('Stale document worker baseline');
    if(!owner){owner={accountId:account,revision:0,jobs:[]};next.owners.push(owner);}
    owner.jobs.push(job);owner.revision++;this.state=this.validate(next);return {duplicate:false,revision:owner.revision};
  }
  documents(account:string){this.authorize(account);const docs=new Map<string,DocumentDetail>();
    for(const job of this.state.owners.find(o=>o.accountId===account)?.jobs??[])for(const [title,doc] of job.documents)docs.set(title,doc);
    return structuredClone([...docs.values()]);
  }
  recall(account:string,query:string){
    this.authorize(account);if(typeof query!=='string'||!query.trim()||query.length>1000)throw new Error('Bounded document query required');
    const terms=[...new Set(query.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[])];
    const candidates=this.documents(account).flatMap(doc=>doc.facts.map(f=>({title:doc.title,conceptId:f.conceptId,statement:f.statement,
      score:terms.filter(t=>f.statement.normalize('NFC').toLowerCase().includes(t)||f.keywords.some(k=>k.toLowerCase()===t)).length})));
    return {scope:'speaker-private-lexical-document-retrieval-not-general-understanding',
      matches:candidates.filter(c=>c.score>0).sort((a,b)=>b.score-a.score).slice(0,3)};
  }
}
