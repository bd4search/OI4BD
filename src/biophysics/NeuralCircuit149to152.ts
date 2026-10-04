import { NeuralCircuit141to148, type OrganicBrain141to148Input, type OrganicBrain141to148State } from './NeuralCircuit141to148';
import { SourceProvenanceReliabilityEngine, type SourceProvenanceReliabilityState } from './SourceProvenanceReliabilityEngine';
import { CrossSourceCausalFusionEngine, type CrossSourceCausalFusionState } from './CrossSourceCausalFusionEngine';
import { OrganicKnowledgeAssociationEngine, type OrganicKnowledgeAssociationState } from './OrganicKnowledgeAssociationEngine';
import { UnifiedKnowledgeSubstrateEngine, type UnifiedKnowledgeSubstrateState } from './UnifiedKnowledgeSubstrateEngine';

export interface OrganicBrain149to152Input extends OrganicBrain141to148Input {
  provenance?:number; evidenceStrength?:number; sourceFreshness?:number; sourceIndependence?:number;
  causalEvidence?:number; contradiction?:number; associationCue?:number; semanticKnowledgeInput?:number;
  episodicKnowledgeInput?:number;
}
export interface OrganicBrain149to152State extends OrganicBrain141to148State {
  sourceProvenanceReliability:SourceProvenanceReliabilityState;
  crossSourceCausalFusion:CrossSourceCausalFusionState;
  organicKnowledgeAssociation:OrganicKnowledgeAssociationState;
  unifiedKnowledgeSubstrate:UnifiedKnowledgeSubstrateState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

export class NeuralCircuit149to152 extends NeuralCircuit141to148 {
  private provenanceEngine=new SourceProvenanceReliabilityEngine();
  private causalFusionEngine=new CrossSourceCausalFusionEngine();
  private associationEngine=new OrganicKnowledgeAssociationEngine();
  private substrateEngine=new UnifiedKnowledgeSubstrateEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain149to152Input={}):OrganicBrain149to152State {
    const base=super.step(dt,externalInjections,input);
    const sourceConfidence=c(input.sourceConfidence??base.webSourceLearning.sourceReliability);
    const provenance=this.provenanceEngine.step({
      dtMs:dt,web:base.webSourceLearning,fusion:base.webKnowledgeFusion,
      sourceConfidence,evidenceStrength:c(input.evidenceStrength??base.webSourceLearning.semanticGrounding),
      freshness:c(input.sourceFreshness??base.webSourceLearning.sourceStability),
      independence:c(input.sourceIndependence??base.webKnowledgeFusion.sourceAgreement),
      provenance:c(input.provenance??base.webSourceLearning.sourceStability)
    });
    const causal=this.causalFusionEngine.step({
      dtMs:dt,provenance,web:base.webKnowledgeFusion,document:base.documentKnowledgeConsolidation,
      sourceAgreement:c(input.sourceAgreement??base.webKnowledgeFusion.sourceAgreement),
      contradiction:c(input.contradiction??base.webKnowledgeFusion.conflictDetection),
      causalEvidence:c(input.causalEvidence??base.webKnowledgeFusion.crossSourceBinding)
    });
    const association=this.associationEngine.step({
      dtMs:dt,fusion:causal,memory:base.unifiedMemory,reconsolidation:base.memoryReconsolidation,
      novelty:c(input.webNovelty??base.intrinsicCuriosity.curiosityDrive),
      associationCue:c(input.associationCue??base.webKnowledgeFusion.knowledgeFusion)
    });
    const substrate=this.substrateEngine.step({
      dtMs:dt,provenance,fusion:causal,association,memory:base.unifiedMemory,
      semanticInput:c(input.semanticKnowledgeInput??base.webKnowledgeFusion.webToSemanticTransfer),
      episodicInput:c(input.episodicKnowledgeInput??base.documentKnowledgeConsolidation.episodicToSemanticTransfer)
    });
    return {...base,sourceProvenanceReliability:provenance,crossSourceCausalFusion:causal,organicKnowledgeAssociation:association,unifiedKnowledgeSubstrate:substrate};
  }

  public reset():void {
    super.reset(); this.provenanceEngine.reset(); this.causalFusionEngine.reset();
    this.associationEngine.reset(); this.substrateEngine.reset();
  }
}
