import {parentPort,workerData} from 'node:worker_threads';
import {tsImport} from 'tsx/esm/api';
try{
 const {alignedEarTask}=await tsImport('./alignedEarTask.ts',import.meta.url);
 parentPort.postMessage({ok:true,result:alignedEarTask(workerData)});
}catch{parentPort.postMessage({ok:false});}
