import { ConceptNeuronAssemblyEngine } from './ConceptNeuronAssemblyEngine';

export interface HippocampalAssembly {
  conceptId:string;
  dgIndex:number;
  ca3Neurons:string[];
  pattern:number[];
  separationScore:number;
  completionStrength:number;
  encodingCount:number;
}

export interface CorticalReconstruction {
  conceptId: string;
  activation: number;
  hippocampalCompletion: number;
  consolidationStrength: number;
  corticalCoverage: number;
  regionActivations: Record<string, number>;
}

export interface DistributedEngramTrace {
  conceptId:string;
  corticalNeuronIds:string[];
  hippocampalNeuronIds:string[];
  regionLabels:string[];
  consolidationStrength:number;
  stability:number;
  exposureCount:number;
  replayCount:number;
  lastReplayMs:number;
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

export interface SystemsConsolidationState {
  sleepTimeMs:number;
  wakeTimeMs:number;
  replayEvents:number;
  consolidationEvents:number;
  forgottenWeakSynapses:number;
  forgottenWeakEngrams:number;
  meanConsolidation:number;
  meanStability:number;
}

export interface HippocampalPlasticityState {
  timeMs:number;
  nextDG:number;
  assemblies:HippocampalAssembly[];
  synapses:PlasticSynapse[];
  distributedEngrams:DistributedEngramTrace[];
  systemsConsolidation?:SystemsConsolidationState;
}

const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number.isFinite(x)?x:0));
const norm=(v:number[])=>{const n=Math.sqrt(v.reduce((s,x)=>s+x*x,0))||1;return v.map(x=>x/n)};
const cosine=(a:number[],b:number[])=>{let d=0,aa=0,bb=0;for(let i=0;i<Math.min(a.length,b.length);i++){d+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i]}return aa&&bb?d/Math.sqrt(aa*bb):0};
const hash32=(value:string)=>{let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};

export class HippocampalPlasticityEngine {
  private readonly assemblies=new Map<string,HippocampalAssembly>();
  private readonly synapses=new Map<string,PlasticSynapse>();
  private readonly distributedEngrams=new Map<string,DistributedEngramTrace>();
  private timeMs=0;
  private nextDG=1;
  private readonly targetRate=.22;
  private sleepTimeMs=0;
  private wakeTimeMs=0;
  private replayEvents=0;
  private consolidationEvents=0;
  private forgottenWeakSynapses=0;
  private forgottenWeakEngrams=0;

  constructor(private readonly conceptEngine:ConceptNeuronAssemblyEngine){}

  encode(conceptId:string,pattern:number[],novelty=.7):HippocampalAssembly {
    const p=norm(pattern);
    const existing=this.assemblies.get(conceptId);
    if(existing){
      const updated={...existing,pattern:norm(existing.pattern.map((x,i)=>.65*x+.35*(p[i]||0))),encodingCount:existing.encodingCount+1,completionStrength:clamp(existing.completionStrength+.05*(.5+novelty))};
      this.assemblies.set(conceptId,updated);
      this.updateDistributedEngram(updated,novelty);
      return updated;
    }
    let maxSimilarity=0;
    for(const a of this.assemblies.values())maxSimilarity=Math.max(maxSimilarity,Math.max(0,cosine(p,a.pattern)));
    const separationScore=clamp(1-maxSimilarity);
    const seed=(hash32(conceptId)+this.nextDG*2654435761)>>>0;
    const ca3Neurons=Array.from({length:Math.max(5,Math.round(5+2*separationScore))},(_,i)=>'DGCA3_'+((seed+i*1013904223)>>>0).toString(16));
    const a={conceptId,dgIndex:this.nextDG++,ca3Neurons,pattern:p,separationScore,completionStrength:clamp(.35+.45*novelty+.20*separationScore),encodingCount:1};
    this.assemblies.set(conceptId,a);
    this.createDistributedEngram(a,novelty);
    return a;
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
    this.synapses.set(key,syn);
    return syn;
  }

  consolidate(dtMs:number,sleeping=false):void {
    this.advance(dtMs,sleeping);
  }

  recall(cue:number[],topK=6){
    return this.reconstructFromCue(cue,topK).map((x)=>({
      conceptId:x.conceptId,
      activation:x.activation,
      dgIndex:this.assemblies.get(x.conceptId)!.dgIndex,
      consolidationStrength:x.consolidationStrength,
      corticalCoverage:x.corticalCoverage,
      regionActivations:x.regionActivations,
    }));
  }

  reconstructFromCue(cue:number[],topK=6):CorticalReconstruction[]{
    const q=norm(cue);
    const activation=new Map<string,number>();
    for(const a of this.assemblies.values()){
      const trace=this.distributedEngrams.get(a.conceptId);
      const distributedBoost=trace?.consolidationStrength??0;
      activation.set(
        a.conceptId,
        clamp(
          .48*Math.max(0,cosine(q,a.pattern))+
          .18*a.completionStrength+
          .12*a.separationScore+
          .22*distributedBoost
        )
      );
    }

    // DG/CA3 pattern completion → associative synaptic spreading.
    const seeds=[...activation.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
    for(const [id,seed] of seeds){
      for(const s of this.synapses.values()){
        if(s.pre!==id || s.weight<.55 || !this.assemblies.has(s.post)) continue;
        const propagated=seed*Math.min(1,s.weight/1.5)*.62;
        activation.set(s.post,Math.max(activation.get(s.post)||0,propagated));
      }
    }

    const corticalPostWeight=new Map<string,number>();
    for(const synapse of this.synapses.values()){
      if(synapse.post.startsWith('CTX_ENGRAM_')){
        corticalPostWeight.set(synapse.post,Math.max(corticalPostWeight.get(synapse.post)||0,synapse.weight));
      }
    }

    const reconstructed:CorticalReconstruction[]=[];
    for(const [conceptId,score] of [...activation.entries()].sort((a,b)=>b[1]-a[1]).slice(0,topK)){
      const trace=this.distributedEngrams.get(conceptId);
      if(!trace) continue;
      const regionActivations:Record<string,number>={};
      for(const region of trace.regionLabels) regionActivations[region]=0;
      for(let i=0;i<trace.corticalNeuronIds.length;i++){
        const region=trace.regionLabels[i%trace.regionLabels.length]||'multimodal_association';
        const local=corticalPostWeight.get(trace.corticalNeuronIds[i])||0;
        regionActivations[region]=Math.max(regionActivations[region]||0,clamp(score*local/1.5));
      }
      const activeRegions=Object.values(regionActivations).filter(v=>v>.12).length;
      reconstructed.push({
        conceptId,
        activation:clamp(score),
        hippocampalCompletion:clamp(this.assemblies.get(conceptId)?.completionStrength??0),
        consolidationStrength:trace.consolidationStrength,
        corticalCoverage:trace.regionLabels.length?activeRegions/trace.regionLabels.length:0,
        regionActivations,
      });
    }
    return reconstructed;
  }

  advance(dtMs:number,sleeping=false){
    if(dtMs<0||!Number.isFinite(dtMs))throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=dtMs;
    if(sleeping)this.sleepTimeMs+=dtMs; else this.wakeTimeMs+=dtMs;
    const rate=sleeping?.00001:.00003;
    const replayGain=sleeping?.00008:.00002;
    if(dtMs>0){
      this.consolidationEvents+=1;
      if(sleeping)this.replayEvents+=Math.max(1,Math.floor(dtMs/100));
    }
    for(const [id,a] of this.assemblies)this.assemblies.set(id,{...a,completionStrength:clamp(a.completionStrength-rate*dtMs*(1-a.separationScore))});
    for(const [id,t] of this.distributedEngrams){
      const replayCount=sleeping?Math.max(1,Math.floor(dtMs/100)):0;
      const consolidation=clamp(t.consolidationStrength+replayGain*dtMs*(.5+.5*t.stability));
      const stability=clamp(t.stability+.00002*dtMs*(sleeping?.75:.25)*(1-t.stability));
      const passiveDecay=sleeping?0:.000004*dtMs*(1-t.stability);
      const adjustedConsolidation=clamp(consolidation-passiveDecay);
      const adjustedStability=clamp(stability-(sleeping?0:.0000015*dtMs*(1-t.stability)));
      if(!sleeping && adjustedConsolidation<.08 && adjustedStability<.12){this.forgottenWeakEngrams+=1; continue;}
      this.distributedEngrams.set(id,{...t,consolidationStrength:adjustedConsolidation,stability:adjustedStability,replayCount:t.replayCount+replayCount,lastReplayMs:sleeping&&replayCount>0?this.timeMs:t.lastReplayMs});
      this.reinforceCorticalTrace(t,adjustedConsolidation,sleeping);
      this.reinforceCorticalTrace(t,consolidation,sleeping);
    }
    this.homeostaticScale();
    const weights=[...this.synapses.values()].map(s=>s.weight);
    const mean=weights.length ? weights.reduce((a,b)=>a+b,0)/weights.length : 0;
    const factor=mean>1.05 ? 0.985 : mean<0.25 ? 1.015 : 1;
    for(const [id,s] of this.synapses){
      const decay=sleeping?0:.0000025*dtMs*(1-s.eligibility);
      const weight=clamp(s.weight*factor-decay,.03,2.5);
      if(!sleeping && weight<=.031 && s.eligibility<.08){this.synapses.delete(id);this.forgottenWeakSynapses+=1;continue;}
      this.synapses.set(id,{...s,weight,homeostaticScale:clamp(s.homeostaticScale*(0.995+0.005/factor),.75,1.35)});
    }
  }

  getState():HippocampalPlasticityState{
    return{
      timeMs:this.timeMs,
      nextDG:this.nextDG,
      assemblies:[...this.assemblies.values()].map(a=>({...a,ca3Neurons:[...a.ca3Neurons],pattern:[...a.pattern]})),
      synapses:[...this.synapses.values()].map(s=>({...s})),
      distributedEngrams:[...this.distributedEngrams.values()].map(t=>({...t,corticalNeuronIds:[...t.corticalNeuronIds],hippocampalNeuronIds:[...t.hippocampalNeuronIds],regionLabels:[...t.regionLabels]})),
      systemsConsolidation:this.getSystemsConsolidationState(),
    };
  }

  importState(state:Partial<HippocampalPlasticityState>):void{
    this.reset();
    this.timeMs=Number.isFinite(state.timeMs)?Number(state.timeMs):0;
    this.nextDG=Number.isFinite(state.nextDG)?Math.max(1,Number(state.nextDG)):1;
    const systems=state.systemsConsolidation;
    this.sleepTimeMs=Number(systems?.sleepTimeMs)||0;
    this.wakeTimeMs=Number(systems?.wakeTimeMs)||0;
    this.replayEvents=Number(systems?.replayEvents)||0;
    this.consolidationEvents=Number(systems?.consolidationEvents)||0;
    this.forgottenWeakSynapses=Number(systems?.forgottenWeakSynapses)||0;
    this.forgottenWeakEngrams=Number(systems?.forgottenWeakEngrams)||0;
    for(const a of state.assemblies||[])this.assemblies.set(a.conceptId,{...a,ca3Neurons:[...a.ca3Neurons],pattern:[...a.pattern]});
    for(const s of state.synapses||[])this.synapses.set(s.id,{...s});
    for(const t of state.distributedEngrams||[])this.distributedEngrams.set(t.conceptId,{...t,corticalNeuronIds:[...t.corticalNeuronIds],hippocampalNeuronIds:[...t.hippocampalNeuronIds],regionLabels:[...t.regionLabels]});
  }

  getSystemsConsolidationState():SystemsConsolidationState{
    const traces=[...this.distributedEngrams.values()];
    return {
      sleepTimeMs:this.sleepTimeMs,
      wakeTimeMs:this.wakeTimeMs,
      replayEvents:this.replayEvents,
      consolidationEvents:this.consolidationEvents,
      forgottenWeakSynapses:this.forgottenWeakSynapses,
      forgottenWeakEngrams:this.forgottenWeakEngrams,
      meanConsolidation:traces.length?traces.reduce((s,t)=>s+t.consolidationStrength,0)/traces.length:0,
      meanStability:traces.length?traces.reduce((s,t)=>s+t.stability,0)/traces.length:0,
    };
  }

  getDistributedEngram(conceptId:string):DistributedEngramTrace|undefined{
    const t=this.distributedEngrams.get(conceptId);
    return t?{...t,corticalNeuronIds:[...t.corticalNeuronIds],hippocampalNeuronIds:[...t.hippocampalNeuronIds],regionLabels:[...t.regionLabels]}:undefined;
  }

  reset(){this.assemblies.clear();this.synapses.clear();this.distributedEngrams.clear();this.timeMs=0;this.nextDG=1;this.sleepTimeMs=0;this.wakeTimeMs=0;this.replayEvents=0;this.consolidationEvents=0;this.forgottenWeakSynapses=0;this.forgottenWeakEngrams=0}

  private createDistributedEngram(a:HippocampalAssembly,novelty:number){
    const seed=hash32(a.conceptId);
    const regions=['temporal_association','parietal_association','prefrontal_association','multimodal_association'];
    const corticalNeuronIds=regions.flatMap((region,r)=>Array.from({length:3},(_,i)=>'CTX_ENGRAM_'+region+'_'+((seed+r*0x9e3779b9+i*0x85ebca6b)>>>0).toString(16)));
    const trace:DistributedEngramTrace={conceptId:a.conceptId,corticalNeuronIds,hippocampalNeuronIds:[...a.ca3Neurons],regionLabels:regions,consolidationStrength:clamp(.18+.34*novelty+.18*a.separationScore),stability:.25,exposureCount:1,replayCount:0,lastReplayMs:this.timeMs};
    this.distributedEngrams.set(a.conceptId,trace);
    this.reinforceCorticalTrace(trace,trace.consolidationStrength,false);
  }

  private updateDistributedEngram(a:HippocampalAssembly,novelty:number){
    const current=this.distributedEngrams.get(a.conceptId);
    if(!current){this.createDistributedEngram(a,novelty);return}
    const next={...current,consolidationStrength:clamp(current.consolidationStrength+.055*(.5+novelty)+.025*a.separationScore),stability:clamp(current.stability+.035*(1-current.stability)),exposureCount:current.exposureCount+1};
    this.distributedEngrams.set(a.conceptId,next);
    this.reinforceCorticalTrace(next,next.consolidationStrength,false);
  }

  private reinforceCorticalTrace(trace:DistributedEngramTrace,consolidation:number,sleeping:boolean){
    const ca3=trace.hippocampalNeuronIds;
    const cortical=trace.corticalNeuronIds;
    for(let i=0;i<ca3.length;i++){
      for(let j=i%3;j<cortical.length;j+=3){
        const key=ca3[i]+'->'+cortical[j];
        const old=this.synapses.get(key);
        const coincidence=clamp(.45+.45*consolidation+(sleeping?.08:0));
        const ltp=clamp((coincidence-.55)/.45);
        const weight=clamp((old?.weight??.32)+.035*ltp,.03,2.5);
        this.synapses.set(key,{id:key,pre:ca3[i],post:cortical[j],weight,calcium:coincidence,ltp,ltd:0,eligibility:clamp((old?.eligibility??0)*.8+coincidence*.2),homeostaticScale:old?.homeostaticScale??1,lastUpdateMs:this.timeMs});
      }
    }
  }

  private homeostaticScale(){
    for(const [id,a] of this.assemblies){
      const desired=this.targetRate;
      const current=clamp(a.completionStrength);
      const correction=(desired-current)*.015;
      this.assemblies.set(id,{...a,completionStrength:clamp(a.completionStrength+correction)});
    }
  }
}