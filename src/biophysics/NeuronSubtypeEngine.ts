/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 20: canonical functional neuron subtype registry.
 */
export type NeuronSubtype='Pyramidal'|'PVInterneuron'|'SSTInterneuron'|'VIPInterneuron'|'Granule'|'Purkinje';
export interface NeuronSubtypeProfile{subtype:NeuronSubtype;excitatory:boolean;neurotransmitter:'Glutamate'|'GABA';preferredCompartment:'basal'|'tuft'|'soma';baselineThresholdMv:number;adaptationRate:number;dendriticGain:number;axonalGain:number;firingRateCeilingHz:number;}
const P:Record<NeuronSubtype,NeuronSubtypeProfile>={
 Pyramidal:{subtype:'Pyramidal',excitatory:true,neurotransmitter:'Glutamate',preferredCompartment:'tuft',baselineThresholdMv:-45,adaptationRate:1,dendriticGain:1.2,axonalGain:1,firingRateCeilingHz:100},
 PVInterneuron:{subtype:'PVInterneuron',excitatory:false,neurotransmitter:'GABA',preferredCompartment:'soma',baselineThresholdMv:-48,adaptationRate:.4,dendriticGain:.8,axonalGain:1.25,firingRateCeilingHz:200},
 SSTInterneuron:{subtype:'SSTInterneuron',excitatory:false,neurotransmitter:'GABA',preferredCompartment:'tuft',baselineThresholdMv:-46,adaptationRate:.8,dendriticGain:1.05,axonalGain:.9,firingRateCeilingHz:80},
 VIPInterneuron:{subtype:'VIPInterneuron',excitatory:false,neurotransmitter:'GABA',preferredCompartment:'basal',baselineThresholdMv:-44,adaptationRate:.5,dendriticGain:1.1,axonalGain:1.05,firingRateCeilingHz:120},
 Granule:{subtype:'Granule',excitatory:true,neurotransmitter:'Glutamate',preferredCompartment:'basal',baselineThresholdMv:-50,adaptationRate:.9,dendriticGain:.9,axonalGain:1,firingRateCeilingHz:60},
 Purkinje:{subtype:'Purkinje',excitatory:false,neurotransmitter:'GABA',preferredCompartment:'tuft',baselineThresholdMv:-52,adaptationRate:.25,dendriticGain:1.35,axonalGain:1.15,firingRateCeilingHz:180}
};
export class NeuronSubtypeEngine{
 private readonly profile:NeuronSubtypeProfile;
 constructor(subtype:NeuronSubtype='Pyramidal'){this.profile=P[subtype];}
 public getProfile():NeuronSubtypeProfile{return {...this.profile};}
 public getDendriticGain(g=1):number{if(!Number.isFinite(g)||g<0)throw new Error('inputGain must be finite and non-negative');return g*this.profile.dendriticGain;}
 public getAxonalGain(g=1):number{if(!Number.isFinite(g)||g<0)throw new Error('inputGain must be finite and non-negative');return g*this.profile.axonalGain;}
 public getThresholdMv():number{return this.profile.baselineThresholdMv;}
 public reset():void{}
}