import { GustatoryProcessingEngine } from './GustatoryProcessingEngine';
import { VestibularProcessingEngine } from './VestibularProcessingEngine';
import { NociceptiveProcessingEngine } from './NociceptiveProcessingEngine';
import { NeuralCircuit61to63 } from './NeuralCircuit61to63';

export interface Sensory61to63TestResult {
 gustatory:boolean; vestibular:boolean; nociceptive:boolean; integration:boolean; reset:boolean; executionLog:string;
}
export function runSensory61to63Harness():Sensory61to63TestResult {
 const log:string[]=[];
 const g=new GustatoryProcessingEngine();
 const g0=g.getState().tasteIntensity; const g1=g.step({dtMs:20,sweet:1,salty:.1,sour:.1,bitter:0,umami:.7,trigeminalChemosensory:0,attentionGain:1,prediction:0,satiety:0}).tasteIntensity;
 const gustatory=g1>g0;
 log.push(`Phase 61 gustatory intensity: ${g0.toFixed(3)} -> ${g1.toFixed(3)} [${gustatory?'PASS':'FAIL'}]`);
 const v=new VestibularProcessingEngine();
 const v0=v.getState().angularVelocity; const v1=v.step({dtMs:20,yaw:1,pitch:.3,roll:.2,linearAcceleration:.4,gravityReference:.5,visualMotion:.2,proprioception:.4,attentionGain:1,prediction:.5}).angularVelocity;
 const vestibular=v1>v0 && v.getState().vestibularCerebellarDrive>0;
 log.push(`Phase 62 vestibular angular velocity: ${v0.toFixed(3)} -> ${v1.toFixed(3)} [${vestibular?'PASS':'FAIL'}]`);
 const n=new NociceptiveProcessingEngine();
 const n0=n.getState().painIntensity; const n1=n.step({dtMs:20,thermal:.8,mechanical:.7,chemical:.5,tissueThreat:.8,attentionGain:1,amygdalaSalience:.7,descendingInhibition:.1,prediction:0}).painIntensity;
 const nociceptive=n1>n0 && n.getState().protectiveMotorDrive>0;
 log.push(`Phase 63 nociceptive intensity: ${n0.toFixed(3)} -> ${n1.toFixed(3)} [${nociceptive?'PASS':'FAIL'}]`);
 const circuit=new NeuralCircuit61to63();
 const integrated=circuit.step(10,new Map(),{
  gustatory:{sweet:1,umami:.8},
  vestibular:{yaw:.7,pitch:.2,roll:.1},
  nociceptive:{thermal:.7,mechanical:.5,tissueThreat:.6}
 });
 const integration=integrated.gustatory.insularTasteDrive>0 && integrated.vestibular.vestibularCerebellarDrive>0 && integrated.nociceptive.corticalPainSalience>0;
 log.push(`Integrated 61-63 state: [${integration?'PASS':'FAIL'}]`);
 circuit.reset();
 const resetState=circuit.step(1);
 const reset=resetState.gustatory.tasteIntensity<.01 && resetState.vestibular.angularVelocity<.01 && resetState.nociceptive.painIntensity<.01;
 log.push(`Integrated reset: [${reset?'PASS':'FAIL'}]`);
 return {gustatory,vestibular,nociceptive,integration,reset,executionLog:log.join('\n')};
}
