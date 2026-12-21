/** @license SPDX-License-Identifier: Apache-2.0
 * P0 — distributed recurrent connectome architecture.
 *
 * এটি human-scale node count নয়; বরং region/population graph-এর authoritative
 * substrate। একই state representation পরবর্তীতে আরও population-এ expand করা যায়।
 */
import {PhysicalSignalDelay} from './PhysicalSignalDelay';
import {validateElapsedMs} from './elapsedTime';
import {checkpointTree,checkpointRange} from './checkpointValidation';

export interface ConnectomeRegionState {
  id: string;
  activity: number;
  inputDrive: number;
  outputDrive: number;
  metabolicSupport: number;
}

export interface ConnectomeProjectionState {
  id: string;
  source: string;
  target: string;
  weight: number;
  delayMs: number;
  excitation: number;
  inhibition: number;
  plasticityTrace: number;
}

export interface DistributedConnectomeArchitectureState {
  timeMs: number;
  regions: Record<string, ConnectomeRegionState>;
  projections: Record<string, ConnectomeProjectionState>;
  recurrentExcitation: number;
  recurrentInhibition: number;
  networkIntegration: number;
  longRangeRecurrence: number;
  causalClosure: number;
}

const c = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : 0));
const smooth = (x: number, t: number, dt: number, tau = 35) => x + (t - x) * (1 - Math.exp(-Math.max(0, dt) / tau));

export class DistributedConnectomeArchitecture {
  private timeMs = 0;
  private readonly regions = new Map<string, ConnectomeRegionState>();
  private readonly projections = new Map<string, ConnectomeProjectionState>();

  private readonly histories=new Map<string,PhysicalSignalDelay>();
  private readonly initialWeights=new Map<string,number>();
  private metrics={recurrentExcitation:0,recurrentInhibition:0,networkIntegration:0,longRangeRecurrence:0,causalClosure:0};

  constructor() {
    const ids = ['Cortex', 'Thalamus', 'Hippocampus', 'BasalGanglia', 'Cerebellum', 'Brainstem', 'Hypothalamus', 'Amygdala'];
    for (const id of ids) this.regions.set(id, { id, activity: 0, inputDrive: 0, outputDrive: 0, metabolicSupport: 1 });

    const links: Array<[string, string, number, number]> = [
      ['Cortex', 'Thalamus', 0.62, 6], ['Thalamus', 'Cortex', 0.78, 5],
      ['Cortex', 'Hippocampus', 0.52, 18], ['Hippocampus', 'Cortex', 0.48, 20],
      ['Cortex', 'BasalGanglia', 0.58, 10], ['BasalGanglia', 'Thalamus', 0.65, 8],
      ['Cortex', 'Cerebellum', 0.40, 14], ['Cerebellum', 'Thalamus', 0.46, 12],
      ['Brainstem', 'Thalamus', 0.55, 8], ['Thalamus', 'Brainstem', 0.30, 10],
      ['Hypothalamus', 'Brainstem', 0.58, 12], ['Brainstem', 'Cortex', 0.44, 15],
      ['Amygdala', 'Hypothalamus', 0.52, 12], ['Cortex', 'Amygdala', 0.38, 16],
      ['Hippocampus', 'Amygdala', 0.32, 20], ['Amygdala', 'Cortex', 0.40, 15],
      ['BasalGanglia', 'Cortex', 0.34, 11], ['Cerebellum', 'Cortex', 0.28, 13],
    ];
    links.forEach(([source, target, weight, delayMs], index) => {
      const id = `${source}->${target}#${index}`;
      this.projections.set(id, { id, source, target, weight, delayMs, excitation: 0, inhibition: 0, plasticityTrace: 0 });
      this.histories.set(id,new PhysicalSignalDelay(delayMs,1.5));this.initialWeights.set(id,weight);
    });
  }

  public step(dtMs:number,regionInputs:Partial<Record<string,number>>,neuromodulatoryGain=1,developmentalPlasticity=.5):DistributedConnectomeArchitectureState {
    validateElapsedMs(dtMs,this.timeMs);
    if(dtMs>100||!regionInputs||typeof regionInputs!=='object'||Array.isArray(regionInputs)||
      Object.entries(regionInputs).some(([id,v])=>!this.regions.has(id)||!Number.isFinite(v))||
      !Number.isFinite(neuromodulatoryGain)||neuromodulatoryGain<0||neuromodulatoryGain>10||
      !Number.isFinite(developmentalPlasticity)||developmentalPlasticity<0||developmentalPlasticity>1)
      throw new Error('Invalid bounded regional frame');
    if(dtMs===0)return this.getState();
    if(this.timeMs+dtMs===this.timeMs)throw new Error('Unrepresentable regional frame');
    const count=Math.ceil(dtMs/.1),h=dtMs/count;
    if(this.timeMs+h===this.timeMs)throw new Error('Unrepresentable regional integration interval');
    for(const line of this.histories.values())line.assertCapacity(count);
    // <=0.1 ms integration is engineering resolution, not anatomical calibration.
    for(let step=0;step<count;step++){
      const incoming=new Map([...this.regions.keys()].map(id=>[id,0]));
      for(const p of this.projections.values()){
        const source=this.regions.get(p.source)!,target=this.regions.get(p.target)!;
        const line=this.histories.get(p.id)!;
        const signal=line.sampleAt(this.timeMs);
        incoming.set(p.target,incoming.get(p.target)!+signal);
        p.excitation=c(signal);p.inhibition=0;
        line.append(h,source.activity*p.weight);
        const error=Math.abs(target.activity-source.activity)*developmentalPlasticity;
        // Preserve the old reference update at 0.1ms, not once per API call.
        p.plasticityTrace=c(p.plasticityTrace+(error-p.plasticityTrace)*(-Math.expm1(Math.log(.96)*h/.1)));
        p.weight=c(p.weight+.002*(h/.1)*neuromodulatoryGain*developmentalPlasticity*source.activity*(target.activity-.5),.05,1.5);
      }
      for(const region of this.regions.values()){
        const external=c(regionInputs[region.id]??0),net=c(.72*external+.28*incoming.get(region.id)!);
        region.inputDrive=external;region.outputDrive=net;
        region.activity=smooth(region.activity,net,h);
        region.metabolicSupport=c(1-.15*Math.max(0,region.activity-.85));
      }
      this.timeMs+=h;
    }
    const values=[...this.regions.values()].map(r=>r.activity),mean=values.reduce((a,b)=>a+b,0)/values.length;
    const variance=values.reduce((sum,x)=>sum+(x-mean)**2,0)/values.length;
    const excitation=c([...this.projections.values()].reduce((s,p)=>s+p.excitation,0)/this.projections.size);
    const inhibition=0;
    const integration=c(.35*(1-Math.min(1,Math.sqrt(variance)*2))+.30*mean+.20*(1-Math.abs(excitation-inhibition))+.15*c(neuromodulatoryGain/2));
    const recurrence=c(.50*integration+.30*excitation+.20*(1-Math.min(1,Math.sqrt(variance)*2)));
    this.metrics={recurrentExcitation:excitation,recurrentInhibition:inhibition,networkIntegration:integration,longRangeRecurrence:recurrence,causalClosure:c(.55*recurrence+.25*integration+.20*(1-Math.abs(excitation-inhibition)))};
    return this.getState();
  }

  public getState():DistributedConnectomeArchitectureState{
    return {timeMs:this.timeMs,regions:Object.fromEntries([...this.regions].map(([id,r])=>[id,{...r}])),
      projections:Object.fromEntries([...this.projections].map(([id,p])=>[id,{...p}])),...this.metrics};
  }
  public exportCheckpoint(){
    return {schema:'oi.regional-connectome.v1' as const,state:this.getState(),
      histories:[...this.histories].map(([id,line])=>({id,checkpoint:line.exportCheckpoint()}))};
  }
  public validateCheckpoint(input:unknown):ReturnType<DistributedConnectomeArchitecture['exportCheckpoint']>{
    const cp=input as ReturnType<DistributedConnectomeArchitecture['exportCheckpoint']>;
    if(!cp||Object.keys(cp).sort().join()!=='histories,schema,state'||cp.schema!=='oi.regional-connectome.v1'||!Array.isArray(cp.histories)||cp.histories.length!==this.histories.size)throw new Error('Invalid regional checkpoint');
    const state=checkpointTree(cp.state,this.getState());checkpointRange([state.timeMs]);
    for(const r of Object.values(state.regions))checkpointRange([r.activity,r.inputDrive,r.outputDrive,r.metabolicSupport],0,1);
    for(const p of Object.values(state.projections)){
      const expected=this.projections.get(p.id)!;
      if(p.delayMs!==expected.delayMs)throw new Error('Regional delay mismatch');
      checkpointRange([p.weight],.05,1.5);checkpointRange([p.excitation,p.inhibition,p.plasticityTrace],0,1);
    }
    checkpointRange([state.recurrentExcitation,state.recurrentInhibition,state.networkIntegration,state.longRangeRecurrence,state.causalClosure],0,1);
    const ids=[...this.histories.keys()];
    // Array.map skips holes. A sparse late history used to survive validation
    // and throw only after region/projection state had already been replaced.
    const histories=Array.from(cp.histories,(entry,i)=>{
      if(!entry||Object.keys(entry).sort().join()!=='checkpoint,id'||entry.id!==ids[i])throw new Error('Regional delay ownership mismatch');
      const checkpoint=this.histories.get(entry.id)!.validateCheckpoint(entry.checkpoint);
      if(checkpoint.timeMs!==state.timeMs)throw new Error('Regional history clock mismatch');
      return {id:entry.id,checkpoint};
    });
    return {schema:cp.schema,state,histories};
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);
    for(const [id,r] of Object.entries(cp.state.regions))Object.assign(this.regions.get(id)!,r);
    for(const [id,p] of Object.entries(cp.state.projections))Object.assign(this.projections.get(id)!,p);
    for(const h of cp.histories)this.histories.get(h.id)!.importCheckpoint(h.checkpoint);
    this.timeMs=cp.state.timeMs;
    const {timeMs,regions,projections,...metrics}=cp.state;this.metrics=metrics;
  }
  public reset():void{
    this.timeMs=0;
    for(const r of this.regions.values())Object.assign(r,{activity:0,inputDrive:0,outputDrive:0,metabolicSupport:1});
    for(const p of this.projections.values())Object.assign(p,{weight:this.initialWeights.get(p.id)!,excitation:0,inhibition:0,plasticityTrace:0});
    for(const h of this.histories.values())h.reset();
    this.metrics={recurrentExcitation:0,recurrentInhibition:0,networkIntegration:0,longRangeRecurrence:0,causalClosure:0};
  }
}
