/** Selected organ-body/feedback owners. No controller/circuit time hydration. */
import type {OrganicBodySystemEngine} from './OrganicBodySystemEngine';
import type {InteroceptiveEncodingEngine} from './InteroceptiveEncodingEngine';
import type {BrainBodyClosedLoopEngine} from './BrainBodyClosedLoopEngine';
import type {BrainBodyHomeostasisEngine} from './BrainBodyHomeostasisEngine';
import type {WholeOrganismHomeostasisEngine} from './WholeOrganismHomeostasisEngine';
import {checkpointTree} from './checkpointValidation';

export interface BodyLoopOwners {
 body:OrganicBodySystemEngine;
 interoception:InteroceptiveEncodingEngine;
 closedLoop:BrainBodyClosedLoopEngine;
 brainHomeostasis:BrainBodyHomeostasisEngine;
 organism:WholeOrganismHomeostasisEngine;
}
export interface BodyLoopCheckpoint {
 schema:'oi.body-feedback-owners.v1';
 scope:'organ-body-interoception-feedback-homeostasis-only';
 allBrainOwnersIncluded:false;referenceTimeMs:number;
 body:ReturnType<OrganicBodySystemEngine['exportCheckpoint']>;
 interoception:ReturnType<InteroceptiveEncodingEngine['exportCheckpoint']>;
 closedLoop:ReturnType<BrainBodyClosedLoopEngine['exportCheckpoint']>;
 brainHomeostasis:ReturnType<BrainBodyHomeostasisEngine['exportCheckpoint']>;
 organism:ReturnType<WholeOrganismHomeostasisEngine['exportCheckpoint']>;
}
const toleranceMs=1e-6; // floating-point comparison, not physiological calibration
function finiteReference(timeMs:number){
 if(!Number.isFinite(timeMs)||timeMs<0)throw new Error('Invalid body-loop reference clock');
}
function checkClocks(cp:BodyLoopCheckpoint,referenceTimeMs:number){
 finiteReference(referenceTimeMs);
 if(cp.allBrainOwnersIncluded!==false||Math.abs(cp.referenceTimeMs-referenceTimeMs)>toleranceMs||
  [cp.body.state.timeMs,cp.interoception.state.timeMs,cp.closedLoop.state.timeMs,cp.organism.state.timeMs]
   .some(t=>Math.abs(t-referenceTimeMs)>toleranceMs))throw new Error('Body-loop clock mismatch; controller time is not restored by this checkpoint');
}
export function captureBodyLoop(owners:BodyLoopOwners,referenceTimeMs:number):BodyLoopCheckpoint{
 const cp={schema:'oi.body-feedback-owners.v1' as const,
  scope:'organ-body-interoception-feedback-homeostasis-only' as const,
  allBrainOwnersIncluded:false as const,referenceTimeMs,
  body:owners.body.exportCheckpoint(),interoception:owners.interoception.exportCheckpoint(),
  closedLoop:owners.closedLoop.exportCheckpoint(),brainHomeostasis:owners.brainHomeostasis.exportCheckpoint(),
  organism:owners.organism.exportCheckpoint()};
 return validateBodyLoop(cp,owners,referenceTimeMs);
}
export function validateBodyLoop(input:unknown,owners:BodyLoopOwners,referenceTimeMs:number):BodyLoopCheckpoint{
 finiteReference(referenceTimeMs);
 // The template is read without requiring the current body clocks to be aligned:
 // restoration is allowed to repair these selected owners, not teleport the controller.
 const template={schema:'oi.body-feedback-owners.v1' as const,
  scope:'organ-body-interoception-feedback-homeostasis-only' as const,
  allBrainOwnersIncluded:false as const,referenceTimeMs,
  body:owners.body.exportCheckpoint(),interoception:owners.interoception.exportCheckpoint(),
  closedLoop:owners.closedLoop.exportCheckpoint(),brainHomeostasis:owners.brainHomeostasis.exportCheckpoint(),
  organism:owners.organism.exportCheckpoint()};
 const cp=checkpointTree(input,template);checkClocks(cp,referenceTimeMs);
 cp.body=owners.body.validateCheckpoint(cp.body);cp.interoception=owners.interoception.validateCheckpoint(cp.interoception);
 cp.closedLoop=owners.closedLoop.validateCheckpoint(cp.closedLoop);
 cp.brainHomeostasis=owners.brainHomeostasis.validateCheckpoint(cp.brainHomeostasis);
 cp.organism=owners.organism.validateCheckpoint(cp.organism);return cp;
}
export function restoreBodyLoop(input:unknown,owners:BodyLoopOwners,referenceTimeMs:number):void{
 const cp=validateBodyLoop(input,owners,referenceTimeMs); // validate ALL five before commit
 owners.body.importCheckpoint(cp.body);owners.interoception.importCheckpoint(cp.interoception);
 owners.closedLoop.importCheckpoint(cp.closedLoop);owners.brainHomeostasis.importCheckpoint(cp.brainHomeostasis);
 owners.organism.importCheckpoint(cp.organism);
}
