import { NeuralCircuit157to160, type OrganicBrain157to160Input, type OrganicBrain157to160State } from './NeuralCircuit157to160';
import { OrganicBodyStateEngine, type OrganicBodyState } from './OrganicBodyStateEngine';
import { InteroceptiveEncodingEngine, type InteroceptiveState } from './InteroceptiveEncodingEngine';
import { BrainBodyClosedLoopEngine, type BrainBodyClosedLoopState } from './BrainBodyClosedLoopEngine';
import { WholeOrganismHomeostasisEngine, type WholeOrganismHomeostasisState } from './WholeOrganismHomeostasisEngine';

export interface OrganicBodyInput{activity?:number;stress?:number;energyIntake?:number;fluidIntake?:number;respiratoryDrive?:number;metabolicDemand?:number;temperatureDrive?:number;autonomicOutput?:number;}
export interface OrganicBrain165to168Input extends OrganicBrain157to160Input { organicBody?:OrganicBodyInput; }
export interface OrganicBrain165to168State extends OrganicBrain157to160State{organicBody:OrganicBodyState;interoceptiveEncoding:InteroceptiveState;brainBodyClosedLoop:BrainBodyClosedLoopState;wholeOrganismHomeostasis:WholeOrganismHomeostasisState;}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export class NeuralCircuit165to168 extends NeuralCircuit157to160{
 private bodyEngine=new OrganicBodyStateEngine();
 private interoceptionEngine=new InteroceptiveEncodingEngine();
 private brainBodyEngine=new BrainBodyClosedLoopEngine();
 private organismHomeostasisEngine=new WholeOrganismHomeostasisEngine();
 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain165to168Input={}):OrganicBrain165to168State{
  const base=super.step(dt,externalInjections,input); const b=input.organicBody??{};
  const activity=c(b.activity??Math.min(1,(base.unifiedOrganicBrainRuntime?.corticalDrive??0)));
  const stress=c(b.stress??(base.amygdala?.salience??0));
  const metabolic=c(b.metabolicDemand??(1-(base.wholeSystemHomeostasis?.homeostaticReserve??1)));
  const body=this.bodyEngine.step({dtMs:dt,activity,stress,energyIntake:c(b.energyIntake??0.15),fluidIntake:c(b.fluidIntake??0.15),respiratoryDrive:c(b.respiratoryDrive??(base.neurovascular?.neurovascularResponse??0)),metabolicDemand:metabolic,temperatureDrive:c(b.temperatureDrive??stress),autonomicOutput:c(b.autonomicOutput??base.goalDecision.actionBias)});
  const intero=this.interoceptionEngine.step({dtMs:dt,body,brainHomeostasis:c(base.wholeSystemHomeostasis?.homeostaticReserve??0.8),stressSignal:stress,predictionPrecision:c(1-(base.predictiveProcessing?.globalPredictionError??0.2))});
  const loop=this.brainBodyEngine.step({dtMs:dt,body,interoception:intero,brainHomeostasis:c(base.wholeSystemHomeostasis?.homeostaticReserve??0.8),arousal:c(base.globalCognitive?.cognitiveIntegration??0.5),autonomicBias:c(base.brainBodyHomeostasis?.homeostaticStability??0.5),endocrineBias:c(base.hormonalNeuromodulation?.hormonalDrive??0.4),actionDrive:c(base.goalDecision?.actionBias??0.5)});
  const organism=this.organismHomeostasisEngine.step({dtMs:dt,body,interoception:intero,loop,brainHomeostasis:c(base.wholeSystemHomeostasis?.homeostaticReserve??0.8),metabolicSupport:c(base.unifiedOrganicBrainRuntime?.metabolicSupport??0.7),sleepState:this.isSleeping?1:0});
  return {...base,organicBody:body,interoceptiveEncoding:intero,brainBodyClosedLoop:loop,wholeOrganismHomeostasis:organism};
 }
 public reset(){super.reset();this.bodyEngine.reset();this.interoceptionEngine.reset();this.brainBodyEngine.reset();this.organismHomeostasisEngine.reset();}
}