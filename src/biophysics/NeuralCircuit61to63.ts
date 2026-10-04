import { NeuralCircuit, type CircuitState } from './NeuralCircuit';
import { GustatoryProcessingEngine, type GustatoryProcessingInput, type GustatoryProcessingState } from './GustatoryProcessingEngine';
import { VestibularProcessingEngine, type VestibularProcessingInput, type VestibularProcessingState } from './VestibularProcessingEngine';
import { NociceptiveProcessingEngine, type NociceptiveProcessingInput, type NociceptiveProcessingState } from './NociceptiveProcessingEngine';

export interface Sensory61to63Input {
  gustatory?: Partial<Omit<GustatoryProcessingInput,'dtMs'>>;
  vestibular?: Partial<Omit<VestibularProcessingInput,'dtMs'>>;
  nociceptive?: Partial<Omit<NociceptiveProcessingInput,'dtMs'>>;
}
export interface Circuit61to63State extends CircuitState {
  gustatory:GustatoryProcessingState;
  vestibular:VestibularProcessingState;
  nociceptive:NociceptiveProcessingState;
}
export class NeuralCircuit61to63 extends NeuralCircuit {
 private gustatory=new GustatoryProcessingEngine();
 private vestibular=new VestibularProcessingEngine();
 private nociceptive=new NociceptiveProcessingEngine();
 public step(dt:number, externalInjections:Map<string,number>=new Map(), sensory:Sensory61to63Input={}):Circuit61to63State {
  const base=super.step(dt,externalInjections);
  const g=this.gustatory.step({dtMs:dt,sweet:.0,salty:.0,sour:.0,bitter:.0,umami:.0,trigeminalChemosensory:.0,attentionGain:base.brainStateControl.attention,prediction:base.predictiveProcessing.sensoryPrediction,satiety:base.hypothalamicHomeostasis.hungerDrive,...sensory.gustatory});
  const v=this.vestibular.step({dtMs:dt,yaw:0,pitch:0,roll:0,linearAcceleration:0,gravityReference:.5,visualMotion:base.visualSensory.v1FeatureDrive,proprioception:base.somatosensory.proprioceptiveFeatureDrive,attentionGain:base.brainStateControl.attention,prediction:.5,...sensory.vestibular});
  const n=this.nociceptive.step({dtMs:dt,thermal:base.somatosensory.thermalFeatureDrive,mechanical:base.somatosensory.tactileFeatureDrive,chemical:0,tissueThreat:base.amygdala.salience,attentionGain:base.brainStateControl.attention,amygdalaSalience:base.amygdala.salience,descendingInhibition:base.brainstemAutonomic.medullaryAutonomicDrive,prediction:base.predictiveProcessing.interoceptivePrediction,...sensory.nociceptive});
  return {...base,gustatory:g,vestibular:v,nociceptive:n};
 }
 public reset():void{super.reset();this.gustatory.reset();this.vestibular.reset();this.nociceptive.reset();}
 public getGustatory():GustatoryProcessingEngine{return this.gustatory;}
 public getVestibular():VestibularProcessingEngine{return this.vestibular;}
 public getNociceptive():NociceptiveProcessingEngine{return this.nociceptive;}
}
