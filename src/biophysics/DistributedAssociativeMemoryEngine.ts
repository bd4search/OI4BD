/**
 * Phase 2 — Distributed associative memory substrate.
 *
 * Memory is represented as distributed deterministic vectors plus sparse
 * associative links. No single token or fixed slot is authoritative.
 * The engine supports encoding, cue-based retrieval, replay/consolidation,
 * interference control and bounded persistence.
 */

export interface DistributedMemoryEngram {
  id:string;
  concept:string;
  vector:number[];
  contexts:string[];
  associations:string[];
  strength:number;
  salience:number;
  retrievalCount:number;
  successfulRetrievals:number;
  errorCount:number;
  firstSeenMs:number;
  lastAccessMs:number;
  lastConsolidatedMs:number;
}

export interface DistributedMemoryLink {
  fromId:string;
  toId:string;
  weight:number;
  coActivations:number;
  lastActivatedMs:number;
}

export interface DistributedMemoryState {
  timeMs:number;
  engrams:DistributedMemoryEngram[];
  links:DistributedMemoryLink[];
  replayCount:number;
  consolidationCount:number;
}

export interface DistributedMemoryMatch {
  engram:DistributedMemoryEngram;
  score:number;
  semanticSimilarity:number;
  contextualSimilarity:number;
  associationBoost:number;
}

const clamp=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const clean=(x:string)=>x.normalize('NFKC').trim().slice(0,500);
const tokens=(x:string):string[]=>{
  const text=clean(x).toLowerCase();const out:string[]=[];let current='';
  for(const ch of text){
    const cp=ch.codePointAt(0)??0;
    const letter=(cp>=0x41&&cp<=0x5a)||(cp>=0x61&&cp<=0x7a)||(cp>=0x0980&&cp<=0x09ff);
    const digit=cp>=0x30&&cp<=0x39;
    if(letter||digit)current+=ch;
    else if(current){out.push(current);current='';}
  }
  if(current)out.push(current);
  return out;
};

function hash(text:string):number{
  let h=2166136261;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
  return h>>>0;
}

function vectorize(text:string,size=64):number[]{
  const v=new Array<number>(size).fill(0);
  const ts=tokens(text);
  for(const token of ts){
    const h=hash(token);
    v[h%size]+=1;
    v[(h>>>8)%size]+=0.5;
    v[(h>>>16)%size]+=0.25;
  }
  const norm=Math.sqrt(v.reduce((a,b)=>a+b*b,0));
  return norm?v.map(x=>x/norm):v;
}

function cosine(a:number[],b:number[]):number{
  const n=Math.min(a.length,b.length);
  let dot=0,aa=0,bb=0;
  for(let i=0;i<n;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}
  return aa&&bb?clamp(dot/Math.sqrt(aa*bb)):0;
}

function overlap(a:string[],b:string[]):number{
  const A=new Set(a),B=new Set(b);
  if(!A.size||!B.size)return 0;
  let hits=0;for(const x of A)if(B.has(x))hits++;
  return hits/Math.max(A.size,B.size);
}

export class DistributedAssociativeMemoryEngine {
  private readonly maxEngrams=512;
  private readonly maxLinks=2048;
  private state:DistributedMemoryState={timeMs:0,engrams:[],links:[],replayCount:0,consolidationCount:0};

  public advance(dtMs:number):DistributedMemoryState{
    this.state.timeMs+=Math.max(0,Number.isFinite(dtMs)?dtMs:0);
    for(const e of this.state.engrams){
      const age=Math.max(0,this.state.timeMs-e.lastAccessMs);
      e.strength=clamp(e.strength*Math.exp(-age/8_640_000_000));
    }
    return this.snapshot();
  }

  public encode(input:{concept:string;context?:string[];salience?:number;associations?:string[]}):DistributedMemoryEngram{
    const concept=clean(input.concept);
    if(!concept)throw new Error('Distributed memory concept must not be empty');
    const now=this.state.timeMs;
    const existing=this.state.engrams.find(e=>e.concept===concept);
    if(existing){
      existing.contexts=[...new Set([...existing.contexts,...(input.context??[]).map(clean).filter(Boolean)])].slice(-16);
      existing.associations=[...new Set([...existing.associations,...(input.associations??[]).map(clean).filter(Boolean)])].slice(-24);
      existing.salience=clamp(Math.max(existing.salience,input.salience??0.5));
      existing.strength=clamp(existing.strength+0.18);
      existing.lastAccessMs=now;
      this.rebuildLinks(existing.id);
      return {...existing,vector:[...existing.vector],contexts:[...existing.contexts],associations:[...existing.associations]};
    }
    const engram:DistributedMemoryEngram={
      id:`dm-${now}-${this.state.engrams.length+1}`,
      concept,vector:vectorize([concept,...(input.context??[])].join(' ')),
      contexts:(input.context??[]).map(clean).filter(Boolean).slice(-16),
      associations:(input.associations??[]).map(clean).filter(Boolean).slice(-24),
      strength:clamp(.35+.4*(input.salience??.5)),salience:clamp(input.salience??.5),
      retrievalCount:0,successfulRetrievals:0,errorCount:0,
      firstSeenMs:now,lastAccessMs:now,lastConsolidatedMs:0,
    };
    this.state.engrams.unshift(engram);
    this.rebuildLinks(engram.id);
    this.trim();
    return {...engram,vector:[...engram.vector],contexts:[...engram.contexts],associations:[...engram.associations]};
  }

  public retrieve(query:string,context:string[]=[]):DistributedMemoryMatch[]{
    const q=clean(query),qv=vectorize([q,...context].join(' ')),qt=tokens([q,...context].join(' '));
    const ranked=this.state.engrams.map(e=>{
      const semantic=cosine(qv,e.vector);
      const contextual=overlap(qt,e.contexts.flatMap(tokens));
      const conceptOverlap=overlap(qt,tokens(e.concept));
      const exactConceptCue=tokens(q).some(token=>tokens(e.concept).includes(token))?1:0;
      const associationBoost=clamp(this.associationScore(e,qt));
      const score=.35*semantic+.15*contextual+.20*conceptOverlap+.25*exactConceptCue+.05*associationBoost;
      return {engram:e,score,semanticSimilarity:semantic,contextualSimilarity:contextual,associationBoost};
    }).filter(x=>x.score>.08).sort((a,b)=>b.score-a.score).slice(0,8);
    for(const match of ranked){
      match.engram.retrievalCount++;
      match.engram.successfulRetrievals++;
      match.engram.lastAccessMs=this.state.timeMs;
      match.engram.strength=clamp(match.engram.strength+.05);
    }
    this.activateLinks(ranked);
    return ranked.map(x=>({...x,engram:{...x.engram,vector:[...x.engram.vector],contexts:[...x.engram.contexts],associations:[...x.engram.associations]}}));
  }

  public replay(limit=16):number{
    const candidates=[...this.state.engrams].sort((a,b)=>
      (b.salience+b.strength)-(a.salience+a.strength)).slice(0,Math.max(0,limit));
    for(const e of candidates){
      e.strength=clamp(e.strength+.04);
      e.lastConsolidatedMs=this.state.timeMs;
    }
    if(candidates.length)this.state.replayCount++;
    return candidates.length;
  }

  public consolidate():number{
    let changed=0;
    for(const e of this.state.engrams){
      if(e.strength>.6&&e.retrievalCount>0&&this.state.timeMs-e.lastConsolidatedMs>=0){
        e.strength=clamp(e.strength+.08);
        e.lastConsolidatedMs=this.state.timeMs;
        changed++;
      }
    }
    if(changed)this.state.consolidationCount++;
    return changed;
  }

  public recordError(concept:string):boolean{
    const e=this.state.engrams.find(x=>x.concept===clean(concept));
    if(!e)return false;
    e.errorCount++;e.strength=clamp(e.strength*.9);return true;
  }

  public exportState():DistributedMemoryState{return this.snapshot();}
  public importState(state?:DistributedMemoryState):void{
    if(!state)return;
    this.state={timeMs:Number.isFinite(state.timeMs)?state.timeMs:0,
      engrams:Array.isArray(state.engrams)?state.engrams.slice(0,this.maxEngrams).map(e=>({...e,vector:[...e.vector],contexts:[...e.contexts],associations:[...e.associations]})):[],
      links:Array.isArray(state.links)?state.links.slice(0,this.maxLinks).map(x=>({...x})):[],
      replayCount:state.replayCount||0,consolidationCount:state.consolidationCount||0};
    this.trim();
  }

  public snapshot():DistributedMemoryState{
    return {timeMs:this.state.timeMs,
      engrams:this.state.engrams.map(e=>({...e,vector:[...e.vector],contexts:[...e.contexts],associations:[...e.associations]})),
      links:this.state.links.map(x=>({...x})),replayCount:this.state.replayCount,consolidationCount:this.state.consolidationCount};
  }

  private associationScore(e:DistributedMemoryEngram,queryTokens:string[]):number{
    const associationTokens=new Set(e.associations.flatMap(tokens));
    let score=0;for(const t of queryTokens)if(associationTokens.has(t))score+=1;
    return clamp(score/Math.max(1,queryTokens.length));
  }

  private rebuildLinks(sourceId:string):void{
    const source=this.state.engrams.find(e=>e.id===sourceId);if(!source)return;
    const sourceTokens=tokens(source.concept);
    for(const target of this.state.engrams){
      if(target.id===source.id)continue;
      const sim=cosine(source.vector,target.vector);
      const shared=overlap(sourceTokens,tokens(target.concept));
      const weight=clamp(.7*sim+.3*shared);
      if(weight<.28)continue;
      const existing=this.state.links.find(l=>l.fromId===source.id&&l.toId===target.id);
      if(existing)existing.weight=clamp(Math.max(existing.weight,weight));
      else this.state.links.push({fromId:source.id,toId:target.id,weight,coActivations:0,lastActivatedMs:0});
    }
    this.trim();
  }

  private activateLinks(matches:DistributedMemoryMatch[]):void{
    const ids=matches.map(x=>x.engram.id);
    for(const link of this.state.links){
      if(ids.includes(link.fromId)&&ids.includes(link.toId)){
        link.coActivations++;link.lastActivatedMs=this.state.timeMs;
        link.weight=clamp(link.weight+.01);
      }
    }
  }

  private trim():void{
    this.state.engrams=this.state.engrams.slice(0,this.maxEngrams);
    const ids=new Set(this.state.engrams.map(e=>e.id));
    this.state.links=this.state.links.filter(l=>ids.has(l.fromId)&&ids.has(l.toId)).sort((a,b)=>b.weight-a.weight).slice(0,this.maxLinks);
  }
}
