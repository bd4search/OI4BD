import type {OrganicBrain} from './OrganicBrain';

export type AnswerDriver='symbolic-language-state'|'legacy-language-path'|'teacher-assisted-memory'|
 'explicit-archive'|'document-memory'|'relationship-policy'|'unavailable';
export interface MechanismEvidence {
 schema:'oi.mechanism-evidence.v1';answerDriver:AnswerDriver;
 observationBoundary:'cognitive-language-call'|'unobserved';languageAnalysisProvided:boolean;
 controllerDeltaMs:number|null;changedClockOwners:number|null;
 reportedClocksAligned:boolean|null;symbolicStoreChanged:boolean|null;
 scope:'observed-operation-state-not-neural-necessity-proof';
 allOwnersAudited:false;neuralNecessityEstablished:false;humanEquivalenceValidated:false;
}
// Raw owner names and private learned content stay inside the operation. They
// must never be copied into the returned evidence or the mobile diagnostics.
export interface MechanismWitness {clocks:Record<string,number>;aligned:boolean;symbolicStore:string;}
export function captureMechanismWitness(brain:OrganicBrain,symbolicStore:string):MechanismWitness {
 const report=brain.getOwnedClockReport();
 return {clocks:{...report.clocksMs},aligned:report.aligned,symbolicStore};
}
export function observeMechanism(before:MechanismWitness,after:MechanismWitness,answerDriver:AnswerDriver,languageAnalysisProvided=false):MechanismEvidence {
 const delta=after.clocks.controller-before.clocks.controller;
 const keys=new Set([...Object.keys(before.clocks),...Object.keys(after.clocks)]);
 const finite=Object.values(before.clocks).every(Number.isFinite)&&Object.values(after.clocks).every(Number.isFinite);
 return {schema:'oi.mechanism-evidence.v1',answerDriver,observationBoundary:'cognitive-language-call',languageAnalysisProvided,
  controllerDeltaMs:Number.isFinite(delta)&&delta>=0?delta:null,
  changedClockOwners:finite?[...keys].filter(key=>before.clocks[key]!==after.clocks[key]).length:null,
  reportedClocksAligned:after.aligned,symbolicStoreChanged:before.symbolicStore!==after.symbolicStore,
  scope:'observed-operation-state-not-neural-necessity-proof',allOwnersAudited:false,
  neuralNecessityEstablished:false,humanEquivalenceValidated:false};
}
/** The final source can override a template after the cognitive operation.
 * Keep the measured deltas, but never attribute an archive/model answer to
 * the controller merely because that controller happened to advance. */
export function finalAnswerMechanism(evidence:MechanismEvidence|undefined,path:string):MechanismEvidence|undefined {
 const driver:AnswerDriver|undefined=path==='teacher-semantic-recall'?'teacher-assisted-memory':
  path==='archive-memory-command'?'explicit-archive':path==='document-reconstruction'?'document-memory':
  path==='relationship-safety'?'relationship-policy':undefined;
 if(!evidence)return driver?{schema:'oi.mechanism-evidence.v1',answerDriver:driver,observationBoundary:'unobserved',
  languageAnalysisProvided:false,controllerDeltaMs:null,changedClockOwners:null,reportedClocksAligned:null,symbolicStoreChanged:null,
  scope:'observed-operation-state-not-neural-necessity-proof',allOwnersAudited:false,neuralNecessityEstablished:false,humanEquivalenceValidated:false}:undefined;
 return {...evidence,answerDriver:driver??evidence.answerDriver};
}
