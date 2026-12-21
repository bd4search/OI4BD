import React,{useEffect,useRef,useState} from 'react';
import {uploadChatAudio} from '../utils/chatAudioClient';
import {devLogger} from '../utils/devLogger';
import {audioFailureCategory,audioFailureUserMessage,safeAudioFailure} from '../utils/audioPipelineFailure';

export function ChatAudioUpload({file,onResult}:{file:File;onResult:(report:unknown)=>void}){
 const [status,setStatus]=useState('অডিও প্রক্রিয়াকরণ হচ্ছে…');
 const callback=useRef(onResult);callback.current=onResult;
 useEffect(()=>{
  let disposed=false;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),180000);
  setStatus('অডিও প্রক্রিয়াকরণ হচ্ছে… neural সময় মিলিয়ে চালাতে কিছুটা সময় লাগতে পারে।');
  const started=performance.now();devLogger.recordTestEvent({kind:'audio-start'});
  void uploadChatAudio(file,controller.signal).then(report=>{
   if(disposed)return;
   devLogger.recordAudioDiagnostic(report);
   devLogger.recordTestEvent({kind:'audio-result',httpStatus:200,audio:{seconds:report.features?.seconds,frames:report.features?.frames,
    status:report.comparison?.status,label:report.comparison?.label,referenceCount:report.referenceCount,referenceStatus:report.referenceStatus,persisted:true}});
   setStatus('অডিও পাঠানো হয়েছে।');callback.current(report);
  }).catch(error=>{
   if(disposed)return;
   devLogger.recordTestEvent({kind:'client-error',errorCategory:audioFailureCategory(error),durationMs:performance.now()-started,audioFailure:safeAudioFailure(error)});
   setStatus(audioFailureUserMessage(error));
  }).finally(()=>clearTimeout(timer));
  return()=>{disposed=true;clearTimeout(timer);controller.abort();};
 },[file]);
 return <p role="status" className="text-xs">{status}</p>;
}
