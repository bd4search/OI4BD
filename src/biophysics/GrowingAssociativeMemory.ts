import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export interface ExperienceFeature {id:string;activation:number;}
export interface AssociativeExperience {id:string;sourceId:string;features:ExperienceFeature[];targets:ExperienceFeature[];}
export interface GrowingMemoryConfig {maxFeatures:number;maxConnections:number;maxExperiences:number;learningRate:number;}
interface LearnedConnection {pre:string;post:string;weight:number;observations:number;}
const key=(a:string,b:string)=>JSON.stringify([a,b]);
const text=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=256&&x.trim()===x;

/** Growing, sparse, locally updated associative substrate.
 * Named features are supplied by perception/supervision, not inferred meanings.
 * Resource limits and learning rate are engineering settings, not human fits.
 */
export class GrowingAssociativeMemory {
  private readonly config:GrowingMemoryConfig;
  private features=new Set<string>();
  private connections=new Map<string,LearnedConnection>();
  private outgoing=new Map<string,Set<string>>(); // Derived index, rebuilt from validated connections.
  private experiences=new Map<string,AssociativeExperience>();
  private timeMs=0;
  private recallDrive=0;
  constructor(config:Partial<GrowingMemoryConfig>={}){
    this.config={maxFeatures:65536,maxConnections:1000000,maxExperiences:100000,learningRate:.2,...config};
    for(const value of [this.config.maxFeatures,this.config.maxConnections,this.config.maxExperiences])
      if(!Number.isSafeInteger(value)||value<1)throw new Error('Positive finite memory resource budgets required');
    if(!Number.isFinite(this.config.learningRate)||this.config.learningRate<=0||this.config.learningRate>1)
      throw new Error('Learning rate must be within (0,1]');
  }
  private vector(input:unknown):ExperienceFeature[]{
    if(!Array.isArray(input)||!input.length||input.length>this.config.maxFeatures)throw new Error('Invalid experience features');
    const seen=new Set<string>();
    return Array.from(input,row=>{
      if(!row||!text(row.id)||seen.has(row.id))throw new Error('Invalid/duplicate feature identity');
      seen.add(row.id);const f=checkpointTree(row,{id:row.id,activation:0});
      checkpointRange([f.activation],Number.MIN_VALUE,1);return f;
    });
  }
  private experience(input:unknown):AssociativeExperience{
    const raw=input as AssociativeExperience;
    if(!raw||!text(raw.id)||!text(raw.sourceId))throw new Error('Experience and source identities required');
    const result=checkpointTree(raw,{id:raw.id,sourceId:raw.sourceId,features:this.vector(raw.features),targets:this.vector(raw.targets)});
    const byId=(a:ExperienceFeature,b:ExperienceFeature)=>a.id<b.id?-1:a.id>b.id?1:0;
    result.features.sort(byId);result.targets.sort(byId);
    if(result.features.some(a=>result.targets.some(b=>a.id===b.id)))throw new Error('Cue and target identities must be distinct');
    if(result.features.length+result.targets.length>this.config.maxFeatures||
      result.features.length*result.targets.length>this.config.maxConnections)throw new Error('Experience exceeds sparse resource budget');
    return result;
  }
  public validateFeatures(input:unknown):ExperienceFeature[]{
    return this.vector(input).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  }
  public getConfig(){return {...this.config};}
  public validateExperience(input:unknown){return this.experience(input);}
  public setRecallDrive(value:number){checkpointRange([value],0,1);this.recallDrive=value;}
  public learn(input:unknown){
    const e=this.experience(input),previous=this.experiences.get(e.id);
    if(previous){
      if(JSON.stringify(previous)!==JSON.stringify(e))throw new Error('Conflicting experience identity; previous learning preserved');
      return {learned:false,newFeatures:0,newConnections:0,weightDelta:0};
    }
    const novel=new Set([...e.features,...e.targets].map(f=>f.id).filter(id=>!this.features.has(id)));
    if(this.features.size+novel.size>this.config.maxFeatures||this.experiences.size+1>this.config.maxExperiences)
      throw new Error('Experience memory resource budget exceeded; no learning committed');
    let newConnections=0;
    for(const a of e.features)for(const b of e.targets)if(!this.connections.has(key(a.id,b.id)))newConnections++;
    // Reject before allocating any owner or changing any weight; never silently
    // truncate a feature vector, hash it into eight slots or evict past episodes.
    if(this.features.size+novel.size>this.config.maxFeatures||this.connections.size+newConnections>this.config.maxConnections||
      this.experiences.size+1>this.config.maxExperiences)throw new Error('Experience memory resource budget exceeded; no learning committed');
    let weightDelta=0;
    for(const a of e.features)for(const b of e.targets){
      const id=key(a.id,b.id),old=this.connections.get(id),w=old?.weight??0;
      const next=w+this.config.learningRate*a.activation*b.activation*(1-w);
      weightDelta+=next-w;this.connections.set(id,{pre:a.id,post:b.id,weight:next,observations:(old?.observations??0)+1});
      if(!this.outgoing.has(a.id))this.outgoing.set(a.id,new Set());this.outgoing.get(a.id)!.add(id);
    }
    for(const id of novel)this.features.add(id);this.experiences.set(e.id,e);
    return {learned:true,newFeatures:novel.size,newConnections,weightDelta};
  }
  public predict(input:unknown,topK=Math.min(8,this.config.maxFeatures)){
    if(!Number.isSafeInteger(topK)||topK<1||topK>this.config.maxFeatures)throw new Error('Invalid recall count');
    const cue=this.vector(input),total=cue.reduce((sum,f)=>sum+f.activation,0),scores=new Map<string,number>(),support=new Map<string,number>();
    for(const a of cue)for(const edgeId of this.outgoing.get(a.id)??[]){
      const connection=this.connections.get(edgeId)!;
      if(cue.some(f=>f.id===connection.post))continue;
      scores.set(connection.post,(scores.get(connection.post)??0)+a.activation*connection.weight/total);
      support.set(connection.post,(support.get(connection.post)??0)+1);
    }
    return [...scores].map(([id,activation])=>({id,activation,supportingFeatures:support.get(id)!}))
      .filter(p=>p.activation>0).sort((a,b)=>b.activation-a.activation||(a.id<b.id?-1:a.id>b.id?1:0)).slice(0,topK);
  }
  public recall(input:unknown,topK=Math.min(8,this.config.maxFeatures)){
    const predictions=this.predict(input,topK);this.recallDrive=predictions.length?predictions[0].activation:0;return predictions;
  }
  public step(dtMs:number):void{
    if(!Number.isFinite(dtMs)||dtMs<0||!Number.isFinite(this.timeMs+dtMs))throw new Error('Invalid experience clock');
    this.timeMs+=dtMs;this.recallDrive*=Math.exp(-dtMs/20);
  }
  public getState(){return {timeMs:this.timeMs,featureCount:this.features.size,connectionCount:this.connections.size,
    experienceCount:this.experiences.size,recallDrive:this.recallDrive,scope:'growing-sparse-supervised-association-not-general-language-or-human-validation' as const};}
  public exportCheckpoint(){return {schema:'oi.growing-associative-memory.v1' as const,config:{...this.config},timeMs:this.timeMs,
    recallDrive:this.recallDrive,features:[...this.features],connections:[...this.connections.values()].map(c=>({...c})),
    experiences:[...this.experiences.values()].map(e=>structuredClone(e))};}
  public validateCheckpoint(input:unknown):ReturnType<GrowingAssociativeMemory['exportCheckpoint']>{
    const raw=input as ReturnType<GrowingAssociativeMemory['exportCheckpoint']>;
    if(!raw||!Array.isArray(raw.features)||raw.features.length>this.config.maxFeatures||
      !Array.isArray(raw.connections)||raw.connections.length>this.config.maxConnections||
      !Array.isArray(raw.experiences)||raw.experiences.length>this.config.maxExperiences)throw new Error('Invalid growing memory capacity');
    const ids=new Set<string>();for(const id of raw.features){if(!text(id)||ids.has(id))throw new Error('Invalid feature registry');ids.add(id);}
    const edges=new Set<string>(),connections=Array.from(raw.connections,c=>{
      if(!c||!ids.has(c.pre)||!ids.has(c.post)||c.pre===c.post||edges.has(key(c.pre,c.post)))throw new Error('Invalid learned connection');
      edges.add(key(c.pre,c.post));const row=checkpointTree(c,{pre:c.pre,post:c.post,weight:0,observations:0});
      checkpointRange([row.weight],0,1);if(!Number.isSafeInteger(row.observations)||row.observations<1)throw new Error('Invalid observation count');return row;
    });
    const seen=new Set<string>(),experiences=Array.from(raw.experiences,e=>{
      const row=this.experience(e);if(seen.has(row.id)||[...row.features,...row.targets].some(f=>!ids.has(f.id)))throw new Error('Invalid experience registry');
      seen.add(row.id);return row;
    });
    const supportedFeatures=new Set<string>(),supportedEdges=new Map<string,number>();
    for(const e of experiences){
      for(const f of [...e.features,...e.targets])supportedFeatures.add(f.id);
      for(const a of e.features)for(const b of e.targets){
        const id=key(a.id,b.id);supportedEdges.set(id,(supportedEdges.get(id)??0)+1);
      }
    }
    if(supportedFeatures.size!==ids.size||supportedEdges.size!==connections.length||
      connections.some(c=>supportedEdges.get(key(c.pre,c.post))!==c.observations))
      throw new Error('Connection/feature history lacks matching experience evidence');
    const cp=checkpointTree(raw,{...this.exportCheckpoint(),features:[...raw.features],connections,experiences});
    compatibleConfig(cp.config,this.config);checkpointRange([cp.timeMs]);checkpointRange([cp.recallDrive],0,1);
    return cp;
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);this.features=new Set(cp.features);
    this.connections=new Map(cp.connections.map(c=>[key(c.pre,c.post),c]));this.experiences=new Map(cp.experiences.map(e=>[e.id,e]));
    this.outgoing=new Map();for(const [id,c] of this.connections){
      if(!this.outgoing.has(c.pre))this.outgoing.set(c.pre,new Set());this.outgoing.get(c.pre)!.add(id);
    }
    this.timeMs=cp.timeMs;this.recallDrive=cp.recallDrive;
  }
  public reset():void{this.features.clear();this.connections.clear();this.outgoing.clear();this.experiences.clear();this.timeMs=0;this.recallDrive=0;}
  /** Durable learned content only. Runtime clock/drive are deliberately NOT
   * recovered by this format. Exact biological continuation uses checkpoint. */
  public exportLearnedContent(){
    const {schema,timeMs,recallDrive,...content}=this.exportCheckpoint();
    return {schema:'oi.growing-associative-content.v1' as const,...content};
  }
  public validateLearnedContent(input:unknown):ReturnType<GrowingAssociativeMemory['exportLearnedContent']>{
    const raw=input as ReturnType<GrowingAssociativeMemory['exportLearnedContent']>;
    if(!raw||raw.schema!=='oi.growing-associative-content.v1')throw new Error('Invalid learned-content format');
    const {schema,...content}=raw;
    const full=this.validateCheckpoint({...content,schema:'oi.growing-associative-memory.v1',timeMs:this.timeMs,recallDrive:0});
    const {schema:fullSchema,timeMs,recallDrive,...validated}=full;
    return checkpointTree(raw,{schema:'oi.growing-associative-content.v1' as const,...validated});
  }
  public importLearnedContent(input:unknown){
    const {schema,...content}=this.validateLearnedContent(input);
    this.importCheckpoint({...content,schema:'oi.growing-associative-memory.v1',timeMs:this.timeMs,recallDrive:0});
  }
}
