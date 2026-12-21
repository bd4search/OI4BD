import {parentPort,workerData} from 'node:worker_threads';
import {tsImport} from 'tsx/esm/api';
try{
 const {OrganicEar}=await tsImport('./OrganicEar.ts',import.meta.url);
 const result=await new OrganicEar().processControllerRecording(workerData.samples,{
  connected:workerData.connected,nerveConnected:workerData.nerveConnected,
  onProgress:progress=>parentPort.postMessage({type:'progress',progress})});
 parentPort.postMessage({type:'result',ok:true,result});
}catch{parentPort.postMessage({type:'result',ok:false});}
