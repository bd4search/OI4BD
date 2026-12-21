import { CellMembrane, type MembraneState } from './CellMembrane';
import {checkpointTree, checkpointRange, compatibleConfig} from './checkpointValidation';

export interface NeuronPopulationCellState {
  id:string;
  membrane:MembraneState;
  spike:boolean;
  excitatory:boolean;
  activity:number;
}

export interface NeuronPopulationState {
  timeMs:number;
  cellCount:number;
  activeCellCount:number;
  meanMembranePotentialMv:number;
  meanAtpPercentage:number;
  populationActivity:number;
  spikeFraction:number;
  excitationInhibitionBalance:number;
  cells:Record<string,NeuronPopulationCellState>;
}

export interface NeuronPopulationInput {
  dtMs:number;
  excitatoryDrive:number;
  inhibitoryDrive:number;
  metabolicSupport:number;
}

class NeuronPopulationCell {
  public readonly membrane:CellMembrane;
  public readonly excitatory:boolean;
  private readonly id:string;
  private activity=0;

  constructor(id:string,excitatory:boolean){
    this.id=id;
    this.excitatory=excitatory;
    this.membrane=new CellMembrane({activeChannelsEnabled:true});
  }

  step(dtMs:number,drive:number,support:number):NeuronPopulationCellState{
    const boundedDrive=Math.max(-2,Math.min(2,drive));
    const current=boundedDrive*(this.excitatory?1:0.85);
    this.membrane.injectCurrent(current);
    const result=this.membrane.step(dtMs);
    const spike=result.isSpiking;
    const target=spike?1:Math.max(0,Math.min(1,(result.membranePotential+70)/70));
    const alpha=1-Math.exp(-Math.max(0,dtMs)/20);
    this.activity+=alpha*(target*(this.excitatory?1:0)+(1-target)*(this.excitatory?0:0.25)-this.activity);
    this.activity=Math.max(0,Math.min(1,this.activity));
    if(support<0.5)this.membrane.setActiveChannels(true);
    return {id:this.id,membrane:this.membrane.getState(),spike,excitatory:this.excitatory,activity:this.activity};
  }

  exportCheckpoint(){return {identity:{id:this.id,excitatory:this.excitatory},activity:this.activity,
    membrane:this.membrane.exportCheckpoint()};}
  validateCheckpoint(input:unknown):ReturnType<NeuronPopulationCell['exportCheckpoint']>{
    const raw=input as ReturnType<NeuronPopulationCell['exportCheckpoint']>;
    const cp=checkpointTree(raw,{...this.exportCheckpoint(),membrane:this.membrane.validateCheckpoint(raw?.membrane)});
    compatibleConfig(cp.identity,{id:this.id,excitatory:this.excitatory});checkpointRange([cp.activity],0,1);return cp;
  }
  importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);this.membrane.importCheckpoint(cp.membrane);this.activity=cp.activity;
  }
  reset():void{this.membrane.reset();this.activity=0;}
}

export class NeuronPopulationEngine {
  private readonly cells=new Map<string,NeuronPopulationCell>();
  private timeMs=0;

  constructor(excitatoryCount=12,inhibitoryCount=4){
    for(let i=0;i<excitatoryCount;i++)this.cells.set(`E${i}`,new NeuronPopulationCell(`E${i}`,true));
    for(let i=0;i<inhibitoryCount;i++)this.cells.set(`I${i}`,new NeuronPopulationCell(`I${i}`,false));
  }

  public step(input:NeuronPopulationInput):NeuronPopulationState{
    if(!Number.isFinite(input.dtMs)||input.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=input.dtMs;
    let vSum=0,atpSum=0,activitySum=0,spikes=0,exc=0,inh=0;
    const cells:Record<string,NeuronPopulationCellState>={};
    const support=Math.max(0,Math.min(1,input.metabolicSupport));
    this.cells.forEach((cell,id)=>{
      const drive=cell.excitatory
        ? input.excitatoryDrive-input.inhibitoryDrive
        : input.inhibitoryDrive-input.excitatoryDrive*0.35;
      const state=cell.step(input.dtMs,drive,support);
      cells[id]=state;
      vSum+=state.membrane.membranePotentialMv;
      atpSum+=Math.max(0,Math.min(100,state.membrane.mitochondria.atpPercentage));
      activitySum+=state.activity;
      if(state.spike)spikes++;
      if(state.excitatory)exc+=state.activity;else inh+=state.activity;
    });
    const n=Math.max(1,this.cells.size);
    return {
      timeMs:this.timeMs,cellCount:this.cells.size,activeCellCount:Object.values(cells).filter(c=>c.activity>0.1).length,
      meanMembranePotentialMv:vSum/n,meanAtpPercentage:atpSum/n,populationActivity:activitySum/n,
      spikeFraction:spikes/n,excitationInhibitionBalance:Math.max(-1,Math.min(1,(exc-inh)/Math.max(1,exc+inh))),cells
    };
  }

  public reset():void{this.timeMs=0;this.cells.forEach(c=>c.reset());}
  public exportCheckpoint(){return {schema:'oi.neuron-population.v1' as const,timeMs:this.timeMs,
    cells:[...this.cells].map(([id,cell])=>({id,checkpoint:cell.exportCheckpoint()}))};}
  public validateCheckpoint(input:unknown):ReturnType<NeuronPopulationEngine['exportCheckpoint']>{
    const raw=input as ReturnType<NeuronPopulationEngine['exportCheckpoint']>;
    if(!raw||!Number.isFinite(raw.timeMs)||raw.timeMs<0||!Array.isArray(raw.cells)||raw.cells.length!==this.cells.size)
      throw new Error('Invalid neuron population clock/cell count');
    const cells=[...this.cells].map(([id,cell],i)=>{
      if(raw.cells[i]?.id!==id)throw new Error('Neuron population cell identity/order mismatch');
      const checkpoint=cell.validateCheckpoint(raw.cells[i].checkpoint);
      if(Math.abs(checkpoint.membrane.runtime.timeMs-raw.timeMs)>1e-6)throw new Error('Neuron population membrane clock mismatch');
      return {id,checkpoint};
    });
    return checkpointTree(raw,{...this.exportCheckpoint(),cells});
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);
    for(const row of cp.cells)this.cells.get(row.id)!.importCheckpoint(row.checkpoint);
    this.timeMs=cp.timeMs;
  }
  public getCellCount():number{return this.cells.size;}
}
