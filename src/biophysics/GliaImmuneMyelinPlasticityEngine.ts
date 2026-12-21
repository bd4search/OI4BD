import {validateElapsedMs} from './elapsedTime';
export interface GliaImmuneMyelinPlasticityInput{dtMs:number;networkActivity:number;synapticStability:number;metabolicStress:number;recoveryCapacity:number;sleepDrive:number;}
export interface GliaImmuneMyelinPlasticityState{astrocyteSupport:number;microglialSurveillance:number;complementTagging:number;pruningPressure:number;inflammatoryTone:number;oligodendrocyteSupport:number;myelinPlasticity:number;repairDrive:number;glialHomeostasis:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=320)=>x+(t-x)*(-Math.expm1(-dt/tau));
export class GliaImmuneMyelinPlasticityEngine{
 private state:GliaImmuneMyelinPlasticityState={astrocyteSupport:0,microglialSurveillance:0,complementTagging:0,pruningPressure:0,inflammatoryTone:0,oligodendrocyteSupport:0,myelinPlasticity:0,repairDrive:0,glialHomeostasis:0};
 public step(i:GliaImmuneMyelinPlasticityInput):GliaImmuneMyelinPlasticityState{
  const dt=validateElapsedMs(i.dtMs);
  if(dt===0)return this.getState();
  const act=c(i.networkActivity),syn=c(i.synapticStability),stress=c(i.metabolicStress),rec=c(i.recoveryCapacity),sleep=c(i.sleepDrive);
  const target:GliaImmuneMyelinPlasticityState={
   astrocyteSupport:c(.35+.35*act+.20*(1-stress)+.10*rec),
   microglialSurveillance:c(.30+.35*act+.20*stress+.15*(1-syn)),
   complementTagging:c(.15+.55*(1-syn)+.20*stress+.10*act),
   pruningPressure:c(.15+.50*(1-syn)+.20*stress+.15*(1-rec)),
   inflammatoryTone:c(.10+.55*stress+.20*(1-rec)+.15*i.metabolicStress),
   oligodendrocyteSupport:c(.30+.30*act+.25*rec+.15*sleep),
   myelinPlasticity:c(.25+.35*act+.25*rec+.15*syn),
   repairDrive:c(.25+.35*stress+.25*(1-syn)+.15*rec),
   glialHomeostasis:c(.35+.25*(1-stress)+.20*syn+.20*rec)
  };
  for(const k of Object.keys(target) as (keyof GliaImmuneMyelinPlasticityState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():GliaImmuneMyelinPlasticityState{return {...this.state};}
 public reset():void{this.state={astrocyteSupport:0,microglialSurveillance:0,complementTagging:0,pruningPressure:0,inflammatoryTone:0,oligodendrocyteSupport:0,myelinPlasticity:0,repairDrive:0,glialHomeostasis:0};}
}
