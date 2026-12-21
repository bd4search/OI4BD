import type {AlignedEarInput,AlignedEarOutput} from './alignedEarTask';
import {validatePcm} from './LocalAudioPerception';
import {OrganicEar} from './OrganicEar';
import {CellMembrane} from './CellMembrane';
import {Astrocyte} from './Astrocyte';
const selected=new Set(['Sensory_A1','Sensory_A2']);
function same(a:unknown,b:unknown):boolean{
 if(Object.is(a,b))return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const x=a as Record<string,unknown>,y=b as Record<string,unknown>,keys=Object.keys(x);
 return keys.length===Object.keys(y).length&&keys.every(k=>Object.hasOwn(y,k)&&same(x[k],y[k]));
}
/** Validate on disposable validators only. No caller-owned state is changed. */
export function validateAlignedEarInput(input:AlignedEarInput):void{
 validatePcm(input?.samples);
 const cp=input.membranes;
 if(!cp||cp.schema!=='oi.circuit-membranes.v1'||cp.scope!=='cortical-membrane-and-astrocyte-owners-only'||
  !Array.isArray(cp.neurons)||cp.neurons.length>128)throw new Error('Invalid audio membrane owners');
 new Astrocyte().validateCheckpoint(cp.astrocyte);
 const ids=new Set<string>();
 for(const n of cp.neurons){
  if(!n||typeof n.id!=='string'||ids.has(n.id))throw new Error('Invalid audio membrane identity');
  ids.add(n.id);new CellMembrane(n.checkpoint?.config).validateCheckpoint(n.checkpoint);
 }
 if([...selected].some(id=>!ids.has(id)))throw new Error('Missing audio sensory owner');
 new OrganicEar().importState(input.ear);
}
export function validateAlignedEarOutput(input:AlignedEarInput,value:unknown):asserts value is AlignedEarOutput{
 const out=value as AlignedEarOutput,ms=input.samples.length/16,old=input.membranes;
 if(!out?.ear||!out.membranes||!out.report)throw new Error('Missing aligned audio result');
 new OrganicEar().importState(out.ear);
 const cp=out.membranes,r=out.report;
 if(cp.schema!==old.schema||cp.scope!==old.scope||!same(cp.astrocyte,old.astrocyte)||
  !Array.isArray(cp.neurons)||cp.neurons.length!==old.neurons.length)throw new Error('Audio worker changed unrelated owners');
 for(let i=0;i<old.neurons.length;i++){
  const before=old.neurons[i],after=cp.neurons[i];
  if(after?.id!==before.id)throw new Error('Audio owner identity/order changed');
  if(!selected.has(before.id)){
   if(!same(before,after))throw new Error('Audio worker changed a non-auditory membrane');
  }else{
   new CellMembrane(before.checkpoint.config).validateCheckpoint(after.checkpoint);
   if(Math.abs(after.checkpoint.runtime.timeMs-before.checkpoint.runtime.timeMs-ms)>1e-5)
    throw new Error('Audio sensory clock mismatch');
  }
 }
 if(out.ear.sampleCount!==(input.ear?.sampleCount??0)+input.samples.length||r.schema!=='oi.ear-brain-link.v1'||
  r.timingMode!=='aligned'||r.selectedClockAligned!==true||Math.abs(r.cellSimulationMs-ms)>1e-5||
  r.inputSampleRate!==16000||r.audioSeconds!==input.samples.length/16000||r.frames!==Math.ceil(input.samples.length/512)||
  r.transcriptionPerformed!==false||r.meaningUnderstood!==false||r.semanticDecisionDrivenByEar!==false||r.humanEquivalenceValidated!==false||
  !Array.isArray(r.semanticFrames)||r.semanticFrames.length!==r.frames||
  r.semanticFrames.some(f=>!Array.isArray(f)||f.length!==18||f.some(x=>!Number.isFinite(x)))||
  !Array.isArray(r.cells)||r.cells.length!==2)throw new Error('Invalid aligned audio report');
 const seen=new Set<string>();
 for(const c of r.cells){
  const before=old.neurons.find(n=>n.id===c.id),after=cp.neurons.find(n=>n.id===c.id);
  if(!selected.has(c.id)||seen.has(c.id)||!before||!after||
   c.beforeTimeMs!==before.checkpoint.runtime.timeMs||c.afterTimeMs!==after.checkpoint.runtime.timeMs||
   c.beforeMv!==before.checkpoint.runtime.Vm||c.afterMv!==after.checkpoint.runtime.Vm)
   throw new Error('Audio report/owner mismatch');
  seen.add(c.id);
 }
}
