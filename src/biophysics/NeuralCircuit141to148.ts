import { NeuralCircuit133to136, type OrganicBrain133to136Input, type OrganicBrain133to136State } from './NeuralCircuit133to136';
import { WholeDocumentLearningEngine, type WholeDocumentLearningState } from './WholeDocumentLearningEngine';
import { PdfWholeBookIntegrationEngine, type PdfWholeBookIntegrationState } from './PdfWholeBookIntegrationEngine';
import { DocumentKnowledgeConsolidationEngine, type DocumentKnowledgeConsolidationState } from './DocumentKnowledgeConsolidationEngine';
import { WholePdfLearningIntegrationEngine, type WholePdfLearningIntegrationState } from './WholePdfLearningIntegrationEngine';
import { WebSourceLearningEngine, type WebSourceLearningState } from './WebSourceLearningEngine';
import { WebKnowledgeFusionEngine, type WebKnowledgeFusionState } from './WebKnowledgeFusionEngine';
import { WorldLearningIntegrationEngine, type WorldLearningIntegrationState } from './WorldLearningIntegrationEngine';

export interface OrganicBrain141to148Input extends OrganicBrain133to136Input {
  documentChunkProgress?:number; documentSectionProgress?:number; documentNovelty?:number;
  documentSemanticConsistency?:number; documentCrossReference?:number; documentSleepConsolidation?:number;
  pageProgress?:number; chapterProgress?:number; tableFigureSignal?:number; crossPageCue?:number;
  sourceConfidence?:number; webContentCoverage?:number; webNovelty?:number; webSemanticQuality?:number;
  sourceAgreement?:number; sourceConflict?:number; sourceDiversity?:number; worldUncertainty?:number;
}
export interface OrganicBrain141to148State extends OrganicBrain133to136State {
  wholeDocumentLearning:WholeDocumentLearningState;
  pdfWholeBookIntegration:PdfWholeBookIntegrationState;
  documentKnowledgeConsolidation:DocumentKnowledgeConsolidationState;
  wholePdfLearningIntegration:WholePdfLearningIntegrationState;
  webSourceLearning:WebSourceLearningState;
  webKnowledgeFusion:WebKnowledgeFusionState;
  worldLearningIntegration:WorldLearningIntegrationState;
}
const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));

export class NeuralCircuit141to148 extends NeuralCircuit133to136 {
  private documentEngine=new WholeDocumentLearningEngine();
  private pdfEngine=new PdfWholeBookIntegrationEngine();
  private documentConsolidationEngine=new DocumentKnowledgeConsolidationEngine();
  private wholePdfEngine=new WholePdfLearningIntegrationEngine();
  private webEngine=new WebSourceLearningEngine();
  private fusionEngine=new WebKnowledgeFusionEngine();
  private worldEngine=new WorldLearningIntegrationEngine();

  public step(dt:number,externalInjections:Map<string,number>=new Map(),input:OrganicBrain141to148Input={}):OrganicBrain141to148State {
    const base=super.step(dt,externalInjections,input);
    const progress=c(input.documentChunkProgress??base.languageLearning.languageKnowledgeRetention);
    const sections=c(input.documentSectionProgress??base.continuousConversationContext.contextCompression);
    const novelty=c(input.documentNovelty??base.intrinsicCuriosity.curiosityDrive);
    const semantic=c(input.documentSemanticConsistency??base.unifiedMemory.semantic);
    const cross=c(input.documentCrossReference??base.unifiedMemory.crossMemoryCoherence);
    const sleep=c(input.documentSleepConsolidation??base.engramConsolidation.consolidationGain);

    const document=this.documentEngine.step({dtMs:dt,memory:base.unifiedMemory,socialMemory:base.socialMemoryConsolidation,chunkProgress:progress,sectionProgress:sections,novelty,semanticConsistency:semantic,crossReference:cross,sleepConsolidation:sleep});
    const book=this.pdfEngine.step({dtMs:dt,document,memory:base.unifiedMemory,pageProgress:c(input.pageProgress??progress),sectionProgress:sections,chapterProgress:c(input.chapterProgress??sections),tableFigureSignal:c(input.tableFigureSignal??semantic),crossPageCue:c(input.crossPageCue??cross)});
    const consolidation=this.documentConsolidationEngine.step({dtMs:dt,document,book,reconsolidation:base.memoryReconsolidation,sleep,sourceConfidence:c(input.sourceConfidence??base.conversationKnowledgeAdaptation.sourceReliability)});
    const wholePdf=this.wholePdfEngine.step({dtMs:dt,document,book,consolidation,ingestionProgress:progress});

    const web=this.webEngine.step({dtMs:dt,memory:base.unifiedMemory,pdf:wholePdf,contentCoverage:c(input.webContentCoverage??progress),sourceConfidence:c(input.sourceConfidence??.75),novelty:c(input.webNovelty??novelty),semanticQuality:c(input.webSemanticQuality??semantic)});
    const fusion=this.fusionEngine.step({dtMs:dt,web,memory:base.unifiedMemory,document:consolidation,sourceAgreement:c(input.sourceAgreement??.75),sourceConflict:c(input.sourceConflict??.15)});
    const world=this.worldEngine.step({dtMs:dt,web,fusion,social:base.socialMemoryConsolidation,sourceDiversity:c(input.sourceDiversity??.7),uncertainty:c(input.worldUncertainty??base.intrinsicCuriosity.uncertainty),curiosityDrive:c(base.intrinsicCuriosity.curiosityDrive)});
    return {...base,wholeDocumentLearning:document,pdfWholeBookIntegration:book,documentKnowledgeConsolidation:consolidation,wholePdfLearningIntegration:wholePdf,webSourceLearning:web,webKnowledgeFusion:fusion,worldLearningIntegration:world};
  }

  public reset():void {
    super.reset();
    this.documentEngine.reset();this.pdfEngine.reset();this.documentConsolidationEngine.reset();this.wholePdfEngine.reset();
    this.webEngine.reset();this.fusionEngine.reset();this.worldEngine.reset();
  }
}
