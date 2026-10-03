/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 21–24 direct verification.
 */
import { Astrocyte } from '../Astrocyte';
import { Oligodendrocyte } from '../Oligodendrocyte';
import { Microglia } from '../Microglia';
import { ComplementSynapseSurveillance } from '../ComplementSynapseSurveillance';
import { GlialMetabolicInteractionEngine } from '../GlialMetabolicInteractionEngine';
import { NeuralCircuit } from '../NeuralCircuit';

const assert=(ok:boolean,msg:string)=>{if(!ok)throw new Error(msg);};

function astrocyteTest(){
 const a=new Astrocyte();
 a.accumulateExtracellularPotassium(2);
 const k=a.bufferPotassium(10);
 assert(k<5.5,'astrocyte Kir4.1 buffering must reduce extracellular K+');
 const absorbed=a.absorbSynapticGlutamate(1,10);
 assert(absorbed>0,'astrocyte must uptake extracellular glutamate');
 assert(a.getState().glutaminePoolMm>0,'glutamate uptake must feed glutamine pool');
 const converted=a.convertGlutamine(10);
 assert(converted>0,'astrocyte glutamine conversion must proceed');
}
function oligoTest(){
 const o=new Oligodendrocyte();
 const before=o.getState();
 const after=o.step(100,1,1);
 assert(after.myelinationFraction>before.myelinationFraction,'activity must promote myelination');
 assert(after.conductionVelocityMps>before.conductionVelocityMps,'myelination must increase conduction velocity');
 assert(after.axonalAtpSupport>0,'myelin unit must expose metabolic axon support');
}
function microgliaTest(){
 const m=new Microglia({silenceThresholdMs:10});
 m.registerSynapse('s',0);
 m.step(20,10); m.step(40,10); const r=m.step(60,10);
 assert(r.prunedAny,'persistent silent synapse must become prunable');
 assert(m.isSynapsePruned('s'),'microglia must retain pruned state');
}
function complementTest(){
 const c=new ComplementSynapseSurveillance();
 const quiet=c.update('q',0,1000,0);
 const active=c.update('a',1,1000,0);
 assert(quiet.phagocyticDrive>active.phagocyticDrive,'activity must protect synapses from complement drive');
 assert(active.protectedByActivity,'active synapse must be protected');
}
function metabolicTest(){
 const g=new GlialMetabolicInteractionEngine();
 const s=g.step({dtMs:10,spikeRateHz:50,atpPercentage:60,astrocyteLactateSupport:1,oligodendrocyteSupport:1});
 assert(s.metabolicDemand>0,'activity must create metabolic demand');
 assert(s.supportFraction>0,'glial support must contribute to metabolic state');
}
function integratedTest(){
 const c=new NeuralCircuit();
 c.addNeuron('n1',true,'Pyramidal');
 c.addNeuron('n2',false,'PVInterneuron');
 c.connect('n1','n2','Excitatory',0.5,'basal');
 const state=c.step(0.1,new Map([['n1',2]]));
 assert(state.oligodendrocytes.n1!==undefined,'circuit must expose oligodendrocyte state');
 assert(state.glialMetabolism.supportFraction>=0,'circuit must expose glial metabolic state');
 assert(state.complementSurveillance['n1->n2']!==undefined,'circuit must expose complement surveillance');
 c.reset();
 assert(c.getGlialMetabolism().getState().metabolicDemand===0,'reset must clear glial metabolic state');
}
astrocyteTest();oligoTest();microgliaTest();complementTest();metabolicTest();integratedTest();
console.log('Phase 21-24 verification: PASSED');
