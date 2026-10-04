import { Retina } from '../Retina';
import { Cochlea } from '../Cochlea';
import { SpinalCord } from '../SpinalCord';
import { NeuromuscularJunction } from '../NeuromuscularJunction';
import { Muscle } from '../Muscle';
import { CorpusCallosum } from '../CorpusCallosum';
import { OrganicBrain } from '../OrganicBrain';

const bounded=(x:number)=>Number.isFinite(x)&&x>=-1e-9&&x<=1+1e-9;
const retina=new Retina(), cochlea=new Cochlea(), spinal=new SpinalCord(), nmu=new NeuromuscularJunction(), muscle=new Muscle(), callosum=new CorpusCallosum();

for(let i=0;i<1500;i++){
  const r=retina.step(1,0.8,0.35);
  const c=cochlea.step(1,0.7,0.72);
  const s=spinal.step(1,0.6,0.75,0.1);
  const j=nmu.step(1,s.motorNeuronDrive,0.8);
  const m=muscle.step(1,j.endplatePotential,0.75);
  const cc=callosum.step(1,0.65,0.55,0.8);
  for(const v of [r.opticNerveDrive,c.auditoryNerveDrive,s.motorNeuronDrive,j.endplatePotential,m.force,cc.bilateralCoherence]) if(!bounded(v)) throw new Error('Peripheral substrate out of bounds');
}
const before=muscle.getState().force;
if(before<=0) throw new Error('Motor chain did not produce force');
retina.reset(); cochlea.reset(); spinal.reset(); nmu.reset(); muscle.reset(); callosum.reset();
if(retina.getState().opticNerveDrive!==0||cochlea.getState().auditoryNerveDrive!==0||spinal.getState().motorNeuronDrive!==0||nmu.getState().endplatePotential!==0||muscle.getState().force!==0||callosum.getState().leftToRight!==0) throw new Error('Peripheral reset failed');
const brain=new OrganicBrain();
for(let i=0;i<600;i++){
  const state=brain.step(1,new Map([
    ['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6],
  ]),0.1,0.75);
  for(const v of [state.retinaState.opticNerveDrive,state.cochleaState.auditoryNerveDrive,state.spinalCordState.motorNeuronDrive,state.neuromuscularJunctionState.endplatePotential,state.muscleState.force,state.corpusCallosumState.bilateralCoherence]) if(!bounded(v)) throw new Error('Integrated peripheral state out of bounds');
}
const integrated=brain.step(1,new Map([['Visual_Afferent',8],['Auditory_Afferent',7],['Somatosensory_Afferent',6]]),0.1,0.75);
if(integrated.retinaState.opticNerveDrive<=0||integrated.cochleaState.auditoryNerveDrive<=0) throw new Error('OrganicBrain peripheral sensory transduction did not propagate');
if(integrated.muscleState.force<=0) throw new Error('OrganicBrain motor chain did not reach muscle force');
brain.reset();
const resetBrain=brain.step(1,new Map(),0,0);
const freshBrain=new OrganicBrain();
const freshBaseline=freshBrain.step(1,new Map(),0,0);
const resetEquivalent=(a:number,b:number,tolerance=1e-9)=>
  Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tolerance;
// OrganicBrain contains physiological baseline activity (for example retinal
// background adaptation), so reset is validated against a fresh baseline rather
// than an artificial all-zero state.
if(!resetEquivalent(resetBrain.retinaState.opticNerveDrive,freshBaseline.retinaState.opticNerveDrive)||
   !resetEquivalent(resetBrain.cochleaState.auditoryNerveDrive,freshBaseline.cochleaState.auditoryNerveDrive)||
   !resetEquivalent(resetBrain.spinalCordState.motorNeuronDrive,freshBaseline.spinalCordState.motorNeuronDrive)||
   !resetEquivalent(resetBrain.neuromuscularJunctionState.endplatePotential,freshBaseline.neuromuscularJunctionState.endplatePotential)||
   !resetEquivalent(resetBrain.muscleState.force,freshBaseline.muscleState.force)) {
  throw new Error('OrganicBrain peripheral reset failed to reproduce fresh baseline');
}
console.log('P1 peripheral sensorimotor verification: GREEN');
