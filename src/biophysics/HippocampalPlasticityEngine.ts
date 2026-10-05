import { ConceptNeuronAssemblyEngine, type ConceptNeuronAssembly } from './ConceptNeuronAssemblyEngine';

export interface HippocampalAssembly {
  conceptId:string;
  dgIndex:number;
  ca3Neurons:string[];
  pattern:number[];
  separationScore:number;
  completionStrength:number;
  encodingCount:number;
}

export interface PlasticSynapse {
  id:string;
  pre:string;
  post:string;
  weight:number;
  calcium:number;
  ltp:number;
  ltd:number;
  eligibility:number;
  homeostaticScale:number;
  lastUpdateMs:number;
}

export interface HippocampalPlasticityState {
  timeMs:number;
  assemblies:HippocampalAssembly[];
  synapses:PlasticSynapse[];
}

const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(x)?x:0));
const norm=(v:number[])=>{const n=Math.sqrt(v.reduce((s,x)=>s+x*x,0))||1;return v.map(x=>x/n)};
const cosine=(a:number[],b:number[])=>{let d=0,aa=0,bb=0;for(let i=0;i<Math.min(a.length,b.length);i++){d+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return aa&&bb?d/Math.sqrt(aa*bb):0};

export class HippocampalPlasticityEngine {
  private readonly assemblies=new Map<string,HippocampalAssembly>();
  private readonly synapses=new Map<string,PlasticSynapse>();
  private timeMs=0;
  private nextDG=1;
  private readonly targetRate=.22;

  constructor(private readonly conceptEngine:ConceptNeuronAssemblyEngine){}

  encode(conceptId:string,pattern:number[],novelty=.7):HippocampalAssembly {
    const p=norm(pattern);
    const existing=this.assemblies.get(conceptId);
    if(existing){
      const updated={...existing,pattern:norm(existing.pattern.map((x,i)=>.65*x+.35*(p[i]||0))),encodingCount:existing.encodingCount+1,completionStrength:clamp(existing.completionStrength+.05*(.5+novelty))};
      this.assemblies.set(conceptId,updated); return updated;
    }
    let maxSimilarity=0;
    for(const a of this.assemblies.values())maxSimilarity=Math.max(maxSimilarity,Math.max(0,cosine(p,a.pattern)));
    const separationScore=clamp(1-maxSimilarity);
    const seed=conceptId.length*2654435761+this.nextDG;
    const ca3Neurons=Array.from({length:Math.max(5,Math.round(5+2*separationScore))},(_,i)=>'DGCA3_'+((seed+i*1013904223)>>>0).toString(16));
    const a={conceptId,dgIndex:this.nextDG++,ca3Neurons,pattern:p,separationScore,completionStrength:clamp(.35+.45*novelty+.20*separationScore),encodingCount:1};
    this.assemblies.set(conceptId,a); return a;
  }

  associate(preId:string,postId:string,coactivation:number,novelty=.5):PlasticSynapse {
    if(preId===postId)throw new Error('self-association is not allowed');
    const pre=this.assemblies.get(preId),post=this.assemblies.get(postId);
    if(!pre||!post)throw new Error('both assemblies must be encoded before association');
    const key=preId+'->'+postId,old=this.synapses.get(key);
    const coincidence=clamp(coactivation);
    const calcium=clamp(coincidence*(.55+.45*post.completionStrength)+.10*novelty);
    const ltp=calcium>=.62?(calcium-.62)/.38:0;
    const ltd=calcium>=.10&&calcium<.42?(.42-calcium)/.32:0;
    const oldWeight=old?.weight??.40;
    const delta=.24*ltp-.09*ltd;
    const syn={id:key,pre:preId,post:postId,weight:clamp(oldWeight+delta,.03,2.5),calcium,ltp,ltd,eligibility:clamp(.75*(old?.eligibility??0)+.25*coincidence),homeostaticScale:old?.homeostaticScale??1,lastUpdateMs:this.timeMs};
    this.synapses.set(key,syn); return syn;
  }

  recall(cue:number[],topK=6){
    const q=norm(cue),activation=new Map<string,number>();
    for(const a of this.assemblies.values())activation.set(a.conceptId,clamp(.62*Math.max(0,cosine(q,a.pattern))+.20*a.completionStrength+.18*a.separationScore));
    const seeds=[...activation.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3);
    for(const [id,seed] of seeds)for(const s of this.synapses.values())if(s.pre===id&&s.weight>=.62){
      const propagated=seed*Math.min(1,s.weight/1.5)*.60;
      activation.set(s.post,Math.max(activation.get(s.post)||0,propagated));
    }
    return [...activation.entries()].sort((a,b)=>b[1]-a[1]).slice(0,topK).map(([conceptId,activation])=>({conceptId,activation,dgIndex:this.assemblies.get(conceptId)!.dgIndex}));
  }

  advance(dtMs:number,sleeping=false){
    if(dtMs<0||!Number.isFinite(dtMs))throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=dtMs;
    const rate=sleeping?.00001:.00003;
    for(const [id,a] of this.assemblies)this.assemblies.set(id,{...a,completionStrength:clamp(a.completionStrength-rate*dtMs*(1-a.separationScore))});
    this.homeostaticScale();
    const weights=[...this.synapses.values()].map(s=>s.weight);
    const mean=weights.length ? weights.reduce((a,b)=>a+b,0)/weights.length : 0;
    const factor=mean>1.05 ? 0.985 : mean<0.25 ? 1.015 : 1;
    for(const [id,s] of this.synapses) {
      this.synapses.set(id,{...s,weight:clamp(s.weight*factor,.03,2.5),homeostaticScale:clamp(s.homeostaticScale*(0.995+0.005/factor),.75,1.35)});
    }
  }

  getState():HippocampalPlasticityState{return{timeMs:this.timeMs,assemblies:[...this.assemblies.values()].map(a=>({...a,ca3Neurons:[...a.ca3Neurons],pattern:[...a.pattern]})),synapses:[...this.synapses.values()].map(s=>({...s}))}}
  reset(){this.assemblies.clear();this.synapses.clear();this.timeMs=0;this.nextDG=1}

  private homeostaticScale(){
    for(const [id,a] of this.assemblies){
      const desired=this.targetRate;
      const current=clamp(a.completionStrength);
      const correction=(desired-current)*.015;
      this.assemblies.set(id,{...a,completionStrength:clamp(a.completionStrength+correction)});
    }
  }
}