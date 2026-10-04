export interface MolecularSignalTransductionInput{dtMs:number;calciumDrive:number;receptorDrive:number;plasticitySignal:number;learningDrive:number;metabolicReserve:number;}
export interface MolecularSignalTransductionState{intracellularCa:number;cAMP:number;IP3DAG:number;kinaseActivation:number;ampaSurface:number;nmdaGain:number;gabaGain:number;receptorTrafficking:number;proteinSynthesisDrive:number;molecularMemoryTrace:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=180)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));
export class MolecularSignalTransductionEngine{
 private state:MolecularSignalTransductionState={intracellularCa:0,cAMP:.25,IP3DAG:.15,kinaseActivation:0,ampaSurface:.5,nmdaGain:.5,gabaGain:.5,receptorTrafficking:0,proteinSynthesisDrive:0,molecularMemoryTrace:0};
 public step(i:MolecularSignalTransductionInput):MolecularSignalTransductionState{
  const dt=Math.max(.1,i.dtMs),ca=c(i.calciumDrive),rd=c(i.receptorDrive),pl=c(i.plasticitySignal),ld=c(i.learningDrive),mr=c(i.metabolicReserve);
  const target:MolecularSignalTransductionState={
   intracellularCa:c(.15+.85*ca),
   cAMP:c(.20+.50*rd+.30*ld),
   IP3DAG:c(.15+.55*ca+.30*rd),
   kinaseActivation:c(.45*ca+.30*pl+.15*rd+.10*ld),
   ampaSurface:c(.45+.35*pl+.20*ca),
   nmdaGain:c(.45+.25*ca+.15*pl+.15*rd),
   gabaGain:c(.55-.15*pl+.10*(1-rd)),
   receptorTrafficking:c(.50*pl+.30*ca+.20*rd),
   proteinSynthesisDrive:c(.40*pl+.25*ld+.20*ca+.15*mr),
   molecularMemoryTrace:c(.70*this.state.molecularMemoryTrace+.30*(.45*pl+.30*ld+.25*ca))
  };
  for(const k of Object.keys(target) as (keyof MolecularSignalTransductionState)[])this.state[k]=s(this.state[k],target[k],dt,k==='molecularMemoryTrace'?520:180);
  return this.getState();
 }
 public getState():MolecularSignalTransductionState{return {...this.state};}
 public reset():void{this.state={intracellularCa:0,cAMP:.25,IP3DAG:.15,kinaseActivation:0,ampaSurface:.5,nmdaGain:.5,gabaGain:.5,receptorTrafficking:0,proteinSynthesisDrive:0,molecularMemoryTrace:0};}
}
