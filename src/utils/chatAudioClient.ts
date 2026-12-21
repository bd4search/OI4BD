import {decodeAudioForAnalysis} from './audioDecodeClient';
import {AudioPipelineFailure} from './audioPipelineFailure';
/** Normal chat is analysis-only. It never silently enrolls an uncertain label. */
export async function uploadChatAudio(file:File,signal:AbortSignal,deps={decode:decodeAudioForAnalysis,fetch:globalThis.fetch}){
 const cancelled=()=>{if(signal.aborted)throw new AudioPipelineFailure('cancelled','aborted');};cancelled();
 if(!/\.(mp3|wav)$/iu.test(file.name)||file.size>8*1024**2||file.size===0)throw new AudioPipelineFailure('validation','unsupported-file');
 let bytes:ArrayBuffer;
 try{bytes=await file.arrayBuffer();}catch{cancelled();throw new AudioPipelineFailure('file-read','file-read-failed');}cancelled();
 let decoded:Awaited<ReturnType<typeof decodeAudioForAnalysis>>;
 try{decoded=await deps.decode(bytes);}catch(error){cancelled();throw new AudioPipelineFailure('decode',error instanceof ReferenceError?'decoder-unavailable':'decode-failed');}cancelled();
 let response:Response;
 // Native Window/Worker fetch requires its global receiver. deps.fetch(...) gives
 // it the dependency object as `this`; Node fetch/mocks did not expose that bug.
 try{response=await deps.fetch.call(globalThis,'/api/brain/audio',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/octet-stream'},body:decoded.pcm,signal});}
 catch(error){cancelled();throw new AudioPipelineFailure('transport',error instanceof TypeError&&/illegal invocation/i.test(error.message)?'fetch-invocation-failed':'network-failed');}cancelled();
 if(!response.ok)throw new AudioPipelineFailure('http',response.status===401?'authentication-required':response.status===403?'forbidden':'http-failed',response.status);
 let data:any;try{data=await response.json();}catch{cancelled();throw new AudioPipelineFailure('response','invalid-response',response.status);}cancelled();
 if(data?.persisted!==true)throw new AudioPipelineFailure('persistence','save-unconfirmed',response.status);
 if(data.report?.dialogue?.schema!=='oi.audio-dialogue.v1'||typeof data.report.dialogue.textReply!=='string')throw new AudioPipelineFailure('response','invalid-response',response.status);
 return {...data.report,metadata:decoded.metadata,persisted:true};
}
