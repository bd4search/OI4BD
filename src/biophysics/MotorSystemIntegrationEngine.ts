/**
 * Phase 39: basal-ganglia/cerebellar/cortical motor-output integration.
 * This layer combines existing cortical, thalamic and neuromodulatory state with
 * Phase 37–38 controllers; it does not own muscles or replace neuron dynamics.
 */
import type {BasalGangliaState} from './BasalGangliaActionSelectionEngine';
import type {CerebellarMotorState} from './CerebellarMotorLearningEngine';
export interface MotorSystemInput {
  dtMs:number;
  corticalMotorDrive:number;
  thalamicRelay:number;
  basalGanglia:BasalGangliaState;
  cerebellum:CerebellarMotorState;
  arousalGain:number;
}
export interface MotorSystemState {
  corticalCommand:number;
  basalGangliaGate:number;
  cerebellarCorrection:number;
  corticospinalDrive:number;
  motorCommand:number;
  executionConfidence:number;
}
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
export class MotorSystemIntegrationEngine {
  private state:MotorSystemState={corticalCommand:0,basalGangliaGate:0,cerebellarCorrection:0,corticospinalDrive:0,motorCommand:0,executionConfidence:0};
  public step(i:MotorSystemInput):MotorSystemState{
    const rate=Math.min(1,Math.max(0,i.dtMs)/20);
    const cortical=clamp(i.corticalMotorDrive), gate=clamp(i.basalGanglia.actionSelection);
    const correction=i.cerebellum.motorCorrection;
    const relay=clamp(i.thalamicRelay), gain=clamp(i.arousalGain,0,1.5);
    const command=clamp((0.58*cortical+0.18*relay+0.24*gate)*Math.min(1.25,gain+0.25));
    const corrected=clamp(command + (i.cerebellum.deepNuclearDrive-command)*0.35 - correction*0.18);
    const confidence=clamp(1-i.cerebellum.predictionError*0.65)*clamp(0.35+0.65*gate);
    const target={corticalCommand:cortical,basalGangliaGate:gate,cerebellarCorrection:correction,corticospinalDrive:command,motorCommand:corrected,executionConfidence:confidence};
    for(const k of Object.keys(target) as (keyof MotorSystemState)[]) this.state[k]+=(target[k]-this.state[k])*rate;
    return this.getState();
  }
  public getState():MotorSystemState{return {...this.state};}
  public reset():void{this.state={corticalCommand:0,basalGangliaGate:0,cerebellarCorrection:0,corticospinalDrive:0,motorCommand:0,executionConfidence:0};}
}
