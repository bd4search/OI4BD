import {OrganicBrain} from './OrganicBrain';
import {OrganicEar} from './OrganicEar';
import {SpeechMotorControlEngine} from './SpeechMotorControlEngine';
import {ReducedVocalTract,type VocalControls} from './ReducedVocalTract';

// Isolated own-owner experiment. NOT the live person's semantic speech pathway.
export class VocalFeedbackLoop {
 private brain=new OrganicBrain();private ear=new OrganicEar();
 private motor=new SpeechMotorControlEngine();private vocal=new ReducedVocalTract();private cycles=0;
 exportState(){return {version:2 as const,timingMode:'aligned' as const,cycles:this.cycles,ear:this.ear.exportState(),motor:this.motor.getState(),
  vocal:this.vocal.exportState(),membranes:this.brain.getNeocortex().exportMembraneCheckpoint()};}
 importState(input:unknown){
  const s=input as Omit<ReturnType<VocalFeedbackLoop['exportState']>,'version'|'timingMode'> & {version:number;timingMode?:string};
  if(!s||![1,2].includes(s.version)||(s.version===2&&s.timingMode!=='aligned')||!Number.isSafeInteger(s.cycles)||s.cycles<0)throw new Error('Invalid loop checkpoint');
  const ear=new OrganicEar(),motor=new SpeechMotorControlEngine(),vocal=new ReducedVocalTract(),brain=new OrganicBrain();
  ear.importState(s.ear);motor.importState(s.motor);vocal.importState(s.vocal);brain.getNeocortex().importMembraneCheckpoint(s.membranes);
  const earState=ear.exportState();
  if(vocal.exportState().samples!==s.cycles*24000||
   (s.cycles===0?earState!==undefined:earState?.sampleCount!==s.cycles*16000||earState?.nerveStartSample!==0||earState?.nerve?.sampleCount!==s.cycles*16000))throw new Error('Invalid loop owner clocks');
  // Old compressed checkpoints cannot be relabelled as aligned continuation.
  // Validate actual owners, not just a report flag or the ear sample counter.
  const expectedMs=s.cycles*1000;
  for(const entry of brain.getNeocortex().exportMembraneCheckpoint().neurons){
   const expected=entry.id==='Sensory_A1'||entry.id==='Sensory_A2'?expectedMs:0;
   if(Math.abs(entry.checkpoint.runtime.timeMs-expected)>Math.max(1e-5,expected*1e-9))throw new Error('Vocal loop membrane clock mismatch; compressed checkpoints require explicit migration');
  }
  if(earState&&(earState.routingStartSample!==0||earState.routing?.sampleCount!==s.cycles*16000))throw new Error('Invalid loop routing clock');
  this.ear=ear;this.motor=motor;this.vocal=vocal;this.brain=brain;this.cycles=s.cycles;
 }
 cycle(command:VocalControls,feedbackConnected=true){
  if(typeof feedbackConnected!=='boolean'||!Number.isSafeInteger(this.cycles+1))throw new Error('Invalid loop control');
  const staged=new VocalFeedbackLoop();staged.importState(this.exportState());
  const result=staged.advance(command,feedbackConnected);this.importState(staged.exportState());return result;
 }
 private advance(command:VocalControls,feedbackConnected:boolean){
  // Preserve validation of the original command before applying correction.
  const validator=new ReducedVocalTract();validator.render(1,command);
  const before=this.motor.getState(),pressure=command.pressure*(1-.4*before.feedbackCorrection);
  const audio=this.vocal.render(24000,{...command,pressure}),pcm=new Float32Array(16000);
  const sinc=(x:number)=>Math.abs(x)<1e-12?1:Math.sin(Math.PI*x)/(Math.PI*x),cutoff=.94*2/3;
  // Explicit engineering microphone gain. Not physical sound pressure calibration.
  const microphoneGain=32;
  for(let i=0;i<pcm.length;i++){
   const position=i*1.5,center=Math.floor(position);let sum=0,weights=0;
   for(let j=center-31;j<=center+32;j++){
    const d=position-j;if(Math.abs(d)>32)continue;
    const w=cutoff*sinc(cutoff*d)*(.5+.5*Math.cos(Math.PI*d/32));weights+=w;
    if(j>=0&&j<audio.length)sum+=w*audio[j];
   }
   pcm[i]=microphoneGain*sum/weights;
   if(!Number.isFinite(pcm[i])||Math.abs(pcm[i])>1)throw new Error('Loop microphone range exceeded');
  }
  const hearing=this.ear.process(pcm,this.brain,{nerveConnected:feedbackConnected,timingMode:'aligned'});
  const after=this.motor.step({dtMs:1000,semanticActivation:0,articulationPlanning:command.pressure/2,
   auditoryDrive:feedbackConnected?hearing.peakRelayDrive:0,somatosensoryDrive:0,motorReadiness:command.pressure/2,
   cerebellarCorrection:0,attention:1,predictionGain:0});
  this.cycles++;
  return {schema:'oi.vocal-feedback-loop.v1',cycles:this.cycles,feedbackConnected,commandPressure:command.pressure,
   appliedPressure:pressure,nextPressureForSameCommand:command.pressure*(1-.4*after.feedbackCorrection),microphoneGain,
   vocalSimulationMs:1000,nerveSimulationMs:hearing.auditoryNerve.simulationMs,corticalSimulationMs:hearing.cellSimulationMs,
   nerveSpikes:hearing.auditoryNerve.totalSpikes,relayPeak:hearing.peakRelayDrive,
   injectedCurrentSum:hearing.summedInjectedCurrentNa,beforeMotor:before,afterMotor:after,
   semanticPlanning:false,transcriptionPerformed:false,meaningUnderstood:false,calibratedHumanLoop:false,
   scope:'one-second-probe-controlled-plant-and-reduced-feedback-not-semantic-speech',audio};
 }
}
