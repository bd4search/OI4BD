import {Worker} from 'node:worker_threads';
import type {OrganicEar,ControllerAudioProgress} from './OrganicEar';
import {validatePcm} from './LocalAudioPerception';
type RecordingResult=Awaited<ReturnType<OrganicEar['processControllerRecording']>>;
/** Isolated experiment only: no account, persistence or main-process brain access. */
export function runControllerRecording(samples:Float32Array,options:{signal?:AbortSignal;timeoutMs?:number;
 onProgress?:(progress:ControllerAudioProgress)=>void;connected?:boolean;nerveConnected?:boolean}={}):Promise<RecordingResult>{
 return new Promise((resolve,reject)=>{
  if(options.signal?.aborted){reject(new Error('Controller recording aborted'));return;}
  validatePcm(samples);
  const timeoutMs=options.timeoutMs??180000;
  if(!Number.isFinite(timeoutMs)||timeoutMs<=0||timeoutMs>1800000)throw new Error('Invalid controller recording timeout');
  const worker=new Worker(new URL('./controllerRecordingWorker.mjs',import.meta.url),{
   workerData:{samples,connected:options.connected,nerveConnected:options.nerveConnected}});
  let finished=false,lastProgress=0;
  const finish=(error?:Error,result?:RecordingResult)=>{
   if(finished)return;finished=true;clearTimeout(timer);options.signal?.removeEventListener('abort',abort);void worker.terminate();
   if(error)reject(error);else resolve(result!);
  };
  const abort=()=>finish(new Error('Controller recording aborted'));
  const timer=setTimeout(()=>finish(new Error('Controller recording timeout')),timeoutMs);
  options.signal?.addEventListener('abort',abort,{once:true});
  worker.on('message',message=>{
   if(finished)return;
   if(message?.type==='progress'){
    const p=message.progress as ControllerAudioProgress;
    if(!p||![p.processedSamples,p.totalSamples,p.audioElapsedMs,p.controllerTimeMs,p.bodyTimeMs].every(Number.isFinite)||
     !Number.isInteger(p.processedSamples)||p.processedSamples<=lastProgress||p.processedSamples>samples.length||
     p.totalSamples!==samples.length||p.audioElapsedMs!==p.processedSamples/16||!p.clocksAligned||
     Math.abs(p.controllerTimeMs-p.audioElapsedMs)>1e-6||Math.abs(p.bodyTimeMs-p.audioElapsedMs)>1e-6)
     return finish(new Error('Invalid controller progress'));
    lastProgress=p.processedSamples;
    try{options.onProgress?.({...p});}catch{return finish(new Error('Controller progress callback failed'));}
   }else if(message?.type==='result'&&message.ok===true){
    const r=message.result as RecordingResult;
    if(lastProgress!==samples.length||r?.schema!=='oi.controller-recording-experiment.v1'||r.inputSamples!==samples.length||
      !r.afterClocks?.aligned||Object.values(r.afterClocks.clocksMs).some(t=>!Number.isFinite(t)||Math.abs(t-samples.length/16)>1e-6)||
      r.liveAccountModified!==false||r.allOwnerCheckpointAvailable!==false)
      return finish(new Error('Invalid controller recording result'));
    finish(undefined,r);
   }else finish(new Error('Controller recording failed'));
  });
  worker.once('error',()=>finish(new Error('Controller recording worker failed')));
  worker.once('exit',()=>{if(!finished)finish(new Error('Controller worker exited without result'));});
  if(options.signal?.aborted)abort();
 });
}
