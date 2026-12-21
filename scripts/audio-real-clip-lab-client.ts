import {decodeAudioForAnalysis} from '../src/utils/audioDecodeClient';
const result=document.querySelector('pre')!,button=document.querySelector('button')!;
button.addEventListener('click',async()=>{
 button.disabled=true;result.textContent='Decoding two user-provided files locally…';
 try{
  const clips=[];
  for(const label of ['song','voice']){
   const response=await fetch('/fixture/'+label,{headers:{'X-OI-Lab':'1'}});
   if(!response.ok)throw new Error('Fixture unavailable');
   const decoded=await decodeAudioForAnalysis(await response.arrayBuffer());clips.push({label,decoded});
  }
  for(const phase of ['train','test-a','test-b'])for(const {label,decoded} of clips){
   const start=phase==='train'?0:phase==='test-a'?8:14,end=Math.min(phase==='train'?6:phase==='test-a'?14:20,decoded.samples.length/16000);
   if(end-start<1)continue;
   const samples=decoded.samples.slice(start*16000,Math.floor(end*16000)),bytes=new Uint8Array(samples.length*4),view=new DataView(bytes.buffer);
   samples.forEach((x,i)=>view.setFloat32(i*4,x,true));
   const r=await fetch('/segment',{method:'POST',headers:{'Content-Type':'application/octet-stream','X-OI-Lab':'1',
    'X-Audio-Case':JSON.stringify({label,phase,start,end,metadata:decoded.metadata})},body:bytes});
   if(!r.ok)throw new Error('Signal analysis failed');
  }
  const finished=await fetch('/finish',{method:'POST',headers:{'X-OI-Lab':'1'}});
  if(!finished.ok)throw new Error('Report failed');result.textContent=JSON.stringify(await finished.json(),null,2);
 }catch(error){result.textContent='FAILED: '+String(error);button.disabled=false;}
});
