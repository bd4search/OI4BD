import type { DistributedConnectomeState } from './DistributedConnectomeEngine';

export interface EngramElementState {
  edgeId:string;
  allocation:number;
  synapticTrace:number;
  structuralStability:number;
  biochemicalPersistence:number;
  lastActivationMs:number;
}
export interface DistributedEngramState {
  timeMs:number;
  activeElements:number;
  allocationStrength:number;
  meanSynapticTrace:number;
  structuralStability:number;
  biochemicalPersistence:number;
  distributedRecallPriming:number;
  engramCoherence:number;
  engramLoad:number;
  elements:Record<string,EngramElementState>;
}
export interface DistributedEngramInput {
  dtMs:number;
  connectome:DistributedConnectomeState;
  learningDrive:number;
  sleepConsolidation:number;
  retrievalCue?:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class DistributedEngramEngine {
  private readonly elements=new Map<string,EngramElementState>();
  private timeMs=0;

  public step(i:DistributedEngramInput):DistributedEngramState{
    if(!Number.isFinite(i.dtMs)||i.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=i.dtMs;
    const learning=c(i.learningDrive),sleep=c(i.sleepConsolidation),cue=c(i.retrievalCue??0);
    for(const edge of Object.values(i.connectome.edges)){
      const activity=c(Math.abs(edge.synapse.synapticCurrentNa)/2);
      const plasticity=c(edge.synapse.synapticStateMemory.memoryPersistence);
      const candidate=c(0.45*activity+0.35*plasticity+0.20*c(edge.weight/1.5));
      let e=this.elements.get(edge.id);
      if(!e)e={edgeId:edge.id,allocation:0,synapticTrace:0,structuralStability:0,biochemicalPersistence:0,lastActivationMs:this.timeMs};
      const target=c(candidate*learning);
      const alpha=1-Math.exp(-Math.max(0,i.dtMs)/120);
      e.allocation=c(e.allocation+alpha*(target-e.allocation));
      e.synapticTrace=c(e.synapticTrace+alpha*(candidate-e.synapticTrace));
      e.structuralStability=c(0.60*e.structuralStability+0.40*c(edge.synapse.synapticStateMemory.structuralStability));
      e.biochemicalPersistence=c(0.65*e.biochemicalPersistence+0.35*c(edge.synapse.synapticStateMemory.biochemicalTrace));
      if(candidate>0.25)e.lastActivationMs=this.timeMs;
      this.elements.set(edge.id,e);
    }
    const consolidationRate=1-Math.exp(-Math.max(0,i.dtMs)*(0.0006+0.0024*sleep));
    for(const e of this.elements.values()){
      e.structuralStability=c(e.structuralStability+consolidationRate*(0.5*sleep+0.25*learning-e.structuralStability*0.05));
      e.biochemicalPersistence=c(e.biochemicalPersistence+consolidationRate*(0.6*sleep+0.25*e.synapticTrace-e.biochemicalPersistence*0.08));
      e.allocation=c(e.allocation*(1-0.00003*i.dtMs)+0.00002*i.dtMs*(sleep+cue));
      if(e.allocation<0.000001&&e.synapticTrace<0.000001)this.elements.delete(e.edgeId);
    }
    const vals=[...this.elements.values()];
    const n=Math.max(1,vals.length);
    const active=vals.filter(e=>e.allocation>0.001).length;
    const meanTrace=vals.reduce((s,e)=>s+e.synapticTrace,0)/n;
    const structural=vals.reduce((s,e)=>s+e.structuralStability,0)/n;
    const biochemical=vals.reduce((s,e)=>s+e.biochemicalPersistence,0)/n;
    const allocation=vals.reduce((s,e)=>s+e.allocation,0)/n;
    const recall=c(0.45*meanTrace+0.30*structural+0.15*biochemical+0.10*cue);
    const coherence=c(0.35*allocation+0.25*meanTrace+0.20*structural+0.20*biochemical);
    return {
      timeMs:this.timeMs,activeElements:active,allocationStrength:allocation,
      meanSynapticTrace:meanTrace,structuralStability:structural,
      biochemicalPersistence:biochemical,distributedRecallPriming:recall,
      engramCoherence:coherence,engramLoad:c(vals.length/Math.max(1,i.connectome.edgeCount)),
      elements:Object.fromEntries(vals.map(e=>[e.edgeId,{...e}]))
    };
  }

  public retrieve(cue:number):DistributedEngramState{
    const strength=c(cue);
    for(const e of this.elements.values()){
      e.synapticTrace=c(e.synapticTrace+0.06*strength*(1-e.synapticTrace));
      e.allocation=c(e.allocation+0.03*strength*(1-e.allocation));
      e.lastActivationMs=this.timeMs;
    }
    const vals=[...this.elements.values()],n=Math.max(1,vals.length);
    const mean=vals.reduce((s,e)=>s+e.synapticTrace,0)/n;
    return {
      timeMs:this.timeMs,activeElements:vals.filter(e=>e.allocation>0.2).length,
      allocationStrength:vals.reduce((s,e)=>s+e.allocation,0)/n,
      meanSynapticTrace:mean,structuralStability:vals.reduce((s,e)=>s+e.structuralStability,0)/n,
      biochemicalPersistence:vals.reduce((s,e)=>s+e.biochemicalPersistence,0)/n,
      distributedRecallPriming:c(0.65*mean+0.35*strength),
      engramCoherence:c(mean),engramLoad:vals.length/256,
      elements:Object.fromEntries(vals.map(e=>[e.edgeId,{...e}]))
    };
  }

  public reset():void{this.elements.clear();this.timeMs=0;}
  public getElementCount():number{return this.elements.size;}
}
