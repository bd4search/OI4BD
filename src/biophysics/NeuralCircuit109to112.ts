import { NeuralCircuit105to108, type OrganicBrain105to108Input, type OrganicBrain105to108State } from './NeuralCircuit105to108';
import { DistributedEngramEngine, type DistributedEngramState } from './DistributedEngramEngine';
import { EngramConsolidationEngine, type EngramConsolidationState } from './EngramConsolidationEngine';
import { MemoryConsolidationReplayEngine, type MemoryConsolidationState } from './MemoryConsolidationReplayEngine';
import { EngramNetworkIntegrationEngine, type EngramNetworkIntegrationState } from './EngramNetworkIntegrationEngine';

export interface OrganicBrain109to112Input extends OrganicBrain105to108Input {
  memoryLearningDrive?:number;
  sleepState?:'Wake'|'NREM'|'REM';
  retrievalCue?:number;
}
export interface OrganicBrain109to112State extends OrganicBrain105to108State {
  distributedEngram:DistributedEngramState;
  engramConsolidation:EngramConsolidationState;
  memoryReplay:MemoryConsolidationState;
  engramNetworkIntegration:EngramNetworkIntegrationState;
}
const c=(x:number)=>Math.max(0,Math.min(1,x));
export class NeuralCircuit109to112 extends NeuralCircuit105to108{
 private engramEngine=new DistributedEngramEngine();
 private consolidationEngine=new EngramConsolidationEngine();
 private replayEngine=new MemoryConsolidationReplayEngine();
 private integrationEngine=new EngramNetworkIntegrationEngine();

 public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain109to112Input={}):OrganicBrain109to112State{
  const base=super.step(dt,externalInjections,input);
  const sleep=input.sleepState??(base.globalBrainStateTransition.sleepDrive>base.globalBrainStateTransition.remDrive?'NREM':'Wake');
  const memoryDrive=c(input.memoryLearningDrive??base.predictiveProcessing.learningDrive);
  const replay=this.replayEngine.step({
   dtMs:dt,sleepState:sleep,slowWaveActivity:sleep==='NREM'?0.75:0.18,
   spindleDrive:sleep==='NREM'?0.68:0.16,hippocampalDrive:c(base.episodicMemory.episodicStrength),
   corticalContext:c(base.globalCognitive.cognitiveIntegration),episodicStrength:c(base.episodicMemory.episodicStrength),
   memoryTrace:c(base.forgettingReconsolidation.memoryStability),plasticityGate:c(base.molecularSignalTransduction.molecularMemoryTrace),
   neuromodulatorySupport:c(base.unifiedOrganicBrainRuntime.affectiveDrive)
  });
  const engram=this.engramEngine.step({dtMs:dt,connectome:base.distributedConnectome,learningDrive:memoryDrive,sleepConsolidation:replay.consolidationGain,retrievalCue:input.retrievalCue});
  const consolidation=this.consolidationEngine.step({dtMs:dt,engram,replay,plasticityGate:c(base.molecularSignalTransduction.molecularMemoryTrace),neuromodulatorySupport:c(base.unifiedOrganicBrainRuntime.affectiveDrive)});
  const integration=this.integrationEngine.step({dtMs:dt,connectome:base.distributedConnectome,engram,consolidation,cellularHealth:c(base.cellularPopulationIntegration.populationHealth)});
  return {...base,distributedEngram:engram,engramConsolidation:consolidation,memoryReplay:replay,engramNetworkIntegration:integration};
 }
 public reset():void{super.reset();this.engramEngine.reset();this.consolidationEngine.reset();this.replayEngine.reset();this.integrationEngine.reset();}
 public getDistributedEngram():DistributedEngramEngine{return this.engramEngine;}
}
