import {validateElapsedMs} from './elapsedTime';
export interface HypothalamicPituitaryInput{dtMs:number;hypothalamicEndocrineDrive:number;homeostaticError:number;stressDrive:number;energyAvailability:number;glucoseAvailability:number;sleepFraction:number;arousal:number;osmolarityFraction:number;}
export interface HypothalamicPituitaryState{crhDrive:number;acthDrive:number;cortisolDrive:number;trhDrive:number;tshDrive:number;thyroidAxisDrive:number;gnrhDrive:number;gonadalAxisDrive:number;ghDrive:number;igf1Drive:number;vasopressinDrive:number;oxytocinDrive:number;pituitaryOutput:number;endocrinePredictionError:number;}
const c=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const s=(x:number,t:number,dt:number,tau=180)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class HypothalamicPituitaryIntegrationEngine{
 private state:HypothalamicPituitaryState={crhDrive:0,acthDrive:0,cortisolDrive:0,trhDrive:0,tshDrive:0,thyroidAxisDrive:0,gnrhDrive:0,gonadalAxisDrive:0,ghDrive:0,igf1Drive:0,vasopressinDrive:0,oxytocinDrive:0,pituitaryOutput:0,endocrinePredictionError:0};
 public step(i:HypothalamicPituitaryInput):HypothalamicPituitaryState{
  const dt=validateElapsedMs(i.dtMs);
  if(dt===0)return this.getState();
  const h=c(i.hypothalamicEndocrineDrive), e=c(i.homeostaticError), stress=c(i.stressDrive), energy=c(i.energyAvailability), glucose=c(i.glucoseAvailability), sleep=c(i.sleepFraction), arousal=c(i.arousal), osm=c(i.osmolarityFraction);
  const crh=c(.52*stress+.28*e+.12*arousal+.08*(1-sleep)), acth=c(.68*crh+.18*e+.14*(1-sleep)), cortisol=c(.60*acth+.25*stress+.15*(1-energy));
  const trh=c(.55*(1-energy)+.25*(1-glucose)+.20*e), tsh=c(.70*trh+.15*(1-glucose)+.15*h), thyroid=c(.65*tsh+.20*energy+.15*glucose);
  const gnrh=c(.45*energy+.25*(1-stress)+.20*sleep+.10*h), gonadal=c(.70*gnrh+.15*energy+.15*sleep);
  const gh=c(.50*(1-sleep)+.20*(1-energy)+.20*e+.10*h), igf1=c(.65*gh+.35*energy);
  const vas=c(.65*osm+.20*e+.15*stress), oxy=c(.50*sleep+.20*(1-stress)+.15*h+.15*(1-osm));
  const pit=c(.22*acth+.18*tsh+.16*gnrh+.14*gh+.15*vas+.15*oxy);
  const err=c(.50*e+.25*Math.abs(cortisol-thyroid)+.25*(1-energy));
  const target={crhDrive:crh,acthDrive:acth,cortisolDrive:cortisol,trhDrive:trh,tshDrive:tsh,thyroidAxisDrive:thyroid,gnrhDrive:gnrh,gonadalAxisDrive:gonadal,ghDrive:gh,igf1Drive:igf1,vasopressinDrive:vas,oxytocinDrive:oxy,pituitaryOutput:pit,endocrinePredictionError:err};
  for(const k of Object.keys(target) as (keyof HypothalamicPituitaryState)[])this.state[k]=s(this.state[k],target[k],dt);
  return this.getState();
 }
 public getState():HypothalamicPituitaryState{return {...this.state};}
 public reset():void{this.state={crhDrive:0,acthDrive:0,cortisolDrive:0,trhDrive:0,tshDrive:0,thyroidAxisDrive:0,gnrhDrive:0,gonadalAxisDrive:0,ghDrive:0,igf1Drive:0,vasopressinDrive:0,oxytocinDrive:0,pituitaryOutput:0,endocrinePredictionError:0};}
}
