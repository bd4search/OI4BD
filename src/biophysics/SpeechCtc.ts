// Own log-domain CTC + linear acoustic baseline. No pretrained weights or service.
// Mathematical sequence learning, NOT a reconstruction of human speech learning.
const add=(a:number,b:number)=>a===-Infinity?b:b===-Infinity?a:Math.max(a,b)+Math.log1p(Math.exp(-Math.abs(a-b)));
const finite=(x:number)=>typeof x==='number'&&Number.isFinite(x);
export function ctcObjective(logits:number[][],target:number[]){
 const T=logits.length,K=logits[0]?.length;
 if(!T||T>1024||!K||K<2||K>512||logits.some(r=>r.length!==K||r.some(x=>!finite(x)||Math.abs(x)>1e6)))throw new Error('Invalid CTC logits');
 if(target.length>512||target.some(k=>!Number.isInteger(k)||k<=0||k>=K))throw new Error('Invalid CTC target');
 const minimum=target.length+target.filter((k,i)=>i>0&&k===target[i-1]).length;
 if(T<minimum)throw new Error('CTC alignment impossible');
 const logp=logits.map(row=>{const m=Math.max(...row),z=m+Math.log(row.reduce((s,x)=>s+Math.exp(x-m),0));return row.map(x=>x-z);});
 const labels=[0];for(const k of target)labels.push(k,0);
 const S=labels.length,alpha=Array.from({length:T},()=>new Array(S).fill(-Infinity));
 alpha[0][0]=logp[0][0];if(S>1)alpha[0][1]=logp[0][labels[1]];
 for(let t=1;t<T;t++)for(let s=0;s<S;s++){
  let a=alpha[t-1][s];if(s>0)a=add(a,alpha[t-1][s-1]);
  if(s>1&&labels[s]!==0&&labels[s]!==labels[s-2])a=add(a,alpha[t-1][s-2]);
  alpha[t][s]=a+logp[t][labels[s]];
 }
 const logZ=S===1?alpha[T-1][0]:add(alpha[T-1][S-1],alpha[T-1][S-2]);
 if(!finite(logZ))throw new Error('CTC likelihood not finite');
 const beta=Array.from({length:T},()=>new Array(S).fill(-Infinity));
 beta[T-1][S-1]=0;if(S>1)beta[T-1][S-2]=0;
 for(let t=T-2;t>=0;t--)for(let s=0;s<S;s++){
  let b=beta[t+1][s]+logp[t+1][labels[s]];
  if(s+1<S)b=add(b,beta[t+1][s+1]+logp[t+1][labels[s+1]]);
  if(s+2<S&&labels[s+2]!==0&&labels[s+2]!==labels[s])b=add(b,beta[t+1][s+2]+logp[t+1][labels[s+2]]);
  beta[t][s]=b;
 }
 const gradient=logp.map(row=>row.map(Math.exp));
 for(let t=0;t<T;t++)for(let s=0;s<S;s++)gradient[t][labels[s]]-=Math.exp(alpha[t][s]+beta[t][s]-logZ);
 return {loss:-logZ,gradient};
}
export function collapseCtc(path:number[]){
 const out:number[]=[];let previous=-1;
 for(const k of path){if(!Number.isInteger(k)||k<0)throw new Error('Invalid CTC path');if(k!==0&&k!==previous)out.push(k);previous=k;}
 return out;
}
export function speechCharacterErrors(reference:string,prediction:string){
 const a=Array.from(reference),b=Array.from(prediction);let previous=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,previous[j]+1,previous[j-1]+(a[i-1]===b[j-1]?0:1));previous=next;}
 const edits=previous[b.length];return {edits,referenceCodePoints:a.length,predictedCodePoints:b.length,characterErrorRate:a.length?edits/a.length:null,exact:reference===prediction};
}
export interface SpeechCtcCheckpoint {version:1;scope:'linear-ctc-research-baseline';alphabet:string[];dimensions:number;weights:number[][]}
export class SpeechCtc {
 private state:SpeechCtcCheckpoint;
 constructor(alphabet:string[],dimensions:number){
  if(!Number.isInteger(dimensions)||dimensions<1||dimensions>256||alphabet.length<1||alphabet.length>511||new Set(alphabet).size!==alphabet.length||alphabet.some(c=>typeof c!=='string'||Array.from(c).length!==1))throw new Error('Invalid speech alphabet/dimensions');
  this.state={version:1,scope:'linear-ctc-research-baseline',alphabet:[...alphabet],dimensions,weights:Array.from({length:alphabet.length+1},(_,k)=>Array.from({length:dimensions+1},(_,j)=>.005*Math.sin((k+1)*13.17+(j+1)*5.91)))};
 }
 exportState(){return structuredClone(this.state);}
 importState(input:unknown){
  const s=input as SpeechCtcCheckpoint;
  if(!s||s.version!==1||s.scope!=='linear-ctc-research-baseline'||!Array.isArray(s.alphabet))throw new Error('Invalid speech checkpoint');
  const staged=new SpeechCtc(s.alphabet,s.dimensions);
  if(!Array.isArray(s.weights)||s.weights.length!==s.alphabet.length+1||s.weights.some(r=>!Array.isArray(r)||r.length!==s.dimensions+1||r.some(x=>!finite(x)||Math.abs(x)>1e4)))throw new Error('Invalid speech weights');
  staged.state.weights=s.weights.map(r=>[...r]);this.state=staged.exportState();
 }
 private frames(x:number[][]){if(!x.length||x.length>1024||x.some(r=>r.length!==this.state.dimensions||r.some(v=>!finite(v)||Math.abs(v)>100)))throw new Error('Invalid speech frames');return x.map(r=>[...r,1]);}
 private logits(x:number[][],weights=this.state.weights){return x.map(r=>weights.map(w=>w.reduce((s,v,j)=>s+v*r[j],0)));}
 private labels(text:string){return Array.from(text).map(c=>{const k=this.state.alphabet.indexOf(c);if(k<0)throw new Error('Unknown speech target character');return k+1;});}
 evaluate(frames:number[][],text:string){return ctcObjective(this.logits(this.frames(frames)),this.labels(text)).loss;}
 decode(frames:number[][]){const path=this.logits(this.frames(frames)).map(r=>r.indexOf(Math.max(...r)));return collapseCtc(path).map(k=>this.state.alphabet[k-1]).join('');}
 trainStep(frames:number[][],text:string,learningRate=.5){
  if(!finite(learningRate)||learningRate<=0||learningRate>10)throw new Error('Invalid learning rate');
  const x=this.frames(frames),target=this.labels(text),objective=ctcObjective(this.logits(x),target);
  const grad=this.state.weights.map(w=>new Array(w.length).fill(0));
  for(let t=0;t<x.length;t++)for(let k=0;k<grad.length;k++)for(let j=0;j<x[t].length;j++)grad[k][j]+=objective.gradient[t][k]*x[t][j]/x.length;
  // Backtracking commits only a finite loss-decreasing update. Not accuracy proof.
  for(let trial=0;trial<14;trial++){
   const rate=learningRate/2**trial,weights=this.state.weights.map((w,k)=>w.map((v,j)=>v-rate*grad[k][j]));
   if(weights.some(r=>r.some(v=>Math.abs(v)>1e4)))continue;
   const after=ctcObjective(this.logits(x,weights),target).loss;
   if(after<objective.loss){this.state.weights=weights;return {before:objective.loss,after,updated:true,rate};}
  }
  return {before:objective.loss,after:objective.loss,updated:false,rate:0};
 }
}
