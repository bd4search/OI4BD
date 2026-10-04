import { Oligodendrocyte, type OligodendrocyteState } from './Oligodendrocyte';

export interface GlialMyelinPopulationState {
  timeMs:number;
  cellCount:number;
  meanMyelinationFraction:number;
  meanConductionVelocityMps:number;
  meanAxonalAtpSupport:number;
  meanPotassiumSupport:number;
  remyelinationDrive:number;
  cells:Record<string,OligodendrocyteState>;
}

export interface GlialMyelinPopulationInput {
  dtMs:number;
  axonalActivity:number;
  metabolicReserve:number;
  repairSignal:number;
}

export class GlialMyelinPopulationEngine {
  private readonly cells=new Map<string,Oligodendrocyte>();
  private timeMs=0;

  constructor(cellCount=4){
    for(let i=0;i<cellCount;i++)this.cells.set(`O${i}`,new Oligodendrocyte());
  }

  public step(input:GlialMyelinPopulationInput):GlialMyelinPopulationState{
    if(!Number.isFinite(input.dtMs)||input.dtMs<0)throw new Error('dtMs must be finite and non-negative');
    this.timeMs+=input.dtMs;
    const activity=Math.max(0,Math.min(1,input.axonalActivity));
    const energy=Math.max(0,Math.min(1,input.metabolicReserve));
    const repair=Math.max(0,Math.min(1,input.repairSignal));
    let my=0,v=0,atp=0,k=0;
    const cells:Record<string,OligodendrocyteState>={};
    this.cells.forEach((cell,id)=>{
      const state=cell.step(input.dtMs,Math.max(activity,repair*0.5),energy);
      cells[id]=state;my+=state.myelinationFraction;v+=state.conductionVelocityMps;
      atp+=state.axonalAtpSupport;k+=state.potassiumSupport;
    });
    const n=Math.max(1,this.cells.size);
    const meanMy=my/n;
    return {timeMs:this.timeMs,cellCount:this.cells.size,meanMyelinationFraction:meanMy,meanConductionVelocityMps:v/n,meanAxonalAtpSupport:atp/n,meanPotassiumSupport:k/n,remyelinationDrive:Math.max(0,Math.min(1,0.6*repair+0.4*(1-meanMy))),cells};
  }

  public reset():void{this.timeMs=0;this.cells.forEach(c=>c.reset());}
}
