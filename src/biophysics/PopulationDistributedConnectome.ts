/** @license SPDX-License-Identifier: Apache-2.0
 * P4 — population-level distributed connectome.
 *
 * Directed population graph layered above the regional connectome. Each edge
 * carries weight, delay, excitation/inhibition sign and a plasticity trace.
 */
export type PopulationId =
  | 'V1'|'A1'|'S1'|'M1'|'PFC'|'Parietal'|'Temporal'|'Insula'|'Cingulate'
  | 'Thalamus'|'Hippocampus'|'Amygdala'|'BasalGanglia'|'Cerebellum'
  | 'Brainstem'|'Hypothalamus'|'SpinalCord';

export interface PopulationNodeState {
  id: PopulationId;
  activity: number;
  inputDrive: number;
  outputDrive: number;
  metabolicLoad: number;
  plasticityTrace: number;
}

export interface PopulationProjectionState {
  id: string;
  source: PopulationId;
  target: PopulationId;
  weight: number;
  delayMs: number;
  sign: 1|-1;
  delayedSignal: number;
  excitation: number;
  inhibition: number;
  plasticityTrace: number;
}

export interface PopulationConnectomeState {
  timeMs: number;
  nodes: Record<PopulationId, PopulationNodeState>;
  projections: Record<string, PopulationProjectionState>;
  corticalFlow: number;
  thalamocorticalFlow: number;
  limbicFlow: number;
  motorFlow: number;
  brainstemFlow: number;
  sensorimotorClosure: number;
  populationIntegration: number;
  structuralPlasticity: number;
}

const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const smooth=(x:number,t:number,dt:number,tau:number)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
const IDS:PopulationId[]=['V1','A1','S1','M1','PFC','Parietal','Temporal','Insula','Cingulate','Thalamus','Hippocampus','Amygdala','BasalGanglia','Cerebellum','Brainstem','Hypothalamus','SpinalCord'];
const E:(PopulationId|PopulationId[]|number)[][]=[
 ['V1','Parietal',.62],['V1','Temporal',.45],['A1','Temporal',.64],['A1','Parietal',.42],
 ['S1','Parietal',.62],['S1','Insula',.45],['Parietal','PFC',.58],['Temporal','PFC',.50],
 ['PFC','Parietal',.48],['PFC','Cingulate',.42],['Insula','Cingulate',.46],['Cingulate','PFC',.52],
 ['M1','SpinalCord',.72],['SpinalCord','S1',.55],['SpinalCord','M1',.35],
 ['Thalamus','V1',.78],['Thalamus','A1',.78],['Thalamus','S1',.76],['Thalamus','PFC',.35],
 ['V1','Thalamus',.58],['A1','Thalamus',.58],['S1','Thalamus',.56],['PFC','Thalamus',.42],
 ['PFC','Hippocampus',.55],['Hippocampus','PFC',.60],['Temporal','Hippocampus',.58],['Hippocampus','Temporal',.48],
 ['Amygdala','Insula',.48],['Amygdala','PFC',.42],['PFC','Amygdala',.36],['Hippocampus','Amygdala',.34],
 ['PFC','BasalGanglia',.62],['Parietal','BasalGanglia',.38],['BasalGanglia','Thalamus',.68],['BasalGanglia','M1',.45],
 ['PFC','Cerebellum',.34],['M1','Cerebellum',.48],['Cerebellum','Thalamus',.48],['Cerebellum','M1',.38],
 ['Brainstem','Thalamus',.58],['Brainstem','PFC',.34],['Thalamus','Brainstem',.32],
 ['Hypothalamus','Brainstem',.62],['Brainstem','Hypothalamus',.30],['Amygdala','Hypothalamus',.55],
 ['Brainstem','SpinalCord',.52],['SpinalCord','Brainstem',.40],['Cerebellum','Brainstem',.30],
 ['Insula','Hypothalamus',.32],['Cingulate','Hypothalamus',.35],
];
const INHIBITORY=new Set(['Amygdala->PFC','BasalGanglia->M1']);
export class PopulationDistributedConnectome {
 private timeMs=0;
 private readonly nodes:Record<PopulationId,PopulationNodeState>={} as Record<PopulationId,PopulationNodeState>;
 private readonly projections:Record<string,PopulationProjectionState>={};
 constructor(){
  for(const id of IDS)this.nodes[id]={id,activity:0,inputDrive:0,outputDrive:0,metabolicLoad:0,plasticityTrace:0};
  for(const row of E){
   const source=row[0] as PopulationId,target=row[1] as PopulationId,weight=row[2] as number;
   const id=String(source)+'->'+String(target)+'#'+Object.keys(this.projections).length;
   this.projections[id]={id,source,target,weight,delayMs:source===target?3:Math.max(5,Math.min(25,8+weight*10)),sign:INHIBITORY.has(String(source)+'->'+String(target))?-1:1,delayedSignal:0,excitation:0,inhibition:0,plasticityTrace:0};
  }
 }
 public step(dtMs:number,inputs:Partial<Record<PopulationId,number>>,neuromodulatoryGain=1,developmentalPlasticity=.5):PopulationConnectomeState{
  if(!Number.isFinite(dtMs)||dtMs<0)throw new Error('dtMs must be finite and non-negative');this.timeMs+=dtMs;
  const incoming:Record<PopulationId,number>={} as Record<PopulationId,number>;for(const id of IDS)incoming[id]=0;
  for(const p of Object.values(this.projections)){
   const src=this.nodes[p.source], tgt=this.nodes[p.target];
   const signal=c(src.activity*p.weight);
   const delayed=smooth(p.delayedSignal,signal,dtMs,Math.max(3,p.delayMs));
   p.delayedSignal=delayed;
   const signed=p.sign*delayed;
   incoming[p.target]=c(incoming[p.target]+signed);
   p.excitation=p.sign>0?delayed:0;p.inhibition=p.sign<0?delayed:0;
   p.plasticityTrace=s(.96*p.plasticityTrace,.96*p.plasticityTrace+.04*Math.abs(src.activity-tgt.activity)*developmentalPlasticity,dtMs,1);
   p.weight=c(p.weight+.0015*neuromodulatoryGain*developmentalPlasticity*src.activity*(tgt.activity-.5),.05,1.5);
  }
  for(const id of IDS){
   const n=this.nodes[id], external=c(inputs[id]??0);
   const net=c(.68*external+.32*incoming[id]);
   n.inputDrive=external;n.outputDrive=net;n.activity=smooth(n.activity,net,dtMs,20);
   n.metabolicLoad=c(.12+.88*n.activity);n.plasticityTrace=smooth(n.plasticityTrace,c(n.activity*developmentalPlasticity*neuromodulatoryGain/2),dtMs,100);
  }
  const mean=(ids:PopulationId[])=>ids.reduce((z,id)=>z+this.nodes[id].activity,0)/ids.length;
  const corticalFlow=mean(['V1','A1','S1','M1','PFC','Parietal','Temporal','Insula','Cingulate']);
  const thalamocorticalFlow=mean(['Thalamus','V1','A1','S1','PFC']);
  const limbicFlow=mean(['Hippocampus','Amygdala','Insula','Cingulate']);
  const motorFlow=mean(['M1','BasalGanglia','Cerebellum','SpinalCord']);
  const brainstemFlow=mean(['Brainstem','Hypothalamus','Thalamus']);
  const closure=c(.28*corticalFlow+.20*thalamocorticalFlow+.17*limbicFlow+.20*motorFlow+.15*brainstemFlow);
  const structuralPlasticity=c(Object.values(this.projections).reduce((z,p)=>z+p.plasticityTrace,0)/Object.keys(this.projections).length);
  return{timeMs:this.timeMs,nodes:Object.fromEntries(IDS.map(id=>[id,{...this.nodes[id]}])) as Record<PopulationId,PopulationNodeState>,projections:Object.fromEntries(Object.entries(this.projections).map(([id,p])=>[id,{...p}])),corticalFlow,thalamocorticalFlow,limbicFlow,motorFlow,brainstemFlow,sensorimotorClosure:closure,populationIntegration:c(.25*corticalFlow+.20*thalamocorticalFlow+.15*limbicFlow+.20*motorFlow+.10*brainstemFlow+.10*structuralPlasticity),structuralPlasticity};
 }
 public getState():PopulationConnectomeState{return this.step(0,{},1,0);}
 public reset():void{this.timeMs=0;for(const id of IDS){const n=this.nodes[id];n.activity=0;n.inputDrive=0;n.outputDrive=0;n.metabolicLoad=0;n.plasticityTrace=0;}for(const p of Object.values(this.projections)){p.delayedSignal=0;p.excitation=0;p.inhibition=0;p.plasticityTrace=0;}}
}