/**
 * Phase 40: retina -> LGN -> V1 visual feature-processing state.
 * Reduced-order population model; existing NeuralCircuit remains the synaptic owner.
 */
import {validateElapsedMs} from './elapsedTime';
import {checkpointTree,checkpointRange} from './checkpointValidation';
export interface VisualSensoryInput {
  dtMs:number;
  luminance:number;
  contrast:number;
  motion:number;
  colorContrast:number;
  spatialDetail:number;
  corticalFeedback?:number;
  attentionGain?:number;
}
export interface VisualSensoryState {
  photoreceptorDrive:number;
  retinalGanglionDrive:number;
  magnocellularStream:number;
  parvocellularStream:number;
  koniocellularStream:number;
  lgnRelay:number;
  orientationDrive:number;
  motionDrive:number;
  colorDrive:number;
  v1FeatureDrive:number;
  visualPredictionError:number;
}
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export class VisualSensoryProcessingEngine {
  private state:VisualSensoryState={photoreceptorDrive:0,retinalGanglionDrive:0,magnocellularStream:0,parvocellularStream:0,koniocellularStream:0,lgnRelay:0,orientationDrive:0,motionDrive:0,colorDrive:0,v1FeatureDrive:0,visualPredictionError:0};
  public step(i:VisualSensoryInput):VisualSensoryState{
    const dt=validateElapsedMs(i.dtMs);
    if(dt===0)return this.getState();
    // Exact constant-target first-order response; 20 ms is an engineering tau,
    // not a measured human retinal/V1 time constant.
    const r=-Math.expm1(-dt/20);
    const l=clamp(i.luminance), c=clamp(i.contrast), m=clamp(i.motion), col=clamp(i.colorContrast), detail=clamp(i.spatialDetail);
    const feedback=clamp(i.corticalFeedback??0), attention=clamp(i.attentionGain??1,0,1.5);
    const photo=clamp(l*(0.55+0.45*c));
    const ganglion=clamp(photo*(0.45+0.55*c));
    const mag=clamp(ganglion*(0.45+0.55*m));
    const parvo=clamp(ganglion*(0.45+0.55*detail));
    const konio=clamp(ganglion*(0.35+0.65*col));
    const lgn=clamp((0.42*mag+0.38*parvo+0.20*konio)*(0.65+0.35*attention)+0.18*feedback);
    const orientation=clamp(parvo*(0.55+0.45*c));
    const motion=clamp(mag*(0.55+0.45*m));
    const color=clamp(konio*(0.45+0.55*col));
    const v1=clamp((orientation+motion+color)/3*(0.75+0.25*attention)+0.12*feedback);
    const error=clamp(Math.abs(v1-lgn));
    const target={photoreceptorDrive:photo,retinalGanglionDrive:ganglion,magnocellularStream:mag,parvocellularStream:parvo,koniocellularStream:konio,lgnRelay:lgn,orientationDrive:orientation,motionDrive:motion,colorDrive:color,v1FeatureDrive:v1,visualPredictionError:error};
    for(const k of Object.keys(target) as (keyof VisualSensoryState)[]) this.state[k]+=(target[k]-this.state[k])*r;
    return this.getState();
  }
  public getState():VisualSensoryState{return {...this.state};}
  public exportCheckpoint(){return {schema:'oi.visual-population.v1' as const,
    model:'constant-target-exponential20ms-v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<VisualSensoryProcessingEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={photoreceptorDrive:0,retinalGanglionDrive:0,magnocellularStream:0,parvocellularStream:0,koniocellularStream:0,lgnRelay:0,orientationDrive:0,motionDrive:0,colorDrive:0,v1FeatureDrive:0,visualPredictionError:0};}
}
