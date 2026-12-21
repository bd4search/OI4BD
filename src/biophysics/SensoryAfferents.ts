export const sensoryAfferentIds=['Visual_Afferent','Auditory_Afferent','Somatosensory_Afferent'] as const;
// Existing document pipeline's explicit abstract exposure port. This is NOT
// a measured sensory neuron, retinal input or evidence of biological reading.
export const documentExposurePort='Document_Afferent' as const;
/** Explicit engineering ports. Arbitrary soma current is not evidence of a modality. */
export function readSensoryAfferents(input:ReadonlyMap<string,number>){
 const read=(id:typeof sensoryAfferentIds[number])=>{
  const current=input.get(id)??0;if(!Number.isFinite(current))throw new Error('Invalid sensory afferent');
  return Math.min(1,Math.abs(current)/10);
 };
 return {visual:read('Visual_Afferent'),auditory:read('Auditory_Afferent'),somatic:read('Somatosensory_Afferent')};
}
