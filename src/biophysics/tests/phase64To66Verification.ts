import { MultisensoryIntegrationEngine } from '../MultisensoryIntegrationEngine';
import { BodySpatialRepresentationEngine } from '../BodySpatialRepresentationEngine';
import { SensorimotorPredictionEngine } from '../SensorimotorPredictionEngine';
import { NeuralCircuit64to66 } from '../NeuralCircuit64to66';

const assert=(v:boolean,m:string):void=>{if(!v)throw new Error(m);};

const multisensory=new MultisensoryIntegrationEngine();
const m0=multisensory.getState();
const m1=multisensory.step({
  dtMs:20,visual:.9,auditory:.8,somatosensory:.7,vestibular:.6,olfactory:.4,gustatory:.5,nociceptive:.2,
  attentionGain:1,visualPredictionError:.1,auditoryTemporalDrive:.8,vestibularPredictionError:.1,interoceptiveSalience:.5
});
assert(m1.integratedPercept>m0.integratedPercept,'Phase 64: multisensory evidence must increase integrated percept');
assert(m1.salienceWeightedIntegration>0,'Phase 64: salience-weighted integration missing');
multisensory.reset();
assert(multisensory.getState().integratedPercept===0,'Phase 64: reset failed');

const body=new BodySpatialRepresentationEngine();
const b0=body.getState();
const b1=body.step({
  dtMs:20,visualBodyEvidence:.8,somatosensoryBodyEvidence:.9,proprioception:.85,vestibularOrientation:.55,
  vestibularStability:.9,nociceptiveBodySignal:.1,interoceptiveBodySignal:.7,somatotopicPrecision:.9,
  multisensoryCoherence:.85,attentionGain:1
});
assert(b1.bodySchema>b0.bodySchema,'Phase 65: body evidence must increase body schema');
assert(b1.sensorimotorBodyState>0,'Phase 65: sensorimotor body state missing');
body.reset();
assert(body.getState().bodySchema===0,'Phase 65: reset failed');

const sensorimotor=new SensorimotorPredictionEngine();
const sm0=sensorimotor.getState();
const sm1=sensorimotor.step({
  dtMs:20,motorCommand:.8,corticospinalDrive:.75,executionConfidence:.8,cerebellarPredictionError:.35,
  cerebellarCorrection:.25,basalGangliaSelection:.8,sensoryIntegratedState:.7,bodyState:.8,
  vestibularState:.6,proprioception:.75,nociceptiveState:.1,predictiveMotorState:.7,attentionGain:1
});
assert(sm1.efferenceCopy>sm0.efferenceCopy,'Phase 66: motor command must create efference copy');
assert(sm1.sensorimotorPredictionError>0,'Phase 66: sensory consequence error must be represented');
assert(sm1.correctiveDrive>0,'Phase 66: prediction error must create corrective drive');
sensorimotor.reset();
assert(sensorimotor.getState().efferenceCopy===0,'Phase 66: reset failed');

const circuit=new NeuralCircuit64to66();
const integrated=circuit.step(20,new Map(),{
  gustatory:{sweet:.7,umami:.6},
  vestibular:{yaw:.5,pitch:.2,roll:.1},
  nociceptive:{thermal:.2,mechanical:.3,tissueThreat:.2},
  multisensory:{visual:.8,auditory:.7,somatosensory:.8,vestibular:.7,interoceptiveSalience:.6},
  bodySpatial:{visualBodyEvidence:.8,somatosensoryBodyEvidence:.8,proprioception:.8,vestibularOrientation:.55,vestibularStability:.9,multisensoryCoherence:.8},
  sensorimotor:{motorCommand:.7,corticospinalDrive:.7,executionConfidence:.8,basalGangliaSelection:.7,sensoryIntegratedState:.7,bodyState:.7,proprioception:.7,attentionGain:1}
});
assert(integrated.multisensory.integratedPercept>0,'Integrated Phase 64 state missing');
assert(integrated.bodySpatial.bodySchema>0,'Integrated Phase 65 state missing');
assert(integrated.sensorimotor.efferenceCopy>0,'Integrated Phase 66 state missing');
assert(integrated.sensorimotor.correctiveDrive>=0,'Integrated Phase 66 corrective state missing');

circuit.reset();
const resetState=circuit.step(1);
assert(resetState.multisensory.integratedPercept<.01,'Integrated Phase 64 reset failed');
assert(resetState.bodySpatial.bodySchema<.01,'Integrated Phase 65 reset failed');
assert(resetState.sensorimotor.efferenceCopy<.01,'Integrated Phase 66 reset failed');

console.log('Phase 64-66 verification passed.');
