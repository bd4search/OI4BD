/** Phase 47 — reduced-order insula/ACC interoceptive salience integration. */
export interface InteroceptiveInput {
  dtMs:number;
  visceralSignal:number;
  cardiovascularSignal:number;
  respiratorySignal:number;
  thermalSignal:number;
  painSignal:number;
  amygdalaSalience:number;
  hypothalamicError:number;
  attentionGain:number;
}
export interface InteroceptiveState {
  insulaInteroception:number;
  anteriorInsulaSalience:number;
  anteriorCingulateConflict:number;
  bodilyPredictionError:number;
  autonomicAwareness:number;
  salienceDrive:number;
  actionUrgency:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class InteroceptiveSalienceNetworkEngine {
  private state:InteroceptiveState={insulaInteroception:0,anteriorInsulaSalience:0,anteriorCingulateConflict:0,bodilyPredictionError:0,autonomicAwareness:0,salienceDrive:0,actionUrgency:0};
  public step(i:InteroceptiveInput):InteroceptiveState{
    const visceral=c(i.visceralSignal), cardio=c(i.cardiovascularSignal), resp=c(i.respiratorySignal), thermal=c(i.thermalSignal), pain=c(i.painSignal), amy=c(i.amygdalaSalience), hyp=c(i.hypothalamicError), att=c(i.attentionGain);
    const intero=c(0.28*visceral+0.20*cardio+0.18*resp+0.16*thermal+0.18*pain);
    const prediction=c(0.36*intero+0.34*hyp+0.20*pain+0.10*(1-att));
    const salience=c(0.38*amy+0.28*prediction+0.20*intero+0.14*att);
    const conflict=c(0.40*prediction+0.28*amy+0.20*(1-att)+0.12*salience);
    this.state={insulaInteroception:intero,anteriorInsulaSalience:c(0.62*salience+0.20*intero+0.18*att),anteriorCingulateConflict:conflict,bodilyPredictionError:prediction,autonomicAwareness:c(0.45*intero+0.30*salience+0.25*hyp),salienceDrive:salience,actionUrgency:c(0.42*conflict+0.30*salience+0.18*pain+0.10*hyp)};
    return {...this.state};
  }
  public getState():InteroceptiveState{return {...this.state};}
  public reset():void{this.state={insulaInteroception:0,anteriorInsulaSalience:0,anteriorCingulateConflict:0,bodilyPredictionError:0,autonomicAwareness:0,salienceDrive:0,actionUrgency:0};}
}
