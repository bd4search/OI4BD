import {Worker} from 'node:worker_threads';
import type {AlignedEarInput,AlignedEarOutput} from './alignedEarTask';
import {validateAlignedEarInput,validateAlignedEarOutput} from './AlignedEarBoundary';
// One worker per serialized audio operation. No account/file/network access.
export function runAlignedEar(input:AlignedEarInput,signal?:AbortSignal,timeoutMs=180000):Promise<AlignedEarOutput>{
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(new Error('Audio worker aborted'));return;}
  if(!Number.isFinite(timeoutMs)||timeoutMs<=0||timeoutMs>1800000)throw new Error('Invalid audio worker timeout');
  validateAlignedEarInput(input);
  // Freeze the validation anchor before worker dispatch or caller mutation.
  const anchor=structuredClone(input);
  const worker=new Worker(new URL('./alignedEarWorker.mjs',import.meta.url),{workerData:input});
  let finished=false;
  const finish=(error?:Error,result?:AlignedEarOutput)=>{
   if(finished)return;finished=true;clearTimeout(timer);signal?.removeEventListener('abort',abort);void worker.terminate();
   if(error)reject(error);else resolve(result!);
  };
  const abort=()=>finish(new Error('Audio worker aborted'));
  const timer=setTimeout(()=>finish(new Error('Audio worker timeout')),timeoutMs);
  signal?.addEventListener('abort',abort,{once:true});
  worker.once('message',message=>{
   if(finished)return;
   if(message?.ok!==true)return finish(new Error('Aligned audio processing failed'));
   try{validateAlignedEarOutput(anchor,message.result);finish(undefined,message.result);}
   catch{finish(new Error('Invalid aligned audio worker result'));}
  });
  worker.once('error',()=>finish(new Error('Audio worker failed')));
  worker.once('exit',()=>{if(!finished)finish(new Error('Audio worker exited without result'));});
  if(signal?.aborted)abort();
 });
}
