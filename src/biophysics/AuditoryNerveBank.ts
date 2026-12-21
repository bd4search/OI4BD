// Own reduced deterministic synaptic-pool + LIF spike encoder at 16 kHz.
// Relative resource pool, NOT measured vesicle counts or calibrated human fibers.
// No spontaneous firing, stochastic release, MET chemistry or power-law model.
export interface AuditoryNerveState {
 version:1;revision:'pool-lif-16khz-v1';sampleCount:number;
 fibers:{pool:number;voltageMv:number;refractorySamples:number;spikes:number}[];
}
export class AuditoryNerveBank {
 private state:AuditoryNerveState={version:1,revision:'pool-lif-16khz-v1',sampleCount:0,
  fibers:Array.from({length:16},()=>({pool:1,voltageMv:-65,refractorySamples:0,spikes:0}))};
 exportState(){return structuredClone(this.state);}
 importState(input:unknown){
  const s=input as AuditoryNerveState;
  if(!s||s.version!==1||s.revision!=='pool-lif-16khz-v1'||!Number.isSafeInteger(s.sampleCount)||s.sampleCount<0||!Array.isArray(s.fibers)||s.fibers.length!==16)throw new Error('Invalid nerve checkpoint');
  for(const f of s.fibers)if(!f||!Number.isFinite(f.pool)||f.pool<0||f.pool>1||!Number.isFinite(f.voltageMv)||f.voltageMv< -65||f.voltageMv>=-50||!Number.isInteger(f.refractorySamples)||f.refractorySamples<0||f.refractorySamples>16||!Number.isSafeInteger(f.spikes)||f.spikes<0||f.spikes>Math.ceil(s.sampleCount/17))throw new Error('Invalid nerve fiber');
  this.state=structuredClone(s);
 }
 tick(drives:number[]):number{
  if(drives.length!==16||drives.some(x=>!Number.isFinite(x)||x<0||x>1)||!Number.isSafeInteger(this.state.sampleCount+1))throw new Error('Invalid nerve drive');
  let mask=0;const dtMs=1/16;
  for(let k=0;k<16;k++){
   const f=this.state.fibers[k],drive=drives[k],lambda=1/50+.08*drive,eq=(1/50)/lambda;
   const old=f.pool;f.pool=eq+(old-eq)*Math.exp(-lambda*dtMs);
   const release=.08*drive*(old+f.pool)/2;
   if(f.refractorySamples>0){f.refractorySamples--;f.voltageMv=-65;continue;}
   const equilibrium=-65+2600*release;
   f.voltageMv=equilibrium+(f.voltageMv-equilibrium)*Math.exp(-dtMs/.5);
   if(f.voltageMv>=-50){f.voltageMv=-65;f.refractorySamples=16;f.spikes++;mask|=1<<k;}
  }
  this.state.sampleCount++;return mask;
 }
}
