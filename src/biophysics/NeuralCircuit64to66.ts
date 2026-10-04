import { NeuralCircuit61to63, type Circuit61to63State, type Sensory61to63Input } from './NeuralCircuit61to63';
import { MultisensoryIntegrationEngine, type MultisensoryIntegrationInput, type MultisensoryIntegrationState } from './MultisensoryIntegrationEngine';
import { BodySpatialRepresentationEngine, type BodySpatialRepresentationInput, type BodySpatialRepresentationState } from './BodySpatialRepresentationEngine';
import { SensorimotorPredictionEngine, type SensorimotorPredictionInput, type SensorimotorPredictionState } from './SensorimotorPredictionEngine';

export interface Sensory64to66Input extends Sensory61to63Input {
  multisensory?: Partial<Omit<MultisensoryIntegrationInput,'dtMs'>>;
  bodySpatial?: Partial<Omit<BodySpatialRepresentationInput,'dtMs'>>;
  sensorimotor?: Partial<Omit<SensorimotorPredictionInput,'dtMs'>>;
}

export interface Circuit64to66State extends Circuit61to63State {
  multisensory:MultisensoryIntegrationState;
  bodySpatial:BodySpatialRepresentationState;
  sensorimotor:SensorimotorPredictionState;
}

export class NeuralCircuit64to66 extends NeuralCircuit61to63 {
  private multisensory=new MultisensoryIntegrationEngine();
  private bodySpatial=new BodySpatialRepresentationEngine();
  private sensorimotor=new SensorimotorPredictionEngine();

  public step(dt:number, externalInjections:Map<string,number>=new Map(), sensory:Sensory64to66Input={}):Circuit64to66State {
    const base=super.step(dt,externalInjections,sensory);
    const m=this.multisensory.step({
      dtMs:dt,
      visual:base.visualSensory.v1FeatureDrive,
      auditory:base.auditorySensory.auditoryCortexDrive,
      somatosensory:base.somatosensory.corticalS1Drive,
      vestibular:(base.vestibular.vestibuloOcularDrive+base.vestibular.vestibulospinalDrive)/2,
      olfactory:base.olfactory.limbicAssociationDrive,
      gustatory:base.gustatory.insularTasteDrive,
      nociceptive:base.nociceptive.corticalPainSalience,
      attentionGain:base.brainStateControl.attention,
      visualPredictionError:base.visualSensory.visualPredictionError,
      auditoryTemporalDrive:base.auditorySensory.temporalFeatureDrive,
      vestibularPredictionError:base.vestibular.vestibularPredictionError,
      interoceptiveSalience:base.interoceptiveSalience.salienceDrive,
      ...sensory.multisensory
    });
    const b=this.bodySpatial.step({
      dtMs:dt,
      visualBodyEvidence:base.visualSensory.v1FeatureDrive,
      somatosensoryBodyEvidence:base.somatosensory.corticalS1Drive,
      proprioception:base.somatosensory.proprioceptiveFeatureDrive,
      vestibularOrientation:base.vestibular.headOrientation,
      vestibularStability:base.vestibular.balanceStability,
      nociceptiveBodySignal:base.nociceptive.painIntensity,
      interoceptiveBodySignal:base.interoceptiveSalience.insulaInteroception,
      somatotopicPrecision:base.somatosensory.somatotopicPrecision,
      multisensoryCoherence:m.crossmodalCongruence,
      attentionGain:base.brainStateControl.attention,
      ...sensory.bodySpatial
    });
    const sm=this.sensorimotor.step({
      dtMs:dt,
      motorCommand:base.motorSystem.motorCommand,
      corticospinalDrive:base.motorSystem.corticospinalDrive,
      executionConfidence:base.motorSystem.executionConfidence,
      cerebellarPredictionError:base.cerebellarMotor.predictionError,
      cerebellarCorrection:base.motorSystem.cerebellarCorrection,
      basalGangliaSelection:base.basalGanglia.actionSelection,
      sensoryIntegratedState:m.integratedPercept,
      bodyState:b.sensorimotorBodyState,
      vestibularState:(base.vestibular.vestibuloOcularDrive+base.vestibular.vestibulospinalDrive)/2,
      proprioception:base.somatosensory.proprioceptiveFeatureDrive,
      nociceptiveState:base.nociceptive.painIntensity,
      predictiveMotorState:base.predictiveProcessing.motorPrediction,
      attentionGain:base.brainStateControl.attention,
      ...sensory.sensorimotor
    });
    return {...base,multisensory:m,bodySpatial:b,sensorimotor:sm};
  }

  public reset():void {
    super.reset();
    this.multisensory.reset();
    this.bodySpatial.reset();
    this.sensorimotor.reset();
  }
  public getMultisensory():MultisensoryIntegrationEngine{return this.multisensory;}
  public getBodySpatial():BodySpatialRepresentationEngine{return this.bodySpatial;}
  public getSensorimotor():SensorimotorPredictionEngine{return this.sensorimotor;}
}
