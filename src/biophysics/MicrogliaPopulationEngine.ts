import { Microglia, type MicrogliaReport } from './Microglia';

export interface MicrogliaPopulationState {
  timeMs:number;
  cellCount:number;
  activeCellFraction:number;
  totalPrunedSynapses:number;
  totalDebrisCleared:number;
  meanDebrisLevel:number;
  surveillanceIntegrity:number;
  cells:Record<string,MicrogliaReport>;
}

export interface MicrogliaPopulationInput {
  currentTimeMs:number;
  dtMs:number;
  synapticActivity:number;
  debrisLoad:number;
  inflammation:number;
}

import {checkpointTree, compatibleConfig} from './checkpointValidation';
export class MicrogliaPopulationEngine {
  private readonly cells=new Map<string,Microglia>();
  private timeMs=0;
  private readonly synapseIds=new Map<string,string[]>();

  constructor(cellCount=3,synapsesPerCell=4){
    for(let i=0;i<cellCount;i++){
      const id=`M${i}`,cell=new Microglia({silenceThresholdMs:150});
      const ids:string[]=[];
      for(let j=0;j<synapsesPerCell;j++){const sid=`${id}-S${j}`;cell.registerSynapse(sid,0);ids.push(sid);}
      this.cells.set(id,cell);this.synapseIds.set(id,ids);
    }
  }

  public step(input:MicrogliaPopulationInput):MicrogliaPopulationState{
    if(!Number.isFinite(input.dtMs)||input.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=input.dtMs;
    const activity=Math.max(0,Math.min(1,input.synapticActivity));
    const inflammation=Math.max(0,Math.min(1,input.inflammation));
    let active=0,pruned=0,cleared=0,debris=0;
    const cells:Record<string,MicrogliaReport>={};
    this.cells.forEach((cell,id)=>{
      if(activity>0.2){
        for(const sid of this.synapseIds.get(id)??[])cell.recordSynapticActivity(sid,input.currentTimeMs);
      }
      cell.depositDebris(Math.max(0,input.debrisLoad)/Math.max(1,this.cells.size));
      const result=cell.step(input.currentTimeMs,input.dtMs);
      pruned+=result.prunedSynapseIds.length;
      const report=cell.getState();cells[id]=report;
      if(report.state==='Active_Phagocytic'||inflammation>0.5)active++;
      cleared+=report.totalDebrisCleared;debris+=report.currentDebrisLevel;
    });
    const n=Math.max(1,this.cells.size);
    const surveillance=Math.max(0,Math.min(1,0.55*(active/n)+0.45*(1-Math.min(1,debris/n))));
    return {timeMs:this.timeMs,cellCount:this.cells.size,activeCellFraction:active/n,totalPrunedSynapses:pruned,totalDebrisCleared:cleared,meanDebrisLevel:debris/n,surveillanceIntegrity:surveillance,cells};
  }

  public reset():void{this.timeMs=0;this.cells.forEach((cell,id)=>{cell.reset();for(const sid of this.synapseIds.get(id)??[])cell.registerSynapse(sid,0);});}
  public exportCheckpoint(){return {schema:'oi.microglia-population.v1' as const,timeMs:this.timeMs,
    cells:[...this.cells].map(([id,cell])=>({id,checkpoint:cell.exportCheckpoint()})),
    registrations:[...this.synapseIds].map(([id,ids])=>({id,synapseIds:[...ids]}))};}
  public validateCheckpoint(input:unknown):ReturnType<MicrogliaPopulationEngine['exportCheckpoint']>{
    const raw=input as ReturnType<MicrogliaPopulationEngine['exportCheckpoint']>;
    if(!raw||!Number.isFinite(raw.timeMs)||raw.timeMs<0||!Array.isArray(raw.cells)||raw.cells.length!==this.cells.size)
      throw new Error('Invalid population clock/cell count');
    const cells=[...this.cells].map(([id,cell],i)=>{
      if(raw.cells[i]?.id!==id)throw new Error('Population cell identity/order mismatch');
      return {id,checkpoint:cell.validateCheckpoint(raw.cells[i].checkpoint)};
    });
    compatibleConfig(raw.registrations,this.exportCheckpoint().registrations);
    for(const row of cells){
      const expected=this.synapseIds.get(row.id)!;
      if(row.checkpoint.trackedSynapses.length!==expected.length||
        row.checkpoint.trackedSynapses.some((record,i)=>record.id!==expected[i]))
        throw new Error('Microglial population ledger/registration mismatch');
    }
    return checkpointTree(raw,{...this.exportCheckpoint(),cells});
  }
  public importCheckpoint(input:unknown):void{
    const cp=this.validateCheckpoint(input);
    for(const row of cp.cells)this.cells.get(row.id)!.importCheckpoint(row.checkpoint);
    this.timeMs=cp.timeMs;
  }
}
