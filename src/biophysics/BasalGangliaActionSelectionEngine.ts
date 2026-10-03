/**
 * Phase 37: Basal ganglia action-selection state engine.
 * Reduced-order direct/indirect/hyperdirect pathway model.
 * Dopamine is consumed from the authoritative neuromodulator system; this engine
 * does not create a second dopamine reservoir or anatomical synaptic graph.
 */
export interface BasalGangliaInput {
  dtMs: number;
  corticalDrive: number;
  thalamicDrive: number;
  dopamineUm: number;
  competingActionLoad?: number;
}
export interface BasalGangliaState {
  striatalDrive: number;
  d1DirectPathway: number;
  d2IndirectPathway: number;
  hyperdirectBrake: number;
  gpeInhibition: number;
  stnExcitation: number;
  gpiOutputInhibition: number;
  thalamicDisinhibition: number;
  actionSelection: number;
}
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export class BasalGangliaActionSelectionEngine {
  private state: BasalGangliaState={striatalDrive:0,d1DirectPathway:0,d2IndirectPathway:0,hyperdirectBrake:0,gpeInhibition:0,stnExcitation:0,gpiOutputInhibition:0,thalamicDisinhibition:0,actionSelection:0};
  public step(input:BasalGangliaInput):BasalGangliaState {
    const c=clamp(input.corticalDrive), t=clamp(input.thalamicDrive), da=clamp(input.dopamineUm/2);
    const competition=clamp(input.competingActionLoad ?? 0);
    const dt=Math.max(0,input.dtMs);
    const rate=Math.min(1,dt/20);
    const drive=clamp(0.72*c+0.18*t);
    const d1=clamp(drive*(0.45+0.55*da));
    const d2=clamp(drive*(0.85-0.45*da)+0.25*competition);
    const hyper=clamp(c*(0.25+0.45*competition));
    const gpe=clamp(d2*0.75);
    const stn=clamp(0.25*drive+0.65*hyper+0.45*d2);
    const gpi=clamp(0.82-0.78*d1+0.55*stn-0.18*gpe);
    const dis=clamp(1-gpi);
    const selected=clamp(dis*(1-0.55*competition));
    const next={striatalDrive:drive,d1DirectPathway:d1,d2IndirectPathway:d2,hyperdirectBrake:hyper,gpeInhibition:gpe,stnExcitation:stn,gpiOutputInhibition:gpi,thalamicDisinhibition:dis,actionSelection:selected};
    this.state={...this.state,...Object.fromEntries(Object.entries(next).map(([k,v])=>[k,(this.state as any)[k]+(v-(this.state as any)[k])*rate]))} as BasalGangliaState;
    return this.getState();
  }
  public getState():BasalGangliaState{return {...this.state};}
  public reset():void{this.state={striatalDrive:0,d1DirectPathway:0,d2IndirectPathway:0,hyperdirectBrake:0,gpeInhibition:0,stnExcitation:0,gpiOutputInhibition:0,thalamicDisinhibition:0,actionSelection:0};}
}
