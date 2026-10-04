export interface HormonalNeuromodulationInput{dtMs:number;cortisol:number;thyroidAxis:number;gonadalAxis:number;igf1:number;vasopressin:number;oxytocin:number;dopamineUm:number;serotoninUm:number;acetylcholineUm:number;norepinephrineUm:number;stressDrive:number;attention:number;learningGate:number;}
export interface HormonalNeuromodulationState{cortisolModulation:number;thyroidModulation:number;gonadalModulation:number;growthModulation:number;vasopressinModulation:number;oxytocinModulation:number;arousalGain:number;rewardSensitivity:number;plasticitySupport:number;attentionModulation:number;stressLoad:number;hormoneNeuromodulatoryGain:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=150)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class HormonalNeuromodulationEngine{
 private state:HormonalNeuromodulationState={cortisolModulation:0,thyroidModulation:0,gonadalModulation:0,growthModulation:0,vasopressinModulation:0,oxytocinModulation:0,arousalGain:0,rewardSensitivity:0,plasticitySupport:0,attentionModulation:0,stressLoad:0,hormoneNeuromodulatoryGain:0};
 public step(i:HormonalNeuromodulationInput):HormonalNeuromodulationState{
  const dt=Math.max(.1,i.dtMs), co=c(i.cortisol), th=c(i.thyroidAxis), go=c(i.gonadalAxis), gr=c(i.igf1), va=c(i.vasopressin), ox=c(i.oxytocin), da=c(i.dopamineUm/.8), se=c(i.serotoninUm/.8), ac=c(i.acetylcholineUm/.6), ne=c(i.norepinephrineUm/.6), st=c(i.stressDrive), at=c(i.attention), lg=c(i.learningGate);
  const cortisol=co, thyroid=th, gonadal=go, growth=gr, vas=va, oxy=ox;
  const arousal=c(.38*ne+.22*co+.18*th+.12*va+.10*(1-se));
  const reward=c(.48*da+.18*gonadal+.14*oxy+.10*gr+.10*(1-co*.5));
  const plasticity=c(.34*lg+.22*ac+.18*da+.16*gr+.10*th-.18*co);
  const attention=c(.40*at+.20*ac+.18*th+.12*ne+.10*oxy);
  const stressLoad=c(.55*co+.25*st+.12*ne+.08*(1-se));
  const gain=c(.25*co+.20*th+.15*gonadal+.15*growth+.10*vas+.10*oxy+.05*da);
  const target={cortisolModulation:cortisol,thyroidModulation:thyroid,gonadalModulation:gonadal,growthModulation:growth,vasopressinModulation:vas,oxytocinModulation:oxy,arousalGain:arousal,rewardSensitivity:reward,plasticitySupport:plasticity,attentionModulation:attention,stressLoad,hormoneNeuromodulatoryGain:gain};
  for(const k of Object.keys(target) as (keyof HormonalNeuromodulationState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():HormonalNeuromodulationState{return {...this.state};}
 public reset():void{this.state={cortisolModulation:0,thyroidModulation:0,gonadalModulation:0,growthModulation:0,vasopressinModulation:0,oxytocinModulation:0,arousalGain:0,rewardSensitivity:0,plasticitySupport:0,attentionModulation:0,stressLoad:0,hormoneNeuromodulatoryGain:0};}
}
