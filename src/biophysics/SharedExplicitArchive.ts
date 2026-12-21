import {validateLearningSource,type LearningSourceIdentity} from './LearningSourceIdentity';
export type ArchiveVisibility='speaker-private'|'shared-general';
export interface ArchiveRequest {kind:'assert'|'withdraw';key?:string;value?:string;previousEpisodeId?:string;visibility?:ArchiveVisibility;confirmedGeneral?:boolean;}
interface ArchiveEvent {
  episodeId:string;rootId:string;revision:number;previousEpisodeId:string|null;createdAt:string;
  kind:'assert'|'withdraw';key:string;value?:string;visibility:ArchiveVisibility;
  source:LearningSourceIdentity;confirmedGeneral:boolean;
}
export interface SharedArchiveCheckpoint {schema:'oi.shared-explicit-archive.v1';scope:'attributed-explicit-claims-not-general-understanding';events:ArchiveEvent[];}
export const normalizeArchiveKey=(s:string)=>s.normalize('NFC').trim().toLowerCase();
const uuid=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(s);
const personal=(s:string)=>/(?:^|\s)(?:my|our|your|amar|আমার|আমাদের|আপনার)(?:\s|$)|password|পাসওয়ার্ড|credential|গোপন|secret/iu.test(s);
const empty=():SharedArchiveCheckpoint=>({schema:'oi.shared-explicit-archive.v1',scope:'attributed-explicit-claims-not-general-understanding',events:[]});
/** Append-only, bounded explicit claims. No legacy-file reads/writes, automatic
 * privacy classifier, truth verification, or hidden evidence eviction. */
export class SharedExplicitArchive {
  private state=empty();
  constructor(private readonly brainId:string,private readonly accounts:ReadonlySet<string>,private readonly primary:string){}
  private authorize(account:string){if(!this.accounts.has(account))throw new Error('Unauthorized archive speaker');}
  checkpoint(){return structuredClone(this.state);}
  validate(input:unknown):SharedArchiveCheckpoint{
    const cp=structuredClone(input) as SharedArchiveCheckpoint;
    if(!cp||Object.keys(cp).sort().join(',')!=='events,schema,scope'||cp.schema!=='oi.shared-explicit-archive.v1'||
      cp.scope!=='attributed-explicit-claims-not-general-understanding'||!Array.isArray(cp.events)||cp.events.length>4096)throw new Error('Invalid explicit archive');
    const latest=new Map<string,ArchiveEvent>(),ids=new Set<string>();
    for(const e of cp.events){
      if(!e||Object.keys(e).sort().join(',')!==(e.kind==='assert'?'confirmedGeneral,createdAt,episodeId,key,kind,previousEpisodeId,revision,rootId,source,value,visibility':'confirmedGeneral,createdAt,episodeId,key,kind,previousEpisodeId,revision,rootId,source,visibility'))throw new Error('Invalid archive event shape');
      const source=validateLearningSource(e.source),account=source.speakerId.startsWith('account:')?source.speakerId.slice(8):'';
      if(!this.accounts.has(account)||source.brainId!==this.brainId||source.channel!=='chat-text'||!uuid(source.observationId)||
        e.episodeId!==account+':'+source.observationId||ids.has(e.episodeId)||typeof e.createdAt!=='string'||!Number.isFinite(Date.parse(e.createdAt))||
        typeof e.key!=='string'||!e.key||e.key.length>160||normalizeArchiveKey(e.key)!==e.key||/[\r\n]/u.test(e.key)||
        !['assert','withdraw'].includes(e.kind)||!['speaker-private','shared-general'].includes(e.visibility)||typeof e.confirmedGeneral!=='boolean'||
        (e.kind==='assert'&&(typeof e.value!=='string'||!e.value.trim()||e.value!==e.value.trim()||e.value.length>1000||/[\r\n]/u.test(e.value))))throw new Error('Invalid archive attribution or claim');
      const prior=latest.get(e.rootId);
      if(!Number.isSafeInteger(e.revision)||e.revision<0||(!prior&&(e.kind!=='assert'||e.rootId!==e.episodeId||e.previousEpisodeId!==null||e.revision!==0))||
        (prior&&(prior.source.speakerId!==source.speakerId||prior.visibility!==e.visibility||e.previousEpisodeId!==prior.episodeId||e.revision!==prior.revision+1)))throw new Error('Invalid archive lineage');
      if(e.visibility==='shared-general'&&(account!==this.primary||(e.kind==='assert'&&(!e.confirmedGeneral||personal(e.key)))))throw new Error('General archive publication requires explicit primary review');
      latest.set(e.rootId,e);ids.add(e.episodeId);
    }
    if(JSON.stringify(cp).length>8*1024*1024)throw new Error('Explicit archive budget reached');
    return cp;
  }
  restore(input:unknown){this.state=this.validate(input);}
  append(account:string,operationId:string,request:ArchiveRequest){
    this.authorize(account);if(!uuid(operationId)||!request||!['assert','withdraw'].includes(request.kind))throw new Error('Valid archive operation required');
    const episodeId=account+':'+operationId;
    let previous:ArchiveEvent|undefined;
    if(request.previousEpisodeId!==undefined){previous=this.state.events.find(e=>e.episodeId===request.previousEpisodeId&&e.source.speakerId==='account:'+account);if(!previous)throw new Error('Owned archive episode unavailable');}
    if(request.kind==='withdraw'&&!previous)throw new Error('Withdrawal requires an owned episode');
    const visibility=request.visibility??previous?.visibility??'speaker-private';
    const key=request.kind==='withdraw'?previous!.key:typeof request.key==='string'?normalizeArchiveKey(request.key):'';
    const value=request.kind==='assert'&&typeof request.value==='string'?request.value.trim():undefined;
    const event:ArchiveEvent={episodeId,rootId:previous?.rootId??episodeId,revision:previous?previous.revision+1:0,previousEpisodeId:previous?.episodeId??null,
      createdAt:new Date().toISOString(),kind:request.kind,key,...(request.kind==='assert'?{value:value!}:{}),visibility,
      source:validateLearningSource({schema:'oi.learning-source.v1',brainId:this.brainId,speakerId:'account:'+account,observationId:operationId,channel:'chat-text',authority:'authenticated-account-input'}),
      confirmedGeneral:request.confirmedGeneral===true};
    const old=this.state.events.find(e=>e.episodeId===episodeId);
    if(old){if(['rootId','revision','previousEpisodeId','kind','key','value','visibility','confirmedGeneral'].some(k=>(old as any)[k]!==(event as any)[k]))throw new Error('Conflicting archive idempotency key');return {episodeId:old.episodeId,rootId:old.rootId,revision:old.revision,visibility:old.visibility,duplicate:true};}
    if(previous&&this.state.events.filter(e=>e.rootId===previous!.rootId).at(-1)?.episodeId!==previous.episodeId)throw new Error('Stale archive correction');
    const next=this.checkpoint();next.events.push(event);this.state=this.validate(next);
    return {episodeId,rootId:event.rootId,revision:event.revision,visibility,duplicate:false};
  }
  recall(account:string,key:string){
    this.authorize(account);if(typeof key!=='string'||!key.trim()||key.length>160)throw new Error('Bounded archive key required');
    const latest=new Map<string,ArchiveEvent>();for(const e of this.state.events)latest.set(e.rootId,e);
    const evidence=[...latest.values()].filter(e=>e.kind==='assert'&&e.key===normalizeArchiveKey(key)&&(e.visibility==='shared-general'||e.source.speakerId==='account:'+account));
    const values=new Set(evidence.map(e=>e.value));
    return {status:values.size>1?'conflict' as const:values.size===1?'known' as const:'unknown' as const,value:values.size===1?evidence[0].value!:null,
      evidence:structuredClone(evidence.slice(-8)),evidenceCount:evidence.length,evidenceTruncated:evidence.length>8};
  }
  history(account:string,episodeId:string){this.authorize(account);const event=this.state.events.find(e=>e.episodeId===episodeId&&e.source.speakerId==='account:'+account);
    return structuredClone(event?this.state.events.filter(e=>e.rootId===event.rootId):[]);}
  status(account:string){this.authorize(account);return {scope:'generation-owned-explicit-archive-not-general-understanding',
    visibleEvents:this.state.events.filter(e=>e.visibility==='shared-general'||e.source.speakerId==='account:'+account).length,
    legacyArchiveImported:false,legacyArchiveReplayEnabled:false,automaticGeneralPublication:false,eventLimit:4096};}
}
