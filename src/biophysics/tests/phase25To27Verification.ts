/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 25–27 direct verification.
 */
import { CerebrospinalFluid } from '../CerebrospinalFluid';
import { EpendymalCellLayer } from '../EpendymalCellLayer';
import { ExtracellularMatrix } from '../ExtracellularMatrix';
import { BloodBrainBarrier } from '../BloodBrainBarrier';
import { GlymphaticEngine } from '../GlymphaticEngine';
import { NeuralCircuit } from '../NeuralCircuit';
const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};

const csf=new CerebrospinalFluid();
const c0=csf.getState(); const c1=csf.step(2,100);
assert(c1.csfFlowRateMlPerMin>0 && c1.ciliaryBeatingFrequencyHz>0,'CSF circulation must be active');
assert(csf.absorbExcessIons(10)>0,'CSF electrolyte sink must absorb excess ions');
csf.replenishSink(100);

const ep=new EpendymalCellLayer();
const e=ep.step(100,1,0.1);
assert(e.ventricularFlow>0 && e.barrierIntegrity<1,'ependymal layer must couple cilia and barrier stress');

const matrix=new ExtracellularMatrix();
const m0=matrix.getState(); const m1=matrix.step(100,0.8,0);
assert(m1.structuralStability>0 && m1.remodelingRate>0,'ECM must remodel with activity');
matrix.reset(); assert(Math.abs(matrix.getState().structuralStability-0.7)<1e-9,'ECM reset must restore baseline');

const bbb=new BloodBrainBarrier();
const b0=bbb.getState(); const b1=bbb.step(10,0.8,0.5);
assert(b1.permeability>b0.permeability && b1.tightJunctionIntegrity<b0.tightJunctionIntegrity,'inflammation must increase BBB leak and reduce junction integrity');

const g=new GlymphaticEngine({awakeClearanceRate:0.05,sleepClearanceRate:2});
g.depositMetabolicWaste(10); g.coupleToCSF(0.5); g.setAquaporin4Polarization(1); g.step(100);
const awake=g.getState().wasteLevelUnits;
g.setSleepState(true); g.step(100);
const sleep=g.getState();
assert(sleep.wasteLevelUnits<awake,'sleep/AQP4/CSF coupling must increase clearance');
assert(sleep.aquaporin4Polarization===1 && sleep.csfCoupling===1,'glymphatic state must expose AQP4 and CSF coupling');

const circuit=new NeuralCircuit();
circuit.addNeuron('n1',true,'Pyramidal');
circuit.addNeuron('n2',false,'PVInterneuron');
circuit.connect('n1','n2','Excitatory',0.5,'basal');
circuit.setSleepMode(true);
const state=circuit.step(0.1,new Map([['n1',2]]));
assert(state.csf.csfFlowRateMlPerMin>0,'integrated circuit must expose CSF state');
assert(state.ependymal.ventricularFlow>0,'integrated circuit must expose ependymal state');
assert(state.extracellularMatrix.structuralStability>0,'integrated circuit must expose ECM state');
assert(state.bloodBrainBarrier.tightJunctionIntegrity>0,'integrated circuit must expose BBB state');
assert(state.glymphatic.aquaporin4Polarization>0,'integrated circuit must expose AQP4 state');
circuit.reset();
assert(circuit.getEpendymal().getState().ventricularFlow===0,'reset must clear ependymal flow');
assert(circuit.getBloodBrainBarrier().getState().tightJunctionIntegrity===1,'reset must restore BBB integrity');
console.log('Phase 25-27 verification: PASSED');
