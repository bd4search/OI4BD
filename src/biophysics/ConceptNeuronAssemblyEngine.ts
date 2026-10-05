export interface ConceptNeuronAssembly {
  conceptId: string;
  neuronIds: string[];
  prototype: number[];
  activation: number;
  salience: number;
  strength: number;
  encodingCount: number;
  lastActivationMs: number;
}

const clamp = (x:number, lo=0, hi=1) => Math.max(lo, Math.min(hi, Number.isFinite(x) ? x : 0));

function normalize(v:number[]):number[] {
  const n = Math.sqrt(v.reduce((s,x)=>s+x*x,0)) || 1;
  return v.map(x=>x/n);
}

function cosine(a:number[],b:number[]):number {
  let dot=0, aa=0, bb=0;
  for(let i=0;i<Math.min(a.length,b.length);i++){ dot+=a[i]*b[i]; aa+=a[i]*a[i]; bb+=b[i]*b[i]; }
  return aa&&bb ? dot/Math.sqrt(aa*bb) : 0;
}

function hash32(value:string):number {
  let h=2166136261;
  for(let i=0;i<value.length;i++){ h^=value.charCodeAt(i); h=Math.imul(h,16777619); }
  return h>>>0;
}

export class ConceptNeuronAssemblyEngine {
  private assemblies = new Map<string, ConceptNeuronAssembly>();
  private timeMs = 0;

  encode(conceptId:string, vector:number[], salience=0.5, novelty=0.7):ConceptNeuronAssembly {
    if(!conceptId || !vector.length) throw new Error('conceptId and vector are required');
    const p=normalize(vector);
    const existing=this.assemblies.get(conceptId);
    const activation=clamp(0.55+0.30*novelty+0.15*salience);
    if(existing){
      const merged=normalize(existing.prototype.map((x,i)=>0.72*x+0.28*(p[i]||0)));
      const next={...existing,prototype:merged,activation,salience:clamp(0.75*existing.salience+0.25*salience),strength:clamp(existing.strength+0.06*activation*(0.5+0.5*salience)),encodingCount:existing.encodingCount+1,lastActivationMs:this.timeMs};
      this.assemblies.set(conceptId,next); return next;
    }
    const seed=hash32(conceptId+':'+p.map(x=>x.toFixed(3)).join(','));
    const neuronIds=Array.from({length:7},(_,i)=>'ASSEMBLY_'+((seed+i*2654435761)>>>0).toString(16));
    const next={conceptId,neuronIds,prototype:p,activation,salience:clamp(salience),strength:clamp(0.20+0.50*activation+0.20*salience),encodingCount:1,lastActivationMs:this.timeMs};
    this.assemblies.set(conceptId,next); return next;
  }

  advance(dtMs:number):void { if(dtMs<0||!Number.isFinite(dtMs)) throw new Error('dtMs must be finite and non-negative'); this.timeMs+=dtMs; }

  get(conceptId:string):ConceptNeuronAssembly|undefined {
    const x=this.assemblies.get(conceptId); return x ? {...x,neuronIds:[...x.neuronIds],prototype:[...x.prototype]} : undefined;
  }

  findSimilar(vector:number[], threshold=0.88):ConceptNeuronAssembly[] {
    const p=normalize(vector);
    return [...this.assemblies.values()].filter(x=>cosine(p,x.prototype)>=threshold).map(x=>({...x,neuronIds:[...x.neuronIds],prototype:[...x.prototype]}));
  }

  getState():ConceptNeuronAssembly[]{ return [...this.assemblies.values()].map(x=>({...x,neuronIds:[...x.neuronIds],prototype:[...x.prototype]})); }
  importState(state:ConceptNeuronAssembly[]):void {
    this.reset();
    for(const x of state||[]) this.assemblies.set(x.conceptId,{...x,neuronIds:[...x.neuronIds],prototype:[...x.prototype]});
  }
  reset():void { this.assemblies.clear(); this.timeMs=0; }
}