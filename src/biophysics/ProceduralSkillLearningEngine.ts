export interface ProceduralSkillState {
  repetitionTrace:number; reinforcementLearning:number; errorBasedLearning:number;
  corticalSkillEncoding:number; striatalSkillEncoding:number; cerebellarSkillEncoding:number;
  skillConsolidation:number; automaticity:number;
}
export interface ProceduralSkillInput {
  dtMs:number; repetition:number; rewardPredictionError:number; dopamineUm:number;
  cerebellarPredictionError:number; motorExecutionConfidence:number;
  basalGangliaSelection:number; corticalDrive:number; hippocampalContext:number;
  attention:number;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
const s=(x:number,t:number,dt:number,tau=120)=>x+(t-x)*(1-Math.exp(-dt/tau));
export class ProceduralSkillLearningEngine {
 private state:ProceduralSkillState={repetitionTrace:0,reinforcementLearning:0,errorBasedLearning:0,corticalSkillEncoding:0,striatalSkillEncoding:0,cerebellarSkillEncoding:0,skillConsolidation:0,automaticity:0};
 public step(i:ProceduralSkillInput):ProceduralSkillState{
  const dt=Math.max(.1,i.dtMs);
  const da=c(i.dopamineUm/1.0);
  this.state.repetitionTrace=s(this.state.repetitionTrace,c(i.repetition),dt);
  this.state.reinforcementLearning=s(this.state.reinforcementLearning,c(Math.abs(i.rewardPredictionError)*.7+da*.3),dt);
  this.state.errorBasedLearning=s(this.state.errorBasedLearning,c(Math.abs(i.cerebellarPredictionError)),dt);
  this.state.corticalSkillEncoding=s(this.state.corticalSkillEncoding,c(.50*this.state.repetitionTrace+.25*i.attention+.25*i.corticalDrive),dt);
  this.state.striatalSkillEncoding=s(this.state.striatalSkillEncoding,c(.55*this.state.reinforcementLearning+.25*i.basalGangliaSelection+.20*da),dt);
  this.state.cerebellarSkillEncoding=s(this.state.cerebellarSkillEncoding,c(.70*this.state.errorBasedLearning+.30*i.motorExecutionConfidence),dt);
  this.state.skillConsolidation=s(this.state.skillConsolidation,c(.35*this.state.corticalSkillEncoding+.35*this.state.striatalSkillEncoding+.30*this.state.cerebellarSkillEncoding+.15*i.hippocampalContext),dt);
  this.state.automaticity=s(this.state.automaticity,c(.65*this.state.skillConsolidation+.35*i.motorExecutionConfidence),dt);
  return this.getState();
 }
 public getState():ProceduralSkillState{return {...this.state};}
 public reset():void{this.state={repetitionTrace:0,reinforcementLearning:0,errorBasedLearning:0,corticalSkillEncoding:0,striatalSkillEncoding:0,cerebellarSkillEncoding:0,skillConsolidation:0,automaticity:0};}
}