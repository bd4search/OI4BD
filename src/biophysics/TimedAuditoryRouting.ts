// Explicit event delays + synaptic filter. Engineering topology/delays, not an
// anatomically reconstructed CN/IC/MGB/cortex or measured human conduction fit.
export const auditoryRouteNames=['cochlear-nucleus','inferior-colliculus','medial-geniculate','auditory-cortex'];
const delays=[16,32,32,16];
export interface TimedAuditoryState {
 version:1;sampleCount:number;queues:number[][];cursors:number[];conductance:number[];
 stageEvents:number[];phase:number;sum:number[];held:number[];
}
export class TimedAuditoryRouting {
 private state:TimedAuditoryState={version:1,sampleCount:0,queues:delays.map(n=>new Array(n).fill(0)),cursors:[0,0,0,0],
  conductance:new Array(16).fill(0),stageEvents:[0,0,0,0],phase:0,sum:new Array(16).fill(0),held:new Array(16).fill(0)};
 exportState(){return structuredClone(this.state);}
 importState(input:unknown){
  const s=input as TimedAuditoryState;
  if(!s||s.version!==1||!Number.isSafeInteger(s.sampleCount)||s.sampleCount<0||!Array.isArray(s.queues)||s.queues.length!==4||
   !Array.isArray(s.cursors)||s.cursors.length!==4||!Array.isArray(s.stageEvents)||s.stageEvents.length!==4||
   !Number.isInteger(s.phase)||s.phase<0||s.phase>15||s.phase!==s.sampleCount%16)throw new Error('Invalid auditory route clock');
  for(let k=0;k<4;k++)if(!Array.isArray(s.queues[k])||s.queues[k].length!==delays[k]||s.queues[k].some(x=>!Number.isInteger(x)||x<0||x>65535)||
   s.cursors[k]!==s.sampleCount%delays[k]||!Number.isSafeInteger(s.stageEvents[k])||s.stageEvents[k]<0||s.stageEvents[k]>s.sampleCount*16)throw new Error('Invalid auditory route queue');
  for(const [values,max] of [[s.conductance,64],[s.sum,16],[s.held,1]] as [number[],number][])if(!Array.isArray(values)||values.length!==16||values.some(x=>!Number.isFinite(x)||x<0||x>max))throw new Error('Invalid auditory synaptic state');
  if(s.sum.some(v=>v>s.phase+1e-10))throw new Error('Invalid partial auditory integration');
  this.state=structuredClone(s);
 }
 heldDrive(){return [...this.state.held];}
 phase(){return this.state.phase;}
 tick(mask:number,cut?:number){
  if(!Number.isInteger(mask)||mask<0||mask>65535||!Number.isSafeInteger(this.state.sampleCount+1)||
   (cut!==undefined&&(!Number.isInteger(cut)||cut<0||cut>3)))throw new Error('Invalid auditory spike packet');
  const s=this.state;let packet=mask;
  for(let j=0;j<4;j++){
   const index=s.cursors[j],out=s.queues[j][index];s.queues[j][index]=cut===j?0:packet;
   packet=out;s.cursors[j]=(index+1)%delays[j];
   for(let k=0;k<16;k++)if(packet&(1<<k))s.stageEvents[j]++;
  }
  for(let k=0;k<16;k++){
   s.conductance[k]=s.conductance[k]*Math.exp(-1/(16*3))+(packet&(1<<k)?1:0);
   s.sum[k]+=s.conductance[k]/(1+s.conductance[k]);
  }
  s.sampleCount++;s.phase=(s.phase+1)%16;
  if(s.phase===0){s.held=s.sum.map(x=>x/16);s.sum.fill(0);}
  return s.conductance;
 }
}
