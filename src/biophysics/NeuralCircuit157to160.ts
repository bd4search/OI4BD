import { NeuralCircuit153to156, type OrganicBrain153to156Input, type OrganicBrain153to156State } from './NeuralCircuit153to156';
import { AutobiographicalMemoryEngine, type AutobiographicalMemoryState } from './AutobiographicalMemoryEngine';
import { PersonalPreferenceExperienceEngine, type PersonalPreferenceExperienceState } from './PersonalPreferenceExperienceEngine';
import { PersonalMemoryReconsolidationEngine, type PersonalMemoryReconsolidationState } from './PersonalMemoryReconsolidationEngine';
import { PersonalContinuityRecallEngine, type PersonalContinuityRecallState } from './PersonalContinuityRecallEngine';

export interface PersonalMemory2Input {
  selfRelevance?:number; eventSalience?:number; temporalCue?:number; narrativeCue?:number;
  positiveFeedback?:number; negativeFeedback?:number; contextCue?:number; novelExperience?:number;
  retrievalCue?:number; predictionError?:number; interference?:number; sleepConsolidation?:number;
  identityCue?:number;
}
export interface OrganicBrain157to160Input extends OrganicBrain153to156Input { personalMemory2?:PersonalMemory2Input; }
export interface OrganicBrain157to160State extends OrganicBrain153to156State {
  autobiographicalMemory:AutobiographicalMemoryState;
  personalPreferenceExperience:PersonalPreferenceExperienceState;
  personalMemoryReconsolidation:PersonalMemoryReconsolidationState;
  personalContinuityRecall:PersonalContinuityRecallState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export class NeuralCircuit157to160 extends NeuralCircuit153to156 {
  private autobiographicalEngine=new AutobiographicalMemoryEngine();
  private preferenceEngine=new PersonalPreferenceExperienceEngine();
  private personalReconsolidationEngine=new PersonalMemoryReconsolidationEngine();
  private continuityRecallEngine=new PersonalContinuityRecallEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain157to160Input={}):OrganicBrain157to160State {
    const base=super.step(dt,externalInjections,input);
    const p=input.personalMemory2??{};
    const autobiographical=this.autobiographicalEngine.step({
      dtMs:dt,personal:base.personOrganicMemory,consolidation:base.personalMemoryConsolidation,
      selfRelevance:c(p.selfRelevance??base.personEncounter.identityConfidence),
      eventSalience:c(p.eventSalience??base.personOrganicMemory.emotionalValenceTrace),
      temporalCue:c(p.temporalCue??base.personEncounter.encounterContinuity),
      narrativeCue:c(p.narrativeCue??base.personOrganicMemory.personalSemanticMemory)
    });
    const preference=this.preferenceEngine.step({
      dtMs:dt,personal:base.personOrganicMemory,memory:base.unifiedMemory,
      positiveFeedback:c(p.positiveFeedback??base.personOrganicMemory.preferenceLearning),
      negativeFeedback:c(p.negativeFeedback??base.memoryReconsolidation.selectiveForgetting),
      contextCue:c(p.contextCue??base.personEncounterMemoryIntegration.relationshipContextBinding),
      novelExperience:c(p.novelExperience??base.intrinsicCuriosity.curiosityDrive)
    });
    const reconsolidation=this.personalReconsolidationEngine.step({
      dtMs:dt,autobiographical,preference,personal:base.personOrganicMemory,
      globalReconsolidation:base.memoryReconsolidation,
      retrievalCue:c(p.retrievalCue??base.personOrganicMemory.personalRetrievalGain),
      predictionError:c(p.predictionError??base.predictiveProcessing.globalPredictionError),
      interference:c(p.interference??base.memoryReconsolidation.selectiveForgetting),
      sleepConsolidation:c(p.sleepConsolidation??base.engramConsolidation.consolidationGain)
    });
    const recall=this.continuityRecallEngine.step({
      dtMs:dt,autobiographical,preference,reconsolidation,
      personal:base.personOrganicMemory,
      retrievalCue:c(p.retrievalCue??base.personOrganicMemory.personalRetrievalGain),
      temporalCue:c(p.temporalCue??base.personEncounter.encounterContinuity),
      identityCue:c(p.identityCue??base.personEncounter.identityConfidence)
    });
    return {...base,autobiographicalMemory:autobiographical,personalPreferenceExperience:preference,personalMemoryReconsolidation:reconsolidation,personalContinuityRecall:recall};
  }
  public reset(){super.reset();this.autobiographicalEngine.reset();this.preferenceEngine.reset();this.personalReconsolidationEngine.reset();this.continuityRecallEngine.reset();}
}