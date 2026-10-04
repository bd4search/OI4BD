import { NeuralCircuit67to69, type Circuit67to69State, type Metabolic67to69Input } from './NeuralCircuit67to69';
import { HypothalamicPituitaryIntegrationEngine, type HypothalamicPituitaryInput, type HypothalamicPituitaryState } from './HypothalamicPituitaryIntegrationEngine';
import { HormonalNeuromodulationEngine, type HormonalNeuromodulationInput, type HormonalNeuromodulationState } from './HormonalNeuromodulationEngine';
import { BrainBodyHomeostasisEngine, type BrainBodyHomeostasisInput, type BrainBodyHomeostasisState } from './BrainBodyHomeostasisEngine';

export interface Endocrine70to72Input extends Metabolic67to69Input {
  hypothalamicPituitary?:Partial<Omit<HypothalamicPituitaryInput,'dtMs'>>;
  hormonalNeuromodulation?:Partial<Omit<HormonalNeuromodulationInput,'dtMs'>>;
  brainBodyHomeostasis?:Partial<Omit<BrainBodyHomeostasisInput,'dtMs'>>;
}
export interface Circuit70to72State extends Circuit67to69State {
  hypothalamicPituitary:HypothalamicPituitaryState;
  hormonalNeuromodulation:HormonalNeuromodulationState;
  brainBodyHomeostasis:BrainBodyHomeostasisState;
}
export class NeuralCircuit70to72 extends NeuralCircuit67to69 {
 private hypothalamicPituitary=new HypothalamicPituitaryIntegrationEngine();
 private hormonalNeuromodulation=new HormonalNeuromodulationEngine();
 private brainBodyHomeostasis=new BrainBodyHomeostasisEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:Endocrine70to72Input={}):Circuit70to72State{
  const base=super.step(dt,externalInjections,input);
  const energy=base.cellularEnergy, metabolic=base.metabolicStress, oxygen=base.oxygenGlucose;
  const hypoth=base.hypothalamicHomeostasis, brain=base.brainStateControl, inter=base.interoceptiveSalience, auto=base.brainstemAutonomic;
  const pituitary=this.hypothalamicPituitary.step({
   dtMs:dt,
   hypothalamicEndocrineDrive:hypoth.endocrineOutput,
   homeostaticError:hypoth.homeostaticError,
   stressDrive:metabolic.metabolicStress,
   energyAvailability:energy.supplyDemandBalance,
   glucoseAvailability:oxygen.glucosePool,
   sleepFraction:c(base.sleepCircadian.nremDrive+base.sleepCircadian.remDrive),
   arousal:brain.arousal,
   osmolarityFraction:1-hypoth.thirstDrive,
   ...input.hypothalamicPituitary
  });
  const hormones=this.hormonalNeuromodulation.step({
   dtMs:dt,
   cortisol:pituitary.cortisolDrive,
   thyroidAxis:pituitary.thyroidAxisDrive,
   gonadalAxis:pituitary.gonadalAxisDrive,
   igf1:pituitary.igf1Drive,
   vasopressin:pituitary.vasopressinDrive,
   oxytocin:pituitary.oxytocinDrive,
   dopamineUm:base.neuromodulators.dopamineUm,
   serotoninUm:base.neuromodulators.serotoninUm,
   acetylcholineUm:base.neuromodulators.acetylcholineUm,
   norepinephrineUm:base.neuromodulators.norepinephrineUm,
   stressDrive:metabolic.metabolicStress,
   attention:brain.attention,
   learningGate:brain.learningGate,
   ...input.hormonalNeuromodulation
  });
  const homeostasis=this.brainBodyHomeostasis.step({
   dtMs:dt,
   energyAvailability:energy.supplyDemandBalance,
   glucoseAvailability:oxygen.glucosePool,
   osmolarity:1-hypoth.thirstDrive,
   temperature:c(0.5+0.5*hypoth.preopticThermalDrive),
   cardiovascularControl:auto.cardiovascularControl,
   respiratoryControl:auto.respiratoryControl,
   sympatheticOutput:auto.sympatheticOutput,
   parasympatheticOutput:auto.parasympatheticOutput,
   interoceptiveSalience:inter.salienceDrive,
   hypothalamicError:hypoth.homeostaticError,
   endocrineOutput:pituitary.pituitaryOutput,
   cortisol:pituitary.cortisolDrive,
   vasopressin:pituitary.vasopressinDrive,
   thyroidAxis:pituitary.thyroidAxisDrive,
   sleepFraction:c(base.sleepCircadian.nremDrive+base.sleepCircadian.remDrive),
   metabolicStress:metabolic.metabolicStress,
   ...input.brainBodyHomeostasis
  });
  return {...base,hypothalamicPituitary:pituitary,hormonalNeuromodulation:hormones,brainBodyHomeostasis:homeostasis};
 }
 public reset():void{super.reset();this.hypothalamicPituitary.reset();this.hormonalNeuromodulation.reset();this.brainBodyHomeostasis.reset();}
 public getHypothalamicPituitary():HypothalamicPituitaryIntegrationEngine{return this.hypothalamicPituitary;}
 public getHormonalNeuromodulation():HormonalNeuromodulationEngine{return this.hormonalNeuromodulation;}
 public getBrainBodyHomeostasis():BrainBodyHomeostasisEngine{return this.brainBodyHomeostasis;}
}
function c(x:number,a=0,b=1):number{return Math.max(a,Math.min(b,x));}
