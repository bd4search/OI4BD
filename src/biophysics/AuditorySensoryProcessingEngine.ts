/**
 * Phase 41: cochlea -> cochlear nuclei/brainstem -> MGB -> auditory cortex.
 * Reduced-order tonotopic/spectral-temporal population model.
 */
import {checkpointTree,checkpointRange} from './checkpointValidation';
export interface AuditorySensoryInput {
  dtMs:number;
  soundIntensity:number;
  frequency:number;
  temporalModulation:number;
  spatialCue:number;
  attentionGain?:number;
  corticalFeedback?:number;
}
export interface AuditorySensoryState {
  cochlearDrive:number;
  auditoryNerveDrive:number;
  lowFrequencyChannel:number;
  midFrequencyChannel:number;
  highFrequencyChannel:number;
  cochlearNucleusDrive:number;
  superiorOliveSpatialDrive:number;
  inferiorColliculusIntegration:number;
  medialGeniculateRelay:number;
  auditoryCortexDrive:number;
  temporalFeatureDrive:number;
}
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export class AuditorySensoryProcessingEngine {
  private state:AuditorySensoryState={cochlearDrive:0,auditoryNerveDrive:0,lowFrequencyChannel:0,midFrequencyChannel:0,highFrequencyChannel:0,cochlearNucleusDrive:0,superiorOliveSpatialDrive:0,inferiorColliculusIntegration:0,medialGeniculateRelay:0,auditoryCortexDrive:0,temporalFeatureDrive:0};
  public step(i:AuditorySensoryInput):AuditorySensoryState{
    const r=Math.min(1,Math.max(0,i.dtMs)/20);
    const intensity=clamp(i.soundIntensity), f=clamp(i.frequency), temporal=clamp(i.temporalModulation), spatial=clamp(i.spatialCue);
    const attention=clamp(i.attentionGain??1,0,1.5), feedback=clamp(i.corticalFeedback??0);
    const cochlea=clamp(intensity*(0.65+0.35*temporal));
    const nerve=clamp(cochlea*(0.65+0.35*attention));
    const low=clamp(nerve*(1-f)*(0.7+0.3*(1-temporal)));
    const high=clamp(nerve*f*(0.7+0.3*temporal));
    const mid=clamp(nerve*(1-Math.abs(f-0.5)*2));
    const cn=clamp(0.34*low+0.34*mid+0.32*high);
    const olive=clamp(cn*(0.45+0.55*spatial));
    const ic=clamp(0.62*cn+0.38*olive+0.15*temporal);
    const mgb=clamp(ic*(0.7+0.3*attention)+0.16*feedback);
    const cortex=clamp(mgb*(0.7+0.3*temporal)+0.12*feedback);
    const temporalFeature=clamp(cortex*(0.5+0.5*temporal));
    const target={cochlearDrive:cochlea,auditoryNerveDrive:nerve,lowFrequencyChannel:low,midFrequencyChannel:mid,highFrequencyChannel:high,cochlearNucleusDrive:cn,superiorOliveSpatialDrive:olive,inferiorColliculusIntegration:ic,medialGeniculateRelay:mgb,auditoryCortexDrive:cortex,temporalFeatureDrive:temporalFeature};
    for(const k of Object.keys(target) as (keyof AuditorySensoryState)[]) this.state[k]+=(target[k]-this.state[k])*r;
    return this.getState();
  }
  public getState():AuditorySensoryState{return {...this.state};}
  public exportCheckpoint(){return {schema:'oi.auditory-population.v1' as const,
    model:'target-euler20ms-v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<AuditorySensoryProcessingEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public importState(input:unknown):void{
    const cp=this.exportCheckpoint();this.importCheckpoint({...cp,state:input});
  }
  public reset():void{this.state={cochlearDrive:0,auditoryNerveDrive:0,lowFrequencyChannel:0,midFrequencyChannel:0,highFrequencyChannel:0,cochlearNucleusDrive:0,superiorOliveSpatialDrive:0,inferiorColliculusIntegration:0,medialGeniculateRelay:0,auditoryCortexDrive:0,temporalFeatureDrive:0};}
}
