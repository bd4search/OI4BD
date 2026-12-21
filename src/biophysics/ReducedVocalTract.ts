// Research sound generator, not calibrated anatomy or text-to-speech.
// Two coupled dimensionless masses with pressure-controlled van der Pol drive;
// this drive is a phenomenological surrogate, NOT solved glottal aerodynamics.
// Piecewise tube uses pressure-wave Kelly-Lochbaum scattering (area junctions).
const N=12,SR=24000;
export interface VocalControls {pressure:number;tension:number;areas:number[]}
export const neutralVocalControls=():VocalControls=>({pressure:1,tension:1,areas:[1.1,1.2,1.3,1.5,1.6,1.5,1.3,1.6,2,2.4,2.8,3]});
export interface ReducedVocalState {version:1;samples:number;x1:number;x2:number;v1:number;v2:number;previousFlow:number;dc:number;right:number[];left:number[]}
export class ReducedVocalTract {
 private state:ReducedVocalState={version:1,samples:0,x1:1e-5,x2:1e-5,v1:0,v2:0,previousFlow:0,dc:0,right:new Array(N).fill(0),left:new Array(N).fill(0)};
 exportState(){return structuredClone(this.state);}
 importState(input:unknown){
  const s=input as ReducedVocalState;
  if(!s||s.version!==1||!Number.isSafeInteger(s.samples)||s.samples<0||!Array.isArray(s.right)||!Array.isArray(s.left)||s.right.length!==N||s.left.length!==N)throw new Error('Invalid vocal checkpoint');
  if([s.x1,s.x2,s.v1,s.v2,s.previousFlow,s.dc,...s.right,...s.left].some(x=>typeof x!=='number'||!Number.isFinite(x)||Math.abs(x)>1e5))throw new Error('Invalid vocal state');
  this.state=structuredClone(s);
 }
 render(count:number,controls:VocalControls){
  if(!Number.isInteger(count)||count<1||count>SR*10||!controls||!Number.isFinite(controls.pressure)||controls.pressure<0||controls.pressure>2||!Number.isFinite(controls.tension)||controls.tension<.5||controls.tension>3||!Array.isArray(controls.areas)||controls.areas.length!==N||Array.from(controls.areas).some(a=>typeof a!=='number'||!Number.isFinite(a)||a<.1||a>10))throw new Error('Invalid vocal controls');
  const s=this.exportState(),out=new Float32Array(count),dt=1/SR/4,omega=2*Math.PI*120*Math.sqrt(controls.tension);
  if(!Number.isSafeInteger(s.samples+count))throw new Error('Vocal clock capacity');
  const reflection=controls.areas.slice(0,-1).map((a,i)=>(a-controls.areas[i+1])/(a+controls.areas[i+1]));
  for(let n=0;n<count;n++){
   for(let sub=0;sub<4;sub++){
    const coupling=.15*omega**2*(s.x1-s.x2);
    const a1=-(omega**2)*s.x1-coupling+(80*controls.pressure*(1-s.x1*s.x1)-30)*s.v1;
    const a2=-((omega*1.08)**2)*s.x2+coupling+(80*controls.pressure*(1-s.x2*s.x2)-30)*s.v2;
    s.v1+=dt*a1;s.v2+=dt*a2;s.x1+=dt*s.v1;s.x2+=dt*s.v2;
   }
   const flow=controls.pressure*Math.max(0,.4+s.x1+.5*s.x2);
   const excitation=flow-s.previousFlow+.995*s.dc;s.previousFlow=flow;s.dc=excitation;
   const right=new Array(N).fill(0),left=new Array(N).fill(0);
   right[0]=.1*excitation+.7*s.left[0];left[N-1]=-.85*s.right[N-1];
   for(let i=0;i<N-1;i++){
    const k=reflection[i],r=s.right[i],l=s.left[i+1];
    right[i+1]=(1+k)*r-k*l;left[i]=k*r+(1-k)*l;
   }
   out[n]=.15*s.right[N-1];s.right=right.map(v=>v*.998);s.left=left.map(v=>v*.998);
  }
  s.samples+=count;
  // Fail before committing; never hide unstable integration with hard clipping.
  if(out.some(x=>!Number.isFinite(x)||Math.abs(x)>100))throw new Error('Unstable vocal output');
  const staged=new ReducedVocalTract();staged.importState(s);this.state=staged.exportState();
  return out;
 }
}
export const vocalSampleRate=SR;
