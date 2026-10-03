/**
 * Phase 38: Cerebellar forward-model/error-correction state engine.
 * Mossy-fiber context, climbing-fiber error, Purkinje modulation and deep-nuclear output
 * are represented as bounded population variables; no duplicate cortical connectivity graph.
 */
export interface CerebellarMotorInput {
  dtMs:number;
  motorContext:number;
  sensoryPrediction:number;
  sensoryFeedback:number;
  actionDrive:number;
  learningRate?:number;
}
export interface CerebellarMotorState {
  mossyFiberContext:number;
  predictionError:number;
  climbingFiberError:number;
  purkinjeInhibition:number;
  deepNuclearDrive:number;
  motorCorrection:number;
  adaptationFraction:number;
  timingPrecision:number;
}
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export class CerebellarMotorLearningEngine {
  private state:CerebellarMotorState={mossyFiberContext:0,predictionError:0,climbingFiberError:0,purkinjeInhibition:0,deepNuclearDrive:0,motorCorrection:0,adaptationFraction:0,timingPrecision:0.5};
  public step(i:CerebellarMotorInput):CerebellarMotorState{
    const rate=Math.min(1,Math.max(0,i.dtMs)/20);
    const context=clamp(i.motorContext), error=clamp(Math.abs(i.sensoryFeedback-i.sensoryPrediction));
    const climb=clamp(error*(0.65+0.35*context));
    const purkinje=clamp(0.2+0.7*(1-climb));
    const deep=clamp(i.actionDrive*(0.55+0.45*purkinje));
    const correction=clamp(error*(0.45+0.55*climb));
    const lr=clamp(i.learningRate ?? 0.08,0,1);
    const adaptation=clamp(this.state.adaptationFraction + (lr*climb)*(1-this.state.adaptationFraction)*rate);
    const precision=clamp(1-error*0.8);
    const target={mossyFiberContext:context,predictionError:error,climbingFiberError:climb,purkinjeInhibition:purkinje,deepNuclearDrive:deep,motorCorrection:correction,adaptationFraction:adaptation,timingPrecision:precision};
    for(const k of Object.keys(target) as (keyof CerebellarMotorState)[]) this.state[k]+= (target[k]-this.state[k])*rate;
    return this.getState();
  }
  public getState():CerebellarMotorState{return {...this.state};}
  public reset():void{this.state={mossyFiberContext:0,predictionError:0,climbingFiberError:0,purkinjeInhibition:0,deepNuclearDrive:0,motorCorrection:0,adaptationFraction:0,timingPrecision:0.5};}
}
