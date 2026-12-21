import { OrganicBrain, type OrganicBrainState } from './OrganicBrain';
import { LanguageSemanticProcessingEngine, type LanguageSemanticState } from './LanguageSemanticProcessingEngine';
import { SocialMentalizingEngine, type SocialMentalizingState } from './SocialMentalizingEngine';
import { PredictiveProcessingEngine, type PredictiveProcessingState } from './PredictiveProcessingEngine';
import { ExecutiveControlEngine, type ExecutiveControlState } from './ExecutiveControlEngine';
import { WholeBrainIntegrationLayer2Engine, type WholeBrainIntegrationLayer2State } from './WholeBrainIntegrationLayer2Engine';

export interface WholeBrainIntegrationLayer2RuntimeState extends OrganicBrainState {
  languageSemanticState: LanguageSemanticState;
  socialMentalizingState: SocialMentalizingState;
  predictiveProcessingState: PredictiveProcessingState;
  executiveControlState: ExecutiveControlState;
  wholeBrainIntegrationLayer2State: WholeBrainIntegrationLayer2State;
}

const c=(x:number)=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));
const signal=(source:any,key:string,fallback=0)=>c(Number(source?.[key] ?? fallback));

export class WholeBrainIntegrationLayer2Runtime {
  private readonly brain=new OrganicBrain();
  private readonly language=new LanguageSemanticProcessingEngine();
  private readonly social=new SocialMentalizingEngine();
  private readonly predictive=new PredictiveProcessingEngine();
  private readonly executive=new ExecutiveControlEngine();
  private readonly layer2=new WholeBrainIntegrationLayer2Engine();
  private recurrentFeedback=0;

  public step(dt:number, sensory:Map<string,number>=new Map(), riskDrive=0, goal=0.8, personEncounter:any={}):WholeBrainIntegrationLayer2RuntimeState {
    const base=this.brain.step(dt,sensory,riskDrive,goal,personEncounter);
    const visual=c(Math.abs(sensory.get('Visual_Afferent')??0)/10);
    const auditory=c(Math.abs(sensory.get('Auditory_Afferent')??0)/10);
    const socialCue=signal(personEncounter,'socialCue',0);
    const languageCue=signal(personEncounter,'languageCue',auditory);
    const socialOutcome=signal(personEncounter,'outcome',0.5);
    const memory=c(base.cognitiveMemoryState.stats.successfulRetrievals/Math.max(1,base.cognitiveMemoryState.stats.retrievals));

    const language=this.language.step({
      dtMs:dt,auditoryDrive:auditory,visualOrthographicDrive:visual,lexicalCue:languageCue,
      memoryContext:c(base.wholeBrainIntegrationState.memoryContext),
      workspaceBroadcast:c(base.cognitiveMemoryState.workingDynamics.broadcastReadiness),
      attention:c(base.thalamocorticalGating),
      recurrentCortex:c(base.corticalColumnNetworkState.functionalIntegration),
      goalStrength:c(.85*goal+.15*this.recurrentFeedback),
    });
    const social=this.social.step({
      dtMs:dt,sensorySocialCue:socialCue,languageContext:language.contextualMeaning,
      defaultModeDrive:memory,prefrontalControl:c(base.corticalColumnNetworkState.areas.PFC.output),
      amygdalaSalience:c(base.amygdalaState.salienceArousal),attention:c(base.thalamocorticalGating),
      memoryContext:memory,selfRelevance:c(base.amygdalaState.salienceArousal),externalOutcome:socialOutcome,
    });
    const predictive=this.predictive.step({
      dtMs:dt,sensoryEvidence:c(base.wholeBrainIntegrationState.perceptionIntegration),
      interoceptiveState:c(.5*signal(base.hypothalamusState,'energySatietyLevel')+.5*signal(base.brainstemState,'arousal')),
      socialContext:social.socialDecisionContext,languageState:language.semanticActivation,
      motorCommand:c(base.wholeBrainIntegrationState.actionReadiness),
      recurrentCortex:c(base.corticalColumnNetworkState.functionalIntegration),
      attention:c(base.thalamocorticalGating),amygdalaSalience:c(base.amygdalaState.salienceArousal),
      globalBroadcast:c(.85*base.cognitiveMemoryState.workingDynamics.broadcastReadiness+.15*this.recurrentFeedback),
    });
    const executive=this.executive.step({
      dtMs:dt,goalDrive:c(goal),actionUrgency:c(base.basalGangliaState.thalamicDisinhibition),
      threat:c(riskDrive),predictionError:predictive.globalPredictionError,
      workingMemory:c(base.cognitiveMemoryState.workingDynamics.workingMemoryStability),
      attention:c(base.thalamocorticalGating),
      taskDemand:c(Math.max(base.wholeBrainIntegrationState.perceptionIntegration,base.amygdalaState.salienceArousal)),
    });
    const layer2=this.layer2.step({
      dtMs:dt,language,social,predictive,executive,wholeBrain:base.wholeBrainIntegrationState,
      memoryContext:c(base.wholeBrainIntegrationState.memoryContext),
      emotionSalience:c(base.amygdalaState.salienceArousal),
      workspaceBroadcast:c(base.cognitiveMemoryState.workingDynamics.broadcastReadiness),
      actionReadiness:c(.85*base.wholeBrainIntegrationState.actionReadiness+.15*this.recurrentFeedback),
    });
    this.recurrentFeedback=layer2.integrationGain;
    return {...base,languageSemanticState:language,socialMentalizingState:social,predictiveProcessingState:predictive,executiveControlState:executive,wholeBrainIntegrationLayer2State:layer2};
  }

  public getBrain():OrganicBrain{return this.brain;}
  public getWholeBrainIntegrationLayer2():WholeBrainIntegrationLayer2Engine{return this.layer2;}
  public reset():void{this.brain.reset();this.language.reset();this.social.reset();this.predictive.reset();this.executive.reset();this.layer2.reset();this.recurrentFeedback=0;}
}
