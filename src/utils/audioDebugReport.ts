const object=(x:unknown):Record<string,any>=>x&&typeof x==='object'?x as Record<string,any>:{};
const finite=(x:unknown,min:number,max:number)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max?x:null;
/** No file names, acoustic vectors, hashes, transcript, gender or owner identity. */
export function safeAudioDebugReport(input:unknown){
 const r=object(input),f=object(r.features),c=object(r.comparison),e=object(r.earBrainConnection),m=object(r.metadata),n=object(e.auditoryNerve);
 return {schema:'oi.audio-debug.v1',at:Date.now(),persisted:r.persisted===true,
  seconds:finite(f.seconds,0,20),frames:finite(f.frames,0,624),signalDetected:f.silence===false,
  originalSeconds:finite(m.originalDurationSeconds,0,600),completeFileAnalyzed:m.completeFileAnalyzed===true,
  decoder:['browser-codec','own-pcm16-wav-fallback'].includes(m.decoder)?m.decoder:'unavailable',byteRateWarning:m.byteRateWarning===true,
  comparison:{status:['reference-similarity','uncertain','insufficient-signal','insufficient-references'].includes(c.status)?c.status:'unavailable',
   label:['song','voice'].includes(c.label)?c.label:null,distance:finite(c.distance,0,1),margin:finite(c.margin,0,1)},
  referenceCount:finite(r.referenceCount,0,16),referenceStatus:['not-requested','duplicate','stored-user-label'].includes(r.referenceStatus)?r.referenceStatus:'unavailable',
  ear:{connected:e.connected===true,frames:finite(e.frames,0,625),cellSimulationMs:finite(e.cellSimulationMs,0,20000),realTimeEquivalent:e.realTimeEquivalent===true,
   timingMode:['aligned','legacy-compressed'].includes(e.timingMode)?e.timingMode:'unavailable',selectedClockAligned:e.selectedClockAligned===true,
   routing:{simulationMs:finite(object(e.routing).simulationMs,0,20000),configuredDelayMs:finite(object(e.routing).configuredDelayMs,0,100),
    readoutWindowMs:finite(object(e.routing).readoutWindowMs,0,32),anatomicallyCalibrated:false},
   peakRelayDrive:finite(e.peakRelayDrive,0,1),
   nerve:{available:n.schema==='oi.auditory-nerve.v1',connectedToRelay:n.connectedToRelay===true,
    totalSpikes:finite(n.totalSpikes,0,320000),simulationMs:finite(n.simulationMs,0,20000),absoluteRefractoryMs:finite(n.absoluteRefractoryMs,0,10),
    humanCalibrated:false},
   cells:(Array.isArray(e.cells)?e.cells:[]).slice(0,2).map((value:unknown)=>{const cell=object(value);return {
    id:['Sensory_A1','Sensory_A2'].includes(cell.id)?cell.id:null,beforeMv:finite(cell.beforeMv,-1000,1000),afterMv:finite(cell.afterMv,-1000,1000),
    beforeAtp:finite(cell.beforeAtp,0,1e12),afterAtp:finite(cell.afterAtp,0,1e12),suprathresholdSubsteps:finite(cell.suprathresholdSubsteps,0,20000),
    beforeTimeMs:finite(cell.beforeTimeMs,0,1e12),afterTimeMs:finite(cell.afterTimeMs,0,1e12)};})},
  capabilities:{transcriptionPerformed:r.transcriptionPerformed===true,meaningUnderstood:e.meaningUnderstood===true,
   semanticDecisionDrivenByEar:e.semanticDecisionDrivenByEar===true,speakerCategoryInferred:object(r.dialogue).speakerCategoryInferred===true},
  scope:'bounded-software-audio-diagnostics-not-human-hearing-validation'};
}
