/**
 * Phase 42: peripheral touch/proprioception -> dorsal-column brainstem -> thalamus -> S1.
 * Reduced-order modality and somatotopic population model.
 */
import {checkpointTree,checkpointRange} from './checkpointValidation';
export interface SomatosensoryInput {
  dtMs:number;
  touch:number;
  proprioception:number;
  temperature:number;
  nociceptiveDrive:number;
  bodyLocation:number;
  attentionGain?:number;
}
export interface SomatosensoryState {
  peripheralReceptorDrive:number;
  dorsalColumnDrive:number;
  gracileCuneateDrive:number;
  ventralPosterolateralRelay:number;
  tactileFeatureDrive:number;
  proprioceptiveFeatureDrive:number;
  thermalFeatureDrive:number;
  corticalS1Drive:number;
  somatotopicPrecision:number;
}
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export class SomatosensoryProcessingEngine {
  private state:SomatosensoryState={peripheralReceptorDrive:0,dorsalColumnDrive:0,gracileCuneateDrive:0,ventralPosterolateralRelay:0,tactileFeatureDrive:0,proprioceptiveFeatureDrive:0,thermalFeatureDrive:0,corticalS1Drive:0,somatotopicPrecision:0};
  public step(i:SomatosensoryInput):SomatosensoryState{
    const r=Math.min(1,Math.max(0,i.dtMs)/20);
    const touch=clamp(i.touch), prop=clamp(i.proprioception), temp=clamp(i.temperature), noc=clamp(i.nociceptiveDrive), loc=clamp(i.bodyLocation);
    const attention=clamp(i.attentionGain??1,0,1.5);
    const peripheral=clamp((0.42*touch+0.38*prop+0.20*temp)*(0.7+0.3*attention));
    const dorsal=clamp((0.62*touch+0.38*prop)*(0.65+0.35*(1-noc)));
    const nuclei=clamp(dorsal*(0.75+0.25*(1-Math.abs(loc-0.5)*2)));
    const vpl=clamp(nuclei*(0.7+0.3*attention));
    const tactile=clamp(touch*(0.65+0.35*attention));
    const proprioFeature=clamp(prop*(0.7+0.3*attention));
    const thermal=clamp(temp*(0.65+0.35*attention)+0.15*noc);
    const s1=clamp(0.42*tactile+0.38*proprioFeature+0.20*thermal);
    const precision=clamp(1-Math.abs(loc-0.5)*1.4);
    const target={peripheralReceptorDrive:peripheral,dorsalColumnDrive:dorsal,gracileCuneateDrive:nuclei,ventralPosterolateralRelay:vpl,tactileFeatureDrive:tactile,proprioceptiveFeatureDrive:proprioFeature,thermalFeatureDrive:thermal,corticalS1Drive:clamp(s1*vpl),somatotopicPrecision:precision};
    for(const k of Object.keys(target) as (keyof SomatosensoryState)[]) this.state[k]+=(target[k]-this.state[k])*r;
    return this.getState();
  }
  public getState():SomatosensoryState{return {...this.state};}
  public exportCheckpoint(){return {schema:'oi.somatosensory-population.v1' as const,
    model:'target-euler20ms-v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<SomatosensoryProcessingEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset():void{this.state={peripheralReceptorDrive:0,dorsalColumnDrive:0,gracileCuneateDrive:0,ventralPosterolateralRelay:0,tactileFeatureDrive:0,proprioceptiveFeatureDrive:0,thermalFeatureDrive:0,corticalS1Drive:0,somatotopicPrecision:0};}
}
