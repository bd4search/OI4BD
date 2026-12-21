import {GrowingAssociativeMemory,type GrowingMemoryConfig,type ExperienceFeature} from './GrowingAssociativeMemory';
import {checkpointTree,compatibleConfig} from './checkpointValidation';
interface Observation {id:string;sourceId:string;features:ExperienceFeature[];}
interface AssignedObservation extends Observation {assemblyId:string;}
const prefix='@assembly:';
/** Unlabelled pattern assemblies, not autonomous linguistic/conceptual meaning.
 * Prototype matching chooses an assembly; actual learned weights mediate recall.
 * Similarity threshold and cosine rule are engineering assumptions.
 */
export class AdaptiveAssemblyMemory {
  private readonly learner:GrowingAssociativeMemory;
  private readonly threshold:number;
  private observations=new Map<string,AssignedObservation>();
  private prototypes=new Map<string,Map<string,number>>(); // Derived only from validated observations.
  constructor(capacity:Partial<GrowingMemoryConfig>={},threshold=.65){
    if(!Number.isFinite(threshold)||threshold<=0||threshold>1)throw new Error('Invalid assembly similarity threshold');
    this.learner=new GrowingAssociativeMemory(capacity);this.threshold=threshold;
  }
  private cue(input:unknown){
    const rows=this.learner.validateFeatures(input);
    if(rows.some(f=>f.id.startsWith(prefix)))throw new Error('Reserved internal assembly identity');return rows;
  }
  private observation(input:unknown):Observation{
    const raw=input as Observation;
    if(!raw||typeof raw.id!=='string'||typeof raw.sourceId!=='string')throw new Error('Observation/source required');
    const features=this.cue(raw.features);
    checkpointTree(raw,{id:raw.id,sourceId:raw.sourceId,features:raw.features});
    const o={id:raw.id,sourceId:raw.sourceId,features};
    // Reuse the exact underlying identity/activation contract without mutating an owner.
    this.learner.validateExperience({...o,targets:[{id:prefix+'1',activation:1}]});return o;
  }
  private similarities(features:ExperienceFeature[]){
    const scale=features.reduce((m,f)=>Math.max(m,f.activation),0),norm=Math.sqrt(features.reduce((s,f)=>s+(f.activation/scale)**2,0));
    return [...this.prototypes].map(([assemblyId,p])=>{
      const ps=[...p.values()],pScale=ps.reduce((m,v)=>Math.max(m,v),0);
      let dot=0;for(const f of features)dot+=(f.activation/scale)*((p.get(f.id)??0)/pScale);
      const pn=Math.sqrt(ps.reduce((s,v)=>s+(v/pScale)**2,0));
      return {assemblyId,similarity:Math.min(1,dot/(norm*pn))};
    }).sort((a,b)=>b.similarity-a.similarity||(a.assemblyId<b.assemblyId?-1:a.assemblyId>b.assemblyId?1:0));
  }
  private addPrototype(o:AssignedObservation){
    if(!this.prototypes.has(o.assemblyId))this.prototypes.set(o.assemblyId,new Map());
    const p=this.prototypes.get(o.assemblyId)!;for(const f of o.features)p.set(f.id,(p.get(f.id)??0)+f.activation);
  }
  public observe(input:unknown){
    const o=this.observation(input),old=this.observations.get(o.id);
    if(old){
      const {assemblyId,...prior}=old;if(JSON.stringify(prior)!==JSON.stringify(o))throw new Error('Conflicting observation identity');
      return {learned:false,createdAssembly:false,assemblyId};
    }
    const best=this.similarities(o.features)[0],createdAssembly=!best||best.similarity<this.threshold;
    const assemblyId=createdAssembly?prefix+(this.prototypes.size+1):best.assemblyId;
    this.learner.learn({...o,targets:[{id:assemblyId,activation:1}]}); // Budget/shape failure precedes all prototype mutation.
    const assigned={...o,assemblyId};this.observations.set(o.id,assigned);this.addPrototype(assigned);
    return {learned:true,createdAssembly,assemblyId};
  }
  public predict(input:unknown){
    const features=this.cue(input),eligible=new Set(this.similarities(features).filter(p=>p.similarity>=this.threshold).map(p=>p.assemblyId));
    return this.learner.predict(features,this.learner.getConfig().maxFeatures).filter(p=>eligible.has(p.id));
  }
  public recall(input:unknown){
    const predictions=this.predict(input);this.learner.setRecallDrive(predictions[0]?.activation??0);
    return predictions;
  }
  public step(dt:number){this.learner.step(dt);}
  public clearRecall(){this.learner.setRecallDrive(0);}
  public getState(){return {...this.learner.getState(),assemblyCount:this.prototypes.size,
    scope:'unsupervised-feature-pattern-assemblies-not-semantic-understanding' as const};}
  public exportCheckpoint(){return {schema:'oi.adaptive-assemblies.v1' as const,threshold:this.threshold,
    learner:this.learner.exportCheckpoint(),observations:[...this.observations.values()].map(o=>structuredClone(o))};}
  public validateCheckpoint(input:unknown):ReturnType<AdaptiveAssemblyMemory['exportCheckpoint']>{
    const raw=input as ReturnType<AdaptiveAssemblyMemory['exportCheckpoint']>;
    if(!raw||raw.threshold!==this.threshold||!Array.isArray(raw.observations)||raw.observations.length>this.learner.getConfig().maxExperiences)
      throw new Error('Invalid assembly checkpoint');
    const learner=this.learner.validateCheckpoint(raw.learner),seen=new Set<string>(),assemblies=new Set<string>();
    const observations=Array.from(raw.observations,(r,i)=>{
      if(!r)throw new Error('Invalid assembly observation');
      const {assemblyId,...rest}=r,o=this.observation(rest);
      if(seen.has(o.id)||typeof assemblyId!=='string')throw new Error('Duplicate/invalid assembly observation');seen.add(o.id);
      if(!assemblies.has(assemblyId)){if(assemblyId!==prefix+(assemblies.size+1))throw new Error('Invalid assembly allocation order');assemblies.add(assemblyId);}
      const expected={...o,targets:[{id:assemblyId,activation:1}]};compatibleConfig(learner.experiences[i],expected);
      return {...o,assemblyId};
    });
    if(observations.length!==learner.experiences.length)throw new Error('Assembly evidence mismatch');
    return checkpointTree(raw,{schema:'oi.adaptive-assemblies.v1' as const,threshold:this.threshold,learner,observations});
  }
  public importCheckpoint(input:unknown){
    const cp=this.validateCheckpoint(input);this.learner.importCheckpoint(cp.learner);
    this.observations=new Map(cp.observations.map(o=>[o.id,o]));this.prototypes.clear();for(const o of cp.observations)this.addPrototype(o);
  }
  public reset(){this.learner.reset();this.prototypes.clear();this.observations.clear();}
  public exportLearnedContent(){return {schema:'oi.adaptive-assembly-content.v1' as const,threshold:this.threshold,
    learner:this.learner.exportLearnedContent(),observations:[...this.observations.values()].map(o=>structuredClone(o))};}
  public validateLearnedContent(input:unknown):ReturnType<AdaptiveAssemblyMemory['exportLearnedContent']>{
    const raw=input as ReturnType<AdaptiveAssemblyMemory['exportLearnedContent']>;
    if(!raw||raw.schema!=='oi.adaptive-assembly-content.v1')throw new Error('Invalid assembly content');
    const {schema,learner,...rest}=raw;
    const {schema:learnerSchema,...learned}=this.learner.validateLearnedContent(learner);
    const full=this.validateCheckpoint({...rest,schema:'oi.adaptive-assemblies.v1',
      learner:{...learned,schema:'oi.growing-associative-memory.v1',timeMs:this.learner.getState().timeMs,recallDrive:0}});
    const {timeMs,recallDrive,schema:fullSchema,...validatedLearner}=full.learner;
    return checkpointTree(raw,{schema:'oi.adaptive-assembly-content.v1' as const,threshold:full.threshold,
      learner:{schema:'oi.growing-associative-content.v1' as const,...validatedLearner},observations:full.observations});
  }
  public importLearnedContent(input:unknown){
    const cp=this.validateLearnedContent(input),{schema,...learner}=cp.learner;
    this.importCheckpoint({schema:'oi.adaptive-assemblies.v1',threshold:cp.threshold,observations:cp.observations,
      learner:{...learner,schema:'oi.growing-associative-memory.v1',timeMs:this.learner.getState().timeMs,recallDrive:0}});
  }
}
