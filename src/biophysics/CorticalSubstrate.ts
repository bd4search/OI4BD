import {CellMembrane,type MembraneConfig} from './CellMembrane';
import {AxonTract,type AxonTractConfig} from './AxonTract';
import {SynapticJunction,type SynapseConfig} from './SynapticJunction';
import type {NeuronSubtype} from './NeuronSubtypeEngine';
import {chemicalContactIdentity} from './ChemicalContactIdentity';

export interface ParameterEvidence {
 kind:'measured'|'fitted'|'model-assumption';source:string;conditions:string;
}
export const corticalRoles=['Sensory_A1','Sensory_A2','Associative_B1','Associative_B2','Inhibitory_PV1','Inhibitory_PV2'] as const;
export type CorticalRole=typeof corticalRoles[number];
export interface CorticalSubstrate {
 schema:'oi.cortical-substrate.v1';id:string;revision:string;
 source:{dataset:string;species:string;region:string;tissueContext:string};
 allowModelAssumptions:boolean;
 roles?:Partial<Record<CorticalRole,string>>;
 electricalConnections?:Array<{cellA:string;cellB:string;conductanceUs:number;evidence:ParameterEvidence}>;
 neurons:Array<{id:string;sourceCellId:string;excitatory:boolean;subtype:NeuronSubtype;
  membrane:Partial<MembraneConfig>;evidence:ParameterEvidence}>;
 connections:Array<{sourceId:string;targetId:string;sourceSynapseId:string;
  type:'Excitatory'|'Inhibitory';weight:number;targetCompartment:'basal'|'tuft';
  axon:Partial<AxonTractConfig>;synapse:Partial<SynapseConfig>;evidence:ParameterEvidence}>;
}
const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=512;
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const subtypes:Record<NeuronSubtype,boolean>={Pyramidal:true,PVInterneuron:false,SSTInterneuron:false,VIPInterneuron:false,Granule:true,Purkinje:false};
/** Existing single-pair recipes keep their IDs. Multi-contact recipes use each
 * source synapse ID; basal/tuft is the currently supported location resolution. */
export function corticalContactLabel(p:CorticalSubstrate,edge:CorticalSubstrate['connections'][number]):string|undefined{
 return p.connections.filter(c=>c&&c.sourceId===edge.sourceId&&c.targetId===edge.targetId).length>1?edge.sourceSynapseId:undefined;
}
function finiteTree(v:unknown,depth=0):void{
 if(depth>12)throw new Error('Substrate nesting limit');
 if(typeof v==='number'){if(!Number.isFinite(v))throw new Error('Non-finite substrate value');return;}
 if(v===null||typeof v==='string'||typeof v==='boolean')return;
 if(Array.isArray(v)){if(v.length>1024)throw new Error('Substrate array limit');v.forEach(x=>finiteTree(x,depth+1));return;}
 if(!plain(v))throw new Error('Substrate must contain plain JSON data');
 for(const [k,x] of Object.entries(v)){if(['__proto__','prototype','constructor'].includes(k))throw new Error('Unsafe substrate key');finiteTree(x,depth+1);}
}
function evidence(value:ParameterEvidence,allow:boolean){
 if(!plain(value)||!['measured','fitted','model-assumption'].includes(value.kind)||!text(value.source)||!text(value.conditions))throw new Error('Parameter provenance required');
 if(value.kind==='model-assumption'&&!allow)throw new Error('Undeclared model assumption');
}
/** Validate before touching a live circuit. Dataset identity is provenance, not independent verification. */
export function validateCorticalSubstrate(input:unknown):CorticalSubstrate{
 finiteTree(input);const p=input as CorticalSubstrate;
 if(!plain(p)||p.schema!=='oi.cortical-substrate.v1'||!text(p.id)||!text(p.revision)||typeof p.allowModelAssumptions!=='boolean'||
  !plain(p.source)||![p.source.dataset,p.source.species,p.source.region,p.source.tissueContext].every(text)||
  !Array.isArray(p.neurons)||!p.neurons.length||p.neurons.length>32||!Array.isArray(p.connections)||p.connections.length>128)throw new Error('Invalid bounded cortical substrate');
 // This runtime still has reduced glial/dendritic/channel mechanisms. Never admit it as a measured-only reconstruction.
 if(!p.allowModelAssumptions)throw new Error('Reduced runtime requires explicit acceptance of engineering defaults');
 const ids=new Map<string,typeof p.neurons[number]>(),sourceCells=new Set<string>();
 for(const n of p.neurons){
  if(!plain(n)||!text(n.id)||n.id.includes('->')||['__proto__','prototype','constructor'].includes(n.id)||!text(n.sourceCellId)||typeof n.excitatory!=='boolean'||
   !Object.hasOwn(subtypes,n.subtype)||subtypes[n.subtype]!==n.excitatory||!plain(n.membrane)||ids.has(n.id)||sourceCells.has(n.sourceCellId))throw new Error('Invalid or duplicate substrate neuron');
  // A source-calibrated capacitance cannot silently retain the legacy lumped capacitance.
  if(n.membrane.electricalParameterization!=='area-density'&&n.membrane.passiveParameters===undefined)throw new Error('Explicit geometry or passive parameters required');
  if(n.membrane.electricalParameterization==='area-density'&&
   [n.membrane.surfaceAreaUm2,n.membrane.specificCapacitanceUfPerCm2,n.membrane.specificLeakConductanceMsPerCm2].some(x=>x===undefined))throw new Error('Area-density parameters must be explicit');
  evidence(n.evidence,p.allowModelAssumptions);new CellMembrane(n.membrane);
  ids.set(n.id,n);sourceCells.add(n.sourceCellId);
 }
 if(p.roles!==undefined){
  if(!plain(p.roles))throw new Error('Invalid cortical role map');
  const assigned=new Set<string>();
  for(const [role,id] of Object.entries(p.roles)){
   const cell=ids.get(id),inhibitory=role.startsWith('Inhibitory_');
   if(!corticalRoles.includes(role as CorticalRole)||!cell||assigned.has(id)||cell.excitatory===inhibitory||
    (inhibitory&&cell.subtype!=='PVInterneuron'))throw new Error('Unresolved, duplicate or incompatible cortical role');
   assigned.add(id);
  }
 }
 if(p.electricalConnections!==undefined){
  if(!Array.isArray(p.electricalConnections)||p.electricalConnections.length>128)throw new Error('Invalid electrical edge list');
  const pairs=new Set<string>();
  for(const e of p.electricalConnections){
   if(!plain(e)||!ids.has(e.cellA)||!ids.has(e.cellB)||e.cellA===e.cellB||!Number.isFinite(e.conductanceUs)||e.conductanceUs<0||e.conductanceUs>10)throw new Error('Invalid electrical edge');
   const key=JSON.stringify([e.cellA,e.cellB].sort());if(pairs.has(key))throw new Error('Duplicate electrical edge');pairs.add(key);
   evidence(e.evidence,p.allowModelAssumptions);
  }
 }
 const edges=new Set<string>(),synapses=new Set<string>();
 for(const c of p.connections){
  if(!plain(c))throw new Error('Invalid substrate contact');
  const key=chemicalContactIdentity(c.sourceId,c.targetId,corticalContactLabel(p,c)),source=ids.get(c.sourceId);
  if(!source||!ids.has(c.targetId)||!text(c.sourceSynapseId)||edges.has(key)||synapses.has(c.sourceSynapseId)||
   !['Excitatory','Inhibitory'].includes(c.type)||(c.type==='Excitatory')!==source.excitatory||
   !Number.isFinite(c.weight)||c.weight<0||c.weight>10||!['basal','tuft'].includes(c.targetCompartment)||!plain(c.axon)||!plain(c.synapse))throw new Error('Invalid, ambiguous or unresolved substrate edge');
  if(c.axon.numNodes===undefined||c.axon.numNodes<1||c.axon.numNodes>16||
   c.axon.internodesPerNode===undefined||c.axon.internodesPerNode<0||c.axon.internodesPerNode>8||
   c.axon.spatialSubdivisions===undefined||c.axon.spatialSubdivisions<1||c.axon.spatialSubdivisions>5)throw new Error('Explicit bounded axon discretization required');
  const transmitter=c.type==='Excitatory'?'Glutamate':'GABA';
  const receptors=c.type==='Excitatory'?['AMPA','NMDA']:['GABA-A','GABA-B'];
  if((c.synapse.type!==undefined&&c.synapse.type!==transmitter)||
   (c.synapse.receptorType!==undefined&&!receptors.includes(c.synapse.receptorType)))throw new Error('Synapse chemistry conflicts with declared connection polarity');
  if((c.synapse.cleftWidthNm!==undefined&&c.synapse.cleftWidthNm<=0)||
   (c.synapse.gCa_uS!==undefined&&c.synapse.gCa_uS<0)||
   (c.synapse.gReceptor_uS!==undefined&&c.synapse.gReceptor_uS<0))throw new Error('Invalid synapse physical parameters');
  evidence(c.evidence,p.allowModelAssumptions);new AxonTract(c.axon);new SynapticJunction(c.type==='Excitatory'?'Glutamate':'GABA',c.synapse);
  edges.add(key);synapses.add(c.sourceSynapseId);
 }
 return structuredClone(p);
}
export function corticalSubstrateReport(p?:CorticalSubstrate){
 return {schema:'oi.cortical-substrate-report.v1',mode:p?'explicit-source-bound-subcircuit':'legacy-six-cell-fixture',
  profileId:p?.id??null,revision:p?.revision??null,source:p?structuredClone(p.source):null,
  declaredNeurons:p?.neurons.length??6,declaredConnections:p?.connections.length??7,
  declaredElectricalConnections:p?.electricalConnections?.length??0,
  chemicalContactLocationResolution:'basal-or-tuft-only',
  roleBindings:p?structuredClone(p.roles??{}):Object.fromEntries(corticalRoles.map(role=>[role,role])),
  missingRoles:p?corticalRoles.filter(role=>!p.roles?.[role]):[],roleMappingAnatomicallyVerified:false,
  completeHumanWiring:false,allCellParametersCalibrated:false,sourceIndependentlyVerified:false,
  limitations:['bounded reduced circuit, not whole human connectome','unconfigured gates, pumps, glia and dendrites retain engineering defaults','profile evidence labels and role mappings are supplied metadata, not experimental verification','unbound roles have no measured cortical readout','custom profiles are not integrated into person-session persistence or the aligned-audio worker'],
  declaredModelAssumptions:p?[...p.neurons,...p.connections,...p.electricalConnections??[]].filter(x=>x.evidence.kind==='model-assumption').length:0};
}

/** Same validated recipe regardless of JSON object key order; array order stays significant. */
export function corticalSubstratesMatch(a?:CorticalSubstrate,b?:CorticalSubstrate):boolean{
 const canonical=(value:unknown):unknown=>Array.isArray(value)?value.map(canonical):plain(value)
  ?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
 return JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
}

/** Structural endpoints alone never provide a runnable electrical synapse. IDs stay strings. */
export function inspectStructuralConnections(input:unknown){
 if(!Array.isArray(input)||input.length>100000)throw new Error('Bounded structural edge array required');
 let resolved=0,missing=0;
 for(const r of input){
  if(!plain(r))throw new Error('Invalid structural record');
  const pre=r.preNeuronId,post=r.postNeuronId;
  if(pre===undefined||post===undefined||pre===null||post===null){missing++;continue;}
  if(typeof pre!=='string'||typeof post!=='string'||!/^\d{1,30}$/.test(pre)||!/^\d{1,30}$/.test(post))throw new Error('Neuron IDs must be decimal strings');
  resolved++;
 }
 return {records:input.length,resolvedEndpoints:resolved,missingEndpoints:missing,runnableElectricalCircuit:false,
  missingSpecification:['mapped cell profiles','coordinate units and cable geometry','synaptic sign/type verification','strength and receptor kinetics','conduction/release dynamics'],humanWiringValidated:false};
}
