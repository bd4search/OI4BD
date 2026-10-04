/** P1 — bilateral cortical interhemispheric relay substrate. */
export interface CorpusCallosumState { timeMs:number; leftToRight:number; rightToLeft:number; bilateralCoherence:number; callosalGain:number; }
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const s=(x:number,t:number,dt:number,tau=25)=>x+(t-x)*(1-Math.exp(-Math.max(0,dt)/tau));
export class CorpusCallosum {
 private state:CorpusCallosumState={timeMs:0,leftToRight:0,rightToLeft:0,bilateralCoherence:0,callosalGain:0.65};
 public step(dtMs:number,left:number=0,right:number=0,plasticity:number=0.5):CorpusCallosumState{
  const l=c(left),r=c(right),p=c(plasticity),gain=c(0.45+0.40*p);
  const ltr=c(l*gain),rtl=c(r*gain),coh=c(1-Math.abs(l-r));
  this.state={timeMs:this.state.timeMs+dtMs,leftToRight:s(this.state.leftToRight,ltr,dtMs),rightToLeft:s(this.state.rightToLeft,rtl,dtMs),bilateralCoherence:s(this.state.bilateralCoherence,coh,dtMs),callosalGain:gain};
  return {...this.state};
 }
 public getState():CorpusCallosumState{return {...this.state};}
 public reset():void{this.state={timeMs:0,leftToRight:0,rightToLeft:0,bilateralCoherence:0,callosalGain:0.65};}
}
