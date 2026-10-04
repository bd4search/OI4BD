import { NeuralCircuit165to168, type OrganicBrain165to168Input, type OrganicBrain165to168State } from './NeuralCircuit165to168';
import { ExternalWorldStateEngine, type ExternalWorldState } from './ExternalWorldStateEngine';
import { MultisensoryWorldFusionEngine, type MultisensoryWorldState } from './MultisensoryWorldFusionEngine';
import { ContinuousWorldLoopEngine, type ContinuousWorldLoopState } from './ContinuousWorldLoopEngine';
import { EmbodiedWorldIntegrationEngine, type EmbodiedWorldIntegrationState } from './EmbodiedWorldIntegrationEngine';

export interface ExternalWorldInput{visual?:number;auditory?:number;tactile?:number;vestibular?:number;olfactory?:number;gustatory?:number;nociceptive?:number;novelty?:number;threat?:number;actionImpact?:number;}
export interface OrganicBrain169to172Input extends OrganicBrain165to168Input{externalWorld?:ExternalWorldInput;}
export interface OrganicBrain169to172State extends OrganicBrain165to168State{externalWorld:ExternalWorldState;multisensoryWorldFusion:MultisensoryWorldState;continuousWorldLoop:ContinuousWorldLoopState;embodiedWorldIntegration:EmbodiedWorldIntegrationState;}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export class NeuralCircuit169to172 extends NeuralCircuit165to168{
 private externalWorldEngine=new ExternalWorldStateEngine();
 private worldFusionEngine=new MultisensoryWorldFusionEngine();
 private continuousWorldLoopEngine=new ContinuousWorldLoopEngine();
 private embodiedWorldEngine=new EmbodiedWorldIntegrationEngine();
 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain169to172Input={}):OrganicBrain169to172State{
  const base=super.step(dt,externalInjections,input);const w=input.externalWorld??{};
  const action=c(base.goalDecision?.actionBias??0.3), motor=c(base.cerebellarMotor?.motorCorrection??0.3);
  const world=this.externalWorldEngine.step({dtMs:dt,visual:w.visual,auditory:w.auditory,tactile:w.tactile,vestibular:w.vestibular,olfactory:w.olfactory,gustatory:w.gustatory,nociceptive:w.nociceptive,novelty:w.novelty,threat:w.threat,actionImpact:action});
  const fusion=this.worldFusionEngine.step({dtMs:dt,world,thalamicGate:c(base.thalamocortical?.sensoryGate??0.8),attention:c(base.globalCognitive?.cognitiveIntegration??0.5),predictionPrecision:c(1-(base.predictiveProcessing?.globalPredictionError??0.2))});
  const loop=this.continuousWorldLoopEngine.step({dtMs:dt,world,fusion,actionSelection:action,motorCorrection:motor,bodyResponse:c(base.brainBodyClosedLoop?.bodyResponse??0.3),curiosity:c(base.intrinsicCuriosity?.curiosityDrive??0.3)});
  const embodied=this.embodiedWorldEngine.step({dtMs:dt,world,fusion,loop,body:base.organicBody,brainIntegration:c(base.unifiedOrganicBrainRuntime?.crossScaleCoherence??0.5),bodyIntegration:c(base.wholeOrganismHomeostasis?.organismicIntegration??0.5)});
  return {...base,externalWorld:world,multisensoryWorldFusion:fusion,continuousWorldLoop:loop,embodiedWorldIntegration:embodied};
 }
 public reset(){super.reset();this.externalWorldEngine.reset();this.worldFusionEngine.reset();this.continuousWorldLoopEngine.reset();this.embodiedWorldEngine.reset();}
}