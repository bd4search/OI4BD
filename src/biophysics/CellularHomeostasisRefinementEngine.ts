export interface CellularHomeostasisRefinementInput{dtMs:number;energyBalance:number;metabolicStress:number;membraneStability:number;networkActivity:number;calciumLoad:number;}
export interface CellularHomeostasisRefinementState{ionHomeostasis:number;sodiumLoad:number;potassiumBalance:number;chlorideBalance:number;calciumClearance:number;osmoticStability:number;rosLoad:number;autophagyDrive:number;membraneIntegrity:number;recoveryDrive:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=240)=>x+(t-x)*(1-Math.exp(-Math.max(.1,dt)/tau));
export class CellularHomeostasisRefinementEngine{
 private state:CellularHomeostasisRefinementState={ionHomeostasis:0,sodiumLoad:.2,potassiumBalance:.7,chlorideBalance:.7,calciumClearance:.7,osmoticStability:.8,rosLoad:0,autophagyDrive:0,membraneIntegrity:.8,recoveryDrive:0};
 public step(i:CellularHomeostasisRefinementInput):CellularHomeostasisRefinementState{
  const dt=Math.max(.1,i.dtMs),e=c(i.energyBalance),stress=c(i.metabolicStress),mem=c(i.membraneStability),act=c(i.networkActivity),ca=c(i.calciumLoad);
  const demand=c(.25*act+.30*ca+.25*stress+.20*(1-e));
  const target:CellularHomeostasisRefinementState={
   ionHomeostasis:c(.55*e+.25*mem+.20*(1-demand)),
   sodiumLoad:c(.15+.65*demand),
   potassiumBalance:c(.90-.55*demand),
   chlorideBalance:c(.82-.35*demand),
   calciumClearance:c(.90-.55*ca-.20*stress+.15*e),
   osmoticStability:c(.88-.45*demand),
   rosLoad:c(.70*stress+.20*act+.10*(1-e)),
   autophagyDrive:c(.55*stress+.25*ca+.20*(1-e)),
   membraneIntegrity:c(.65*mem+.20*e+.15*(1-stress)),
   recoveryDrive:c(.45*stress+.30*(1-e)+.25*(1-demand))
  };
  for(const k of Object.keys(target) as (keyof CellularHomeostasisRefinementState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():CellularHomeostasisRefinementState{return {...this.state};}
 public reset():void{this.state={ionHomeostasis:0,sodiumLoad:.2,potassiumBalance:.7,chlorideBalance:.7,calciumClearance:.7,osmoticStability:.8,rosLoad:0,autophagyDrive:0,membraneIntegrity:.8,recoveryDrive:0};}
}
