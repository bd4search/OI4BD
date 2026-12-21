import {CellMembrane,type MembraneConfig} from './CellMembrane';
export interface PassiveMeasurement {
 inputResistanceMohm:number;timeConstantMs:number;restingPotentialMv:number;
 units:{resistance:'MOhm';time:'ms';voltage:'mV'};
 evidence:{source:string;conditions:string;species:string;kind:'measured'|'fitted'|'model-assumption';originalProtocolVerified:boolean};
}
const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=1024;
/** Apparent, single-compartment passive fit; never a complete active cell/subtype calibration. */
export function fitPassiveMeasurement(input:PassiveMeasurement){
 if(!input||!Number.isFinite(input.inputResistanceMohm)||input.inputResistanceMohm<=0||
  !Number.isFinite(input.timeConstantMs)||input.timeConstantMs<=0||!Number.isFinite(input.restingPotentialMv)||
  input.units?.resistance!=='MOhm'||input.units?.time!=='ms'||input.units?.voltage!=='mV'||
  !input.evidence||![input.evidence.source,input.evidence.conditions,input.evidence.species].every(text)||
  !['measured','fitted','model-assumption'].includes(input.evidence.kind)||typeof input.evidence.originalProtocolVerified!=='boolean')throw new Error('Explicit passive measurement units and provenance required');
 // MOhm*nF = ms; 1/MOhm = uS. No specific capacitance or area is inferred.
 const capacitanceNf=input.timeConstantMs/input.inputResistanceMohm,leakConductanceUs=1/input.inputResistanceMohm;
 const membrane:Partial<MembraneConfig>={activeChannelsEnabled:false,sodiumPotassiumPumpEnabled:false,calciumHomeostasisEnabled:false,
  passiveParameters:{capacitanceNf,leakConductanceUs,restingPotentialMv:input.restingPotentialMv}};
 new CellMembrane(membrane); // Reject unrepresentable derived parameters before returning a runnable recipe.
 return {schema:'oi.passive-calibration.v1' as const,membrane,
  provenance:structuredClone(input.evidence),inputUnits:structuredClone(input.units),
  derived:{capacitanceNf,leakConductanceUs,timeConstantMs:capacitanceNf/leakConductanceUs},
  scope:'single-compartment-passive-control-not-active-human-cell' as const,
  sourceIndependentlyVerified:false,activeHumanCellCalibrated:false,populationNorm:false};
}

/** Isopotential-pair approximation; CC is a fraction, not percent. 1/MOhm = uS. */
export function estimateGapConductanceUs(inputResistanceMohm:number,couplingFraction:number):number{
 if(!Number.isFinite(inputResistanceMohm)||inputResistanceMohm<=0||!Number.isFinite(couplingFraction)||couplingFraction<0||couplingFraction>=1)throw new Error('Finite resistance and coupling fraction in [0,1) required');
 const g=couplingFraction/(inputResistanceMohm*(1-couplingFraction));
 if(!Number.isFinite(g)||(couplingFraction>0&&g<=0))throw new Error('Unrepresentable gap conductance');
 return g;
}
