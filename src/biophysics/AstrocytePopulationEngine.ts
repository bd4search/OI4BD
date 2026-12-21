import { Astrocyte, type AstrocyteState } from './Astrocyte';

export interface AstrocytePopulationState {
  timeMs:number;
  cellCount:number;
  meanExtracellularKMm:number;
  meanGlutamateAbsorbed:number;
  totalPotassiumBuffered:number;
  totalLactateDelivered:number;
  metabolicSupport:number;
  cells:Record<string,AstrocyteState>;
}

export interface AstrocytePopulationInput {
  dtMs:number;
  neuronalActivity:number;
  glutamateLoad:number;
  metabolicDemand:number;
}

import {checkpointTree} from './checkpointValidation';
export class AstrocytePopulationEngine {
  private readonly cells=new Map<string,Astrocyte>();
  private timeMs=0;

  constructor(cellCount=6){
    for(let i=0;i<cellCount;i++)this.cells.set(`A${i}`,new Astrocyte());
  }

  public step(input:AstrocytePopulationInput):AstrocytePopulationState{
    if(!Number.isFinite(input.dtMs)||input.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=input.dtMs;
    const activity=Math.max(0,Math.min(1,input.neuronalActivity));
    const glutamate=Math.max(0,input.glutamateLoad);
    let k=0,g=0,buffered=0,lactate=0,currentUptake=0;
    const cells:Record<string,AstrocyteState>={};
    this.cells.forEach((cell,id)=>{
      if(activity>0.35)cell.accumulateExtracellularPotassium(activity*0.08);
      cell.bufferPotassium(input.dtMs);
      currentUptake+=cell.absorbSynapticGlutamate(glutamate/Math.max(1,this.cells.size),input.dtMs);
      // Glutamine conversion is not lactate transfer. This population owns no
      // neuronal recipient; only actual molecule transfers may enter the counter.
      cell.convertGlutamine(input.dtMs);
      const state=cell.getState();
      cells[id]=state;k+=state.extracellularKMm;g+=state.totalGlutamateAbsorbed;
      buffered+=state.totalPotassiumBuffered;
      lactate+=state.totalLactateDelivered;
    });
    const n=Math.max(1,this.cells.size);
    const kHomeostasis=Math.max(0,1-Math.min(1,Math.abs(k/n-3.5)/3.5));
    const uptakePerMs=input.dtMs>0?currentUptake/input.dtMs:0;
    const support=Math.max(0,Math.min(1,0.65*kHomeostasis+0.35*Math.min(1,uptakePerMs/(n*0.5+1e-6))));
    return {timeMs:this.timeMs,cellCount:this.cells.size,meanExtracellularKMm:k/n,meanGlutamateAbsorbed:g/n,totalPotassiumBuffered:buffered,totalLactateDelivered:lactate,metabolicSupport:support,cells};
  }

  public reset():void{this.timeMs=0;this.cells.forEach(c=>c.reset());}
  public exportCheckpoint(){return {schema:'oi.astrocyte-population.v1' as const,timeMs:this.timeMs,
    cells:[...this.cells].map(([id,cell])=>({id,checkpoint:cell.exportCheckpoint()}))};}
  public validateCheckpoint(input:unknown):ReturnType<AstrocytePopulationEngine['exportCheckpoint']>{
    const raw=input as ReturnType<AstrocytePopulationEngine['exportCheckpoint']>;
    if(!raw||!Number.isFinite(raw.timeMs)||raw.timeMs<0||!Array.isArray(raw.cells)||raw.cells.length!==this.cells.size)
      throw new Error('Invalid population clock/cell count');
    const cells=[...this.cells].map(([id,cell],i)=>{
      if(raw.cells[i]?.id!==id)throw new Error('Population cell identity/order mismatch');
      return {id,checkpoint:cell.validateCheckpoint(raw.cells[i].checkpoint)};
    });
    return checkpointTree(raw,{...this.exportCheckpoint(),cells});
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);
    for(const row of cp.cells)this.cells.get(row.id)!.importCheckpoint(row.checkpoint);
    this.timeMs=cp.timeMs;
  }
}
