/** @license SPDX-License-Identifier: Apache-2.0
 * Phase 33: hippocampal-cortical memory routing.
 *
 * Couples existing hippocampal pattern activity to cortical state control.
 * The hippocampus remains the owner of its recurrent memory substrate.
 */
export interface HippocampalCorticalInput {
  dtMs: number;
  hippocampalActivity: number;
  corticalActivity: number;
  replayDrive: number;
  attentionGate: number;
  consolidationDrive: number;
  sensoryContext: number;
}

export interface HippocampalCorticalState {
  hippocampalOutput: number;
  corticalEngagement: number;
  replayCoupling: number;
  encodingDrive: number;
  consolidationCoupling: number;
  patternCompletionSupport: number;
}

import {checkpointTree,checkpointRange} from './checkpointValidation';
export class HippocampalCorticalIntegrationEngine {
  private state: HippocampalCorticalState = {
    hippocampalOutput: 0, corticalEngagement: 0, replayCoupling: 0,
    encodingDrive: 0, consolidationCoupling: 0, patternCompletionSupport: 0,
  };

  public step(input: HippocampalCorticalInput): HippocampalCorticalState {
    const c = (v: number) => Math.max(0, Math.min(1, v));
    const h = c(input.hippocampalActivity);
    const cortex = c(input.corticalActivity);
    const replay = c(input.replayDrive);
    const attention = c(input.attentionGate);
    const consolidation = c(input.consolidationDrive);
    const sensory = c(input.sensoryContext);

    const encoding = c(0.45 * sensory + 0.35 * attention + 0.2 * h);
    const replayCoupling = c(replay * (0.45 + 0.35 * consolidation + 0.2 * h));
    const corticalEngagement = c(0.4 * cortex + 0.35 * h + 0.25 * replayCoupling);
    const output = c(h * (0.55 + 0.25 * attention + 0.2 * replayCoupling));
    const consolidationCoupling = c(consolidation * (0.5 * h + 0.5 * replay));
    const completion = c(0.55 * h + 0.25 * replayCoupling + 0.2 * attention);

    this.state = {
      hippocampalOutput: output,
      corticalEngagement,
      replayCoupling,
      encodingDrive: encoding,
      consolidationCoupling,
      patternCompletionSupport: completion,
    };
    return this.getState();
  }

  public getState(): HippocampalCorticalState { return { ...this.state }; }
  public exportCheckpoint(){return {schema:'oi.hippocampal-cortical-integration.v1' as const,state:this.getState()};}
  public validateCheckpoint(input:unknown):ReturnType<HippocampalCorticalIntegrationEngine['exportCheckpoint']>{
    const cp=checkpointTree(input,this.exportCheckpoint());checkpointRange(Object.values(cp.state),0,1);return cp;
  }
  public importCheckpoint(input:unknown):void{this.state=this.validateCheckpoint(input).state;}
  public reset(): void {
    this.state = { hippocampalOutput: 0, corticalEngagement: 0, replayCoupling: 0, encodingDrive: 0, consolidationCoupling: 0, patternCompletionSupport: 0 };
  }
}
