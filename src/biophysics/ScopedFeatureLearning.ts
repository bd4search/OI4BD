import type {ExperienceFeature} from './GrowingAssociativeMemory';
export type FeatureVisibility='speaker-private'|'shared-general';
export interface FeatureQuery {visibility:FeatureVisibility;features:ExperienceFeature[];}
export interface FeatureObservation extends FeatureQuery {id:string;confirmedGeneral?:boolean;}
const label=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=96&&v.trim()===v;
function query(input:unknown,observation:boolean){
  const r=input as FeatureObservation;
  if(!r||typeof r!=='object'||Array.isArray(r)||!['speaker-private','shared-general'].includes(r.visibility)||
    Object.keys(r).some(k=>!(observation?['id','visibility','features','confirmedGeneral']:['visibility','features']).includes(k))||
    !Array.isArray(r.features)||!r.features.length||r.features.length>128)throw new Error('Bounded structured features and explicit visibility required');
  const seen=new Set<string>(),features=Array.from(r.features,f=>{
    if(!f||typeof f!=='object'||Array.isArray(f)||Object.keys(f).sort().join()!=='activation,id'||!label(f.id)||seen.has(f.id)||
      !Number.isFinite(f.activation)||f.activation<=0||f.activation>1)throw new Error('Invalid feature identity/activation');
    seen.add(f.id);return {id:f.id,activation:f.activation};
  });
  if(observation&&(!label(r.id)||(r.confirmedGeneral!==undefined&&typeof r.confirmedGeneral!=='boolean')||
    (r.visibility==='shared-general'&&r.confirmedGeneral!==true)))throw new Error('Observation ID and explicit general publication confirmation required');
  return {visibility:r.visibility,features};
}
export function validateFeatureQuery(input:unknown):FeatureQuery{return query(input,false);}
export function validateFeatureObservation(input:unknown):FeatureObservation{
  const common=query(input,true),r=input as FeatureObservation;return {...common,id:r.id,...(r.confirmedGeneral!==undefined?{confirmedGeneral:r.confirmedGeneral}:{})};
}
/** Lossless namespaces, never hashes. Oversized encodings reject rather than
 * truncate or accidentally combine private and general identities. */
export function scopedFeatures(account:string,q:FeatureQuery){return q.features.map(f=>{
  const id=JSON.stringify(q.visibility==='speaker-private'?['speaker',account,f.id]:['general',f.id]);
  if(id.length>256)throw new Error('Scoped feature identity exceeds storage budget');return {id,activation:f.activation};
});}
export function scopedObservationId(account:string,o:FeatureObservation){
  const id=JSON.stringify([o.visibility,account,o.id]);if(id.length>256)throw new Error('Scoped observation identity exceeds storage budget');return id;
}
/** Validate reserved server-generated namespaces again on disk recovery. A
 * checksum is not a signature, but structurally inconsistent attribution must
 * never be accepted as a correctly scoped generation. Non-scoped research
 * observations remain distinct and are not exposed through scoped recall. */
export function validateScopedAssemblyContent(input:{observations:Array<{id:string;sourceId:string;features:ExperienceFeature[]}>},allowed:ReadonlySet<string>,primary:string){
  for(const row of input.observations){
    const reserved=row.id.startsWith('["speaker-private",')||row.id.startsWith('["shared-general",')||
      row.features.some(f=>f.id.startsWith('["speaker",')||f.id.startsWith('["general",'));
    if(!reserved)continue;
    let identity:unknown;try{identity=JSON.parse(row.id);}catch{throw new Error('Invalid scoped observation namespace');}
    if(!Array.isArray(identity)||identity.length!==3||!['speaker-private','shared-general'].includes(identity[0])||
      typeof identity[1]!=='string'||!allowed.has(identity[1])||row.sourceId!=='account:'+identity[1]||
      (identity[0]==='shared-general'&&identity[1]!==primary))throw new Error('Foreign scoped learning attribution');
    const [visibility,account,id]=identity;
    const features=row.features.map(f=>{
      let parsed:unknown;try{parsed=JSON.parse(f.id);}catch{throw new Error('Invalid scoped feature namespace');}
      const expected=visibility==='speaker-private'?['speaker',account]:['general'];
      if(!Array.isArray(parsed)||parsed.length!==expected.length+1||expected.some((v,i)=>parsed[i]!==v))throw new Error('Private/general feature namespace conflict');
      return {id:parsed.at(-1),activation:f.activation};
    });
    const o=validateFeatureObservation({id,visibility,features,...(visibility==='shared-general'?{confirmedGeneral:true}:{})});
    if(scopedObservationId(account,o)!==row.id||JSON.stringify(scopedFeatures(account,o))!==JSON.stringify(row.features))throw new Error('Noncanonical scoped identities');
  }
}
