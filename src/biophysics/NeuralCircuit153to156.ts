import { NeuralCircuit149to152, type OrganicBrain149to152Input, type OrganicBrain149to152State } from './NeuralCircuit149to152';
import { PersonEncounterEngine, type PersonEncounterState } from './PersonEncounterEngine';
import { PersonOrganicMemoryEngine, type PersonOrganicMemoryState } from './PersonOrganicMemoryEngine';
import { PersonalMemoryConsolidationEngine, type PersonalMemoryConsolidationState } from './PersonalMemoryConsolidationEngine';
import { PersonEncounterMemoryIntegrationEngine, type PersonEncounterMemoryIntegrationState } from './PersonEncounterMemoryIntegrationEngine';

export interface PersonEncounterInput {
  authenticated?:boolean; identitySignal?:number; identityConfidence?:number; encounterContinuity?:number;
  identityNovelty?:number; recognitionError?:number; personalFeedback?:number; emotionalSalience?:number;
  relationshipContext?:number; socialContext?:number; memoryInterference?:number; retrievalCue?:number;
}
export interface OrganicBrain153to156Input extends OrganicBrain149to152Input { personEncounter?:PersonEncounterInput; }
export interface OrganicBrain153to156State extends OrganicBrain149to152State {
  personEncounter:PersonEncounterState;
  personOrganicMemory:PersonOrganicMemoryState;
  personalMemoryConsolidation:PersonalMemoryConsolidationState;
  personEncounterMemoryIntegration:PersonEncounterMemoryIntegrationState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
export class NeuralCircuit153to156 extends NeuralCircuit149to152 {
  private encounterEngine=new PersonEncounterEngine();
  private personMemoryEngine=new PersonOrganicMemoryEngine();
  private personalConsolidationEngine=new PersonalMemoryConsolidationEngine();
  private personMemoryIntegrationEngine=new PersonEncounterMemoryIntegrationEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain153to156Input={}):OrganicBrain153to156State {
    const base=super.step(dt,externalInjections,input);
    const p=input.personEncounter??{};
    const encounter=this.encounterEngine.step({dtMs:dt,authenticated:p.authenticated??false,identitySignal:c(p.identitySignal??base.socialPerception.agentSalience),identityConfidence:c(p.identityConfidence??base.socialPerception.affiliationSignal),encounterContinuity:c(p.encounterContinuity??base.continuousConversationContext.contextStability),novelty:c(p.identityNovelty??base.intrinsicCuriosity.curiosityDrive),recognitionError:c(p.recognitionError??base.socialPerception.socialPredictionError)});
    const personal=this.personMemoryEngine.step({dtMs:dt,encounter,memory:base.unifiedMemory,reconsolidation:base.memoryReconsolidation,social:base.socialMemoryConsolidation,interactionNovelty:c(p.identityNovelty??base.intrinsicCuriosity.curiosityDrive),personalFeedback:c(p.personalFeedback??base.socialMemoryConsolidation.relationshipMemory),emotionalSalience:c(p.emotionalSalience??base.socialPerception.emotionInference)});
    const consolidation=this.personalConsolidationEngine.step({dtMs:dt,personal,memory:base.unifiedMemory,reconsolidation:base.memoryReconsolidation,sleepConsolidation:c(base.engramConsolidation.consolidationGain),interference:c(p.memoryInterference??base.memoryReconsolidation.selectiveForgetting),retrievalCue:c(p.retrievalCue??personal.personalRetrievalGain)});
    const integration=this.personMemoryIntegrationEngine.step({dtMs:dt,encounter,personal,consolidation,relationshipContext:c(p.relationshipContext??base.socialMemoryConsolidation.relationshipMemory),socialContext:c(p.socialContext??base.socialPerception.agentSalience)});
    return {...base,personEncounter:encounter,personOrganicMemory:personal,personalMemoryConsolidation:consolidation,personEncounterMemoryIntegration:integration};
  }
  public reset(){super.reset();this.encounterEngine.reset();this.personMemoryEngine.reset();this.personalConsolidationEngine.reset();this.personMemoryIntegrationEngine.reset();}
}
