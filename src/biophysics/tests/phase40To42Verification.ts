import { VisualSensoryProcessingEngine } from '../VisualSensoryProcessingEngine';
import { AuditorySensoryProcessingEngine } from '../AuditorySensoryProcessingEngine';
import { SomatosensoryProcessingEngine } from '../SomatosensoryProcessingEngine';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(ok:boolean,msg:string)=>{if(!ok) throw new Error(msg);};

const visual=new VisualSensoryProcessingEngine();
const vLow=visual.step({dtMs:20,luminance:0.2,contrast:0.1,motion:0.1,colorContrast:0.1,spatialDetail:0.1});
const vHigh=visual.step({dtMs:20,luminance:0.9,contrast:0.9,motion:0.9,colorContrast:0.8,spatialDetail:0.9});
assert(vHigh.lgnRelay>vLow.lgnRelay,'Phase 40: stronger visual input should increase LGN relay');
assert(vHigh.v1FeatureDrive>vLow.v1FeatureDrive,'Phase 40: stronger visual features should increase V1 drive');
visual.reset(); assert(visual.getState().v1FeatureDrive===0,'Phase 40: reset');

const auditory=new AuditorySensoryProcessingEngine();
const aLow=auditory.step({dtMs:20,soundIntensity:0.1,frequency:0.2,temporalModulation:0.1,spatialCue:0.1});
const aHigh=auditory.step({dtMs:20,soundIntensity:0.9,frequency:0.8,temporalModulation:0.9,spatialCue:0.9});
assert(aHigh.auditoryNerveDrive>aLow.auditoryNerveDrive,'Phase 41: stronger sound should increase auditory nerve drive');
assert(aHigh.medialGeniculateRelay>aLow.medialGeniculateRelay,'Phase 41: stronger auditory input should reach MGB');
auditory.reset(); assert(auditory.getState().auditoryCortexDrive===0,'Phase 41: reset');

const somato=new SomatosensoryProcessingEngine();
const sLow=somato.step({dtMs:20,touch:0.1,proprioception:0.1,temperature:0.1,nociceptiveDrive:0,bodyLocation:0.5});
const sHigh=somato.step({dtMs:20,touch:0.9,proprioception:0.8,temperature:0.7,nociceptiveDrive:0.1,bodyLocation:0.5});
assert(sHigh.dorsalColumnDrive>sLow.dorsalColumnDrive,'Phase 42: stronger touch/proprioception should increase dorsal-column drive');
assert(sHigh.corticalS1Drive>sLow.corticalS1Drive,'Phase 42: stronger somatosensory input should increase S1 drive');
somato.reset(); assert(somato.getState().corticalS1Drive===0,'Phase 42: reset');

const circuit=new NeuralCircuit();
circuit.addNeuron('sensory',true,'Pyramidal');
const integrated=circuit.step(10,new Map([['sensory',0.5]]));
assert(integrated.visualSensory!==undefined,'Integrated visual state missing');
assert(integrated.auditorySensory!==undefined,'Integrated auditory state missing');
assert(integrated.somatosensory!==undefined,'Integrated somatosensory state missing');
assert(circuit.getVisualSensory().getState().v1FeatureDrive>=0,'Visual getter invalid');
circuit.reset();
assert(circuit.getAuditorySensory().getState().auditoryCortexDrive===0,'Auditory reset failed');
assert(circuit.getSomatosensory().getState().corticalS1Drive===0,'Somatosensory reset failed');

console.log('Phase 40–42 verification passed.');
