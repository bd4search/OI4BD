import {OrganicBrain} from './OrganicBrain';import {OrganicEar,type OrganicEarState} from './OrganicEar';
type Membranes=ReturnType<ReturnType<OrganicBrain['getNeocortex']>['exportMembraneCheckpoint']>;
export interface AlignedEarInput {samples:Float32Array;ear?:OrganicEarState;membranes:Membranes}
export function alignedEarTask(input:AlignedEarInput){
 const brain=new OrganicBrain(),ear=new OrganicEar();ear.importState(input.ear);brain.getNeocortex().importMembraneCheckpoint(input.membranes);
 const report=ear.process(input.samples,brain,{timingMode:'aligned',captureSemanticFrames:true});
 return {report,ear:ear.exportState()!,membranes:brain.getNeocortex().exportMembraneCheckpoint()};
}
export type AlignedEarOutput=ReturnType<typeof alignedEarTask>;
