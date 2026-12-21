import {validatePcm} from './LocalAudioPerception';
import {AuditorySensoryProcessingEngine,type AuditorySensoryState} from './AuditorySensoryProcessingEngine';
import {CellMembrane} from './CellMembrane';
import {OrganicBrain} from './OrganicBrain';
import {AuditoryNerveBank,type AuditoryNerveState} from './AuditoryNerveBank';
import {TimedAuditoryRouting,type TimedAuditoryState,auditoryRouteNames} from './TimedAuditoryRouting';

// Engineering prototype, not an anatomical reconstruction or calibrated audiogram.
// File amplitude is normalized PCM, NOT physical sound pressure or dB SPL.
const SR=16000, BLOCK=512;
function validateControllerClip(samples:Float32Array){
 if(!(samples instanceof Float32Array)||samples.length<1||samples.length>1600)
  throw new Error('Controller audio experiment requires 1 to 1600 samples (at most 100 ms)');
 for(const x of samples)if(!Number.isFinite(x)||Math.abs(x)>1.00001)throw new Error('Invalid normalized PCM sample');
}
export const earFrequencies=Array.from({length:16},(_,i)=>80*Math.pow(6000/80,i/15));
type Channel={r1:number;i1:number;r2:number;i2:number;adaptation:number};
type EarOptions={connected?:boolean;captureTrainingFrames?:boolean;captureSemanticFrames?:boolean;nerveConnected?:boolean;timingMode?:'aligned'|'legacy-compressed';routingCut?:number};
export interface ControllerAudioProgress {
 processedSamples:number;totalSamples:number;audioElapsedMs:number;
 controllerTimeMs:number;bodyTimeMs:number;clocksAligned:boolean;
}
export interface OrganicEarState {
 version:1;revision:'ear-filterbank-v1';sampleCount:number;previousInput:number;dcOutput:number;middleOutput:number;
 channels:Channel[];relay:AuditorySensoryState;
 nerve?:AuditoryNerveState;nerveStartSample?:number;
 routing?:TimedAuditoryState;routingStartSample?:number;
}
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const fresh=():OrganicEarState=>({version:1,revision:'ear-filterbank-v1',sampleCount:0,previousInput:0,dcOutput:0,middleOutput:0,
 channels:earFrequencies.map(()=>({r1:0,i1:0,r2:0,i2:0,adaptation:0})),relay:new AuditorySensoryProcessingEngine().getState()});
const coefficients=earFrequencies.map(f=>{const r=Math.exp(-Math.PI*(50+.12*f)/SR),a=2*Math.PI*f/SR;return {r,c:Math.cos(a),s:Math.sin(a)};});

export class OrganicEar {
 private state?:OrganicEarState;
 public exportState(){return this.state?structuredClone(this.state):undefined;}
 public importState(input:unknown){
  if(input===undefined){this.state=undefined;return;}
  const s=input as OrganicEarState;
  if(!s||s.version!==1||s.revision!=='ear-filterbank-v1'||!Number.isSafeInteger(s.sampleCount)||s.sampleCount<0||
   !Array.isArray(s.channels)||s.channels.length!==16)throw new Error('Invalid ear checkpoint');
  for(const x of [s.previousInput,s.dcOutput,s.middleOutput,...s.channels.flatMap(c=>[c?.r1,c?.i1,c?.r2,c?.i2])])
   if(typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>16)throw new Error('Invalid ear filter state');
  if(s.channels.some(c=>!Number.isFinite(c.adaptation)||c.adaptation<0||c.adaptation>1))throw new Error('Invalid hair-cell adaptation');
  const relay=new AuditorySensoryProcessingEngine();relay.importState(s.relay);
  if(s.nerve!==undefined||s.nerveStartSample!==undefined){
   const nerve=new AuditoryNerveBank();nerve.importState(s.nerve);
   if(!Number.isSafeInteger(s.nerveStartSample)||s.nerveStartSample!<0||s.nerveStartSample!>s.sampleCount||s.nerveStartSample!+s.nerve!.sampleCount!==s.sampleCount)throw new Error('Invalid ear/nerve clocks');
  }
  if(s.routing!==undefined||s.routingStartSample!==undefined){
   const route=new TimedAuditoryRouting();route.importState(s.routing);
   if(!Number.isSafeInteger(s.routingStartSample)||s.routingStartSample!<0||s.routingStartSample!+s.routing!.sampleCount!==s.sampleCount)throw new Error('Invalid routing epoch');
  }
  this.state=structuredClone(s);
 }
 public process(samples:Float32Array,brain:OrganicBrain,options:EarOptions={}){
  return this.processInternal(samples,brain,options,false);
 }
 /** Disposable, bounded experiment. Never advances this ear or a live account's brain.
  * Until all-owner recovery exists, full-controller stepping cannot safely replace
  * the transactional selected-membrane worker. No anatomical/semantic claim.
  */
 public processControllerExperiment(samples:Float32Array,options:Pick<EarOptions,'connected'|'nerveConnected'|'routingCut'>={}){
  validateControllerClip(samples);
  const brain=new OrganicBrain(),ear=new OrganicEar();
  const beforeClocks=brain.getOwnedClockReport(),beforeBody=brain.getOrganicBody().getState();
  const report=ear.processInternal(samples,brain,options,true);
  const afterClocks=brain.getOwnedClockReport();
  if(!afterClocks.aligned||Object.values(afterClocks.clocksMs).some(t=>Math.abs(t-samples.length/16)>afterClocks.toleranceMs))
   throw new Error('Controller audio experiment clock mismatch');
  return {schema:'oi.controller-audio-experiment.v1' as const,
   scope:'disposable-default-reduced-controller-not-live-chat-or-human-hearing' as const,
   report,beforeClocks,afterClocks,beforeBody,afterBody:brain.getOrganicBody().getState(),
   liveAccountModified:false as const,fullRecoveryAvailable:false as const,
   energyConservationValidated:false as const,allOwnersAudited:false as const,
   humanEquivalenceValidated:false as const};
 }
 /** Full accepted recording length, but only on disposable owners. This is NOT
  * the live account worker and cannot export all-owner continuation yet.
  */
 public async processControllerRecording(samples:Float32Array,options:{
  signal?:AbortSignal;onProgress?:(progress:ControllerAudioProgress)=>void;
  connected?:boolean;nerveConnected?:boolean;
 }={}){
  const aborted=()=>{if(options.signal?.aborted)throw new Error('Controller audio recording aborted');};
  aborted();validatePcm(samples);
  const brain=new OrganicBrain(),ear=new OrganicEar(),beforeClocks=brain.getOwnedClockReport(),beforeBody=brain.getOrganicBody().getState();
  let chunks=0,totalInjectedCurrent=0,requestedCurrentIntegralNaMs=0,controllerSteps=0;
  let first:ReturnType<OrganicEar['processInternal']>|undefined,last:ReturnType<OrganicEar['processInternal']>|undefined;
  const peaks=[-Infinity,-Infinity];
  for(let offset=0;offset<samples.length;offset+=BLOCK){
   aborted();
   // Same brain and ear across all chunks: never restart physical history at a boundary.
   const end=Math.min(samples.length,offset+BLOCK);
   last=ear.processInternal(samples.subarray(offset,end),brain,options,true);first??=last;
   chunks++;totalInjectedCurrent+=last.summedInjectedCurrentNa;
   requestedCurrentIntegralNaMs+=last.controllerCoupling!.requestedCurrentIntegralNaMs;
   controllerSteps+=last.controllerCoupling!.steps;
   last.cells.forEach((c,i)=>{peaks[i]=Math.max(peaks[i],c.peakMv);});
   const clocks=brain.getOwnedClockReport();
   if(!clocks.aligned||Object.values(clocks.clocksMs).some(t=>Math.abs(t-end/16)>clocks.toleranceMs))
    throw new Error('Controller recording clock mismatch');
   options.onProgress?.({processedSamples:end,totalSamples:samples.length,audioElapsedMs:end/16,
    controllerTimeMs:clocks.clocksMs.controller,bodyTimeMs:clocks.clocksMs.body,clocksAligned:clocks.aligned});
   // Yield for cooperative cancellation; worker termination remains the hard boundary.
   await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
  aborted();
  return {schema:'oi.controller-recording-experiment.v1' as const,
   scope:'disposable-reduced-controller-recording-not-live-chat-or-human-hearing' as const,
   inputSamples:samples.length,sampleRate:SR,audioSeconds:samples.length/SR,chunks,controllerSteps,
   summedRequestedCurrentNa:totalInjectedCurrent,requestedCurrentIntegralNaMs,
   currentScope:'before-thalamic-gating-not-energy-conservation' as const,
   beforeClocks,afterClocks:brain.getOwnedClockReport(),beforeBody,afterBody:brain.getOrganicBody().getState(),
   cells:last!.cells.map((c,i)=>({...c,beforeMv:first!.cells[i].beforeMv,beforeAtp:first!.cells[i].beforeAtp,
    beforeTimeMs:first!.cells[i].beforeTimeMs,peakMv:peaks[i]})),
   timingMode:'aligned-controller-frames' as const,wallClockRealtimeValidated:false as const,
   spikeCounterScope:'not-collected-in-controller-experiment' as const,
   allOwnerCheckpointAvailable:false as const,liveAccountModified:false as const,
   energyConservationValidated:false as const,
   transcriptionPerformed:false as const,meaningUnderstood:false as const,humanEquivalenceValidated:false as const};
 }
 private processInternal(samples:Float32Array,brain:OrganicBrain,options:EarOptions,controllerExperiment:boolean){
  if(controllerExperiment)validateControllerClip(samples);else validatePcm(samples);
  if(options.timingMode!==undefined&&!['aligned','legacy-compressed'].includes(options.timingMode))throw new Error('Invalid ear timing mode');
  if(options.routingCut!==undefined&&(!Number.isInteger(options.routingCut)||options.routingCut<0||options.routingCut>3))throw new Error('Invalid auditory routing cut');
  const connected=options.connected!==false,s=this.exportState()??fresh();
  if(!Number.isSafeInteger(s.sampleCount+samples.length))throw new Error('Ear clock capacity');
  const relay=new AuditorySensoryProcessingEngine();relay.importState(s.relay);
  const nerve=new AuditoryNerveBank();if(s.nerve)nerve.importState(s.nerve);
  const nerveStartSample=s.nerveStartSample??s.sampleCount;
  const beforeNerve=nerve.exportState(),nerveCounts=new Array(16).fill(0),drives=new Array(16).fill(0);
  const route=new TimedAuditoryRouting();if(s.routing)route.importState(s.routing);
  const routeBefore=route.exportState(),routingStartSample=s.routingStartSample??s.sampleCount;
  // Normal hearing must not silently compress one second into 6.4 ms.
  // Explicit legacy mode remains a compatibility experiment, not a biological clock.
  const aligned=options.timingMode!=='legacy-compressed';let held=route.heldDrive(),cellPendingSamples=0;
  // Live path stages only two owners. The controller branch is private and only
  // reachable with a newly allocated disposable brain; no fake partial rollback.
  const cells=['Sensory_A1','Sensory_A2'].map(id=>{
   const owner=brain.getNeocortex().getNeuron(id);if(!owner)throw new Error('Missing sensory cell');
   const before=owner.exportCheckpoint(),staged=controllerExperiment?owner:new CellMembrane(owner.getConfig());
   if(!controllerExperiment)staged.importCheckpoint(before);
   return {id,owner,before,staged,beforeAtp:owner.getState().mitochondria.currentAtp,peak:staged.getState().membranePotential,spikes:0};
  });
  const channelSum=new Array(16).fill(0),channelPeak=new Array(16).fill(0);
  // Opt-in isolated trainer only. Production reports do not contain this sequence.
  const trainingFrames:number[][]=[],semanticFrames:number[][]=[];
  let frames=0,previousDrive=0,peakRelay=0,totalInjectedCurrent=0,cellSimulationMs=0;
  let requestedCurrentIntegralNaMs=0,controllerSteps=0;
  const advanceAlignedCells=(count:number)=>{
   const dt=count/16;
   const currents=cells.map((_,k)=>connected ? .5*held.slice(k*8,k*8+8).reduce((a,b)=>a+b,0)/8 : 0);
   if(controllerExperiment){
    // Same physical interval goes through the actual controller, circuit and
    // body; existing thalamic gating and neurovascular delivery remain active.
    const inputs=new Map(cells.map((c,k)=>[c.id,currents[k]]));
    // Explicit normalized auditory annotation; never relabel auditory current as
    // visual/touch input. This still is not calibrated acoustic pressure.
    inputs.set('Auditory_Afferent',Math.min(10,currents.reduce((a,b)=>a+Math.abs(b),0)));
    brain.step(dt,inputs,0,0);
    controllerSteps++;
   }
   for(let k=0;k<cells.length;k++){
    const cell=cells[k],current=currents[k];totalInjectedCurrent+=current;
    requestedCurrentIntegralNaMs+=current*dt;
    if(!controllerExperiment)cell.staged.injectCurrent(current);
    const result=controllerExperiment?cell.staged.getState():cell.staged.step(dt);
    cell.peak=Math.max(cell.peak,result.membranePotential);if('isSpiking' in result&&result.isSpiking)cell.spikes++;
    if(!controllerExperiment)cell.staged.injectCurrent(cell.before.runtime.injectedCurrentNanoAmps);
   }
   cellSimulationMs+=dt;
  };
  for(let start=0;start<samples.length;start+=BLOCK){
   const end=Math.min(samples.length,start+BLOCK),rates=new Array(16).fill(0),blockSpikes=new Array(16).fill(0),routeSum=new Array(16).fill(0);
   for(let n=start;n<end;n++){
    const x=samples[n];
    // DC rejection and damped middle-ear low-pass approximation.
    const dc=x-s.previousInput+.995*s.dcOutput;s.previousInput=x;s.dcOutput=dc;
    s.middleOutput+=.8*(dc-s.middleOutput);
    for(let k=0;k<16;k++){
     const a=coefficients[k],ch=s.channels[k];
     const re=a.r*(ch.r1*a.c-ch.i1*a.s)+(1-a.r)*s.middleOutput;
     const im=a.r*(ch.r1*a.s+ch.i1*a.c);ch.r1=re;ch.i1=im;
     const re2=a.r*(ch.r2*a.c-ch.i2*a.s)+(1-a.r)*re;
     const im2=a.r*(ch.r2*a.s+ch.i2*a.c);ch.r2=re2;ch.i2=im2;
     const magnitude=Math.hypot(re2,im2),hair=clamp(magnitude/(magnitude+.02));
     ch.adaptation+=(hair-ch.adaptation)*(1-Math.exp(-1/(SR*.1)));
     const drive=clamp(hair/(1+2*ch.adaptation));rates[k]+=drive;drives[k]=drive;
    }
    const spikes=nerve.tick(drives);
    for(let k=0;k<16;k++)if(spikes&(1<<k)){blockSpikes[k]++;nerveCounts[k]++;}
    const conductance=route.tick(options.nerveConnected===false?0:spikes,options.routingCut);
    if(options.captureSemanticFrames)for(let k=0;k<16;k++)routeSum[k]+=conductance[k]/(1+conductance[k]);
    if(aligned){
     cellPendingSamples++;
     if(route.phase()===0||n===samples.length-1){advanceAlignedCells(cellPendingSamples);cellPendingSamples=0;if(route.phase()===0)held=route.heldDrive();}
    }
   }
   for(let k=0;k<16;k++){rates[k]/=end-start;channelSum[k]+=rates[k];channelPeak[k]=Math.max(channelPeak[k],rates[k]);}
   if(options.captureTrainingFrames===true)trainingFrames.push([...rates]);
   const sum=rates.reduce((a,b)=>a+b,0);
   // Spike-count relay, with explicit nerve-to-relay cut for causal tests.
   // 500 spikes/s is an engineering normalization, not human calibration.
   const neuralRates=blockSpikes.map(count=>options.nerveConnected===false?0:clamp(count*SR/(end-start)/500));
   const drive=Math.max(...neuralRates);
   const frequency=sum?rates.reduce((v,r,k)=>v+r*earFrequencies[k]/8000,0)/sum:0;
   const state=relay.step({dtMs:(end-start)/SR*1000,soundIntensity:drive,frequency,temporalModulation:Math.abs(drive-previousDrive),spatialCue:0});
   previousDrive=drive;peakRelay=Math.max(peakRelay,state.auditoryCortexDrive);
   // Explicit multi-rate coupling: one .2 ms cell interval per <=32 ms audio block.
   // Not a real-time biophysical reproduction of the entire recording.
   if(!aligned)for(let k=0;k<cells.length;k++){
    const cell=cells[k],bandDrive=Math.max(...neuralRates.slice(k*8,k*8+8));
    const current=connected?8*state.auditoryCortexDrive*bandDrive:0;
    totalInjectedCurrent+=current;
    cell.staged.injectCurrent(current);
    for(let j=0;j<10;j++){
     const result=cell.staged.step(.02);cell.peak=Math.max(cell.peak,result.membranePotential);
     if(result.isSpiking)cell.spikes++;
    }
    cell.staged.injectCurrent(cell.before.runtime.injectedCurrentNanoAmps);
   }
   if(!aligned)cellSimulationMs+=.2;
   if(options.captureSemanticFrames)semanticFrames.push([...routeSum.map(x=>x/(end-start)),...cells.map(c=>(c.staged.getState().membranePotential+100)/200)]);
   frames++;
  }
  s.sampleCount+=samples.length;s.relay=relay.getState();s.nerve=nerve.exportState();s.nerveStartSample=nerveStartSample;
  s.routing=route.exportState();s.routingStartSample=routingStartSample;
  const validated=new OrganicEar();validated.importState(s);
  const checkpoints=cells.map(c=>c.owner.validateCheckpoint(c.staged.exportCheckpoint()));
  // Commit only after every filter and target membrane has passed validation.
  if(!controllerExperiment)cells.forEach((c,i)=>c.owner.importCheckpoint(checkpoints[i]));
  this.state=validated.exportState();
  return {schema:'oi.ear-brain-link.v1',connected,scope:controllerExperiment?'disposable-ear-to-reduced-controller-not-human-hearing':'reduced-ear-to-two-owned-cortical-membranes-not-whole-brain-hearing',
   stages:['dc-middle-filter','16-channel-resonators','compressive-hair-cell-adaptation','synaptic-pool-lif-nerve','auditory-population-relay','owned-sensory-membranes'],
   inputSampleRate:SR,audioSeconds:samples.length/SR,frames,cellSimulationMs:aligned?cellSimulationMs:frames*.2,realTimeEquivalent:false,
   timingMode:aligned?'aligned':'legacy-compressed',selectedClockAligned:aligned,
   ...(controllerExperiment?{controllerCoupling:{steps:controllerSteps,requestedCurrentIntegralNaMs,
    integralScope:'requested-before-thalamic-gating-not-energy-or-charge-conservation',
    allOwnersAudited:false,liveChatConnected:false}}:{}),
   spikeCounterScope:controllerExperiment?'not-collected-in-controller-experiment':aligned?'end-of-owner-steps-not-all-internal-substeps':'legacy-step-result-samples',
   routing:{schema:'oi.timed-auditory-route.v1',simulationMs:samples.length/16,startedAtEarSample:routingStartSample,
    stages:auditoryRouteNames.map((name,i)=>({name,events:s.routing!.stageEvents[i]-routeBefore.stageEvents[i]})),
    configuredDelayMs:6,readoutWindowMs:1,anatomicallyCalibrated:false},
   centerFrequenciesHz:[...earFrequencies],meanChannelDrive:channelSum.map(x=>x/frames),peakChannelDrive:channelPeak,peakRelayDrive:peakRelay,
   summedInjectedCurrentNa:totalInjectedCurrent,
   auditoryNerve:{schema:'oi.auditory-nerve.v1',revision:'pool-lif-16khz-v1',connectedToRelay:options.nerveConnected!==false,
    channelSpikes:nerveCounts,totalSpikes:nerveCounts.reduce((a,b)=>a+b,0),
    sampleRate:SR,simulationMs:samples.length/SR*1000,absoluteRefractoryMs:1,
    beforeSamples:beforeNerve.sampleCount,afterSamples:s.nerve.sampleCount,startedAtEarSample:nerveStartSample,
    scope:'16-reduced-deterministic-pool-lif-fibers-not-human-nerve',humanCalibrated:false},
   cells:cells.map(c=>({id:c.id,beforeMv:c.before.runtime.Vm,afterMv:c.staged.getState().membranePotential,peakMv:c.peak,
    beforeAtp:c.beforeAtp,afterAtp:c.staged.getState().mitochondria.currentAtp,
    suprathresholdSubsteps:c.spikes,beforeTimeMs:c.before.runtime.timeMs,afterTimeMs:c.staged.getState().timeMs})),
   ...(options.captureTrainingFrames===true?{trainingFrames}:{}),
   ...(options.captureSemanticFrames===true?{semanticFrames}:{}),
   checkpointScope:controllerExperiment?'none-full-controller-experiment-not-recoverable':'ear-filters-nerve-relay-and-target-membranes-not-whole-brain',stereoSpatialHearing:false,
   calibratedHumanEar:false,semanticDecisionDrivenByEar:false,transcriptionPerformed:false,meaningUnderstood:false,humanEquivalenceValidated:false};
 }
}
