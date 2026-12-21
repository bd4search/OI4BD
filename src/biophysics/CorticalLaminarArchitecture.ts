/** @license SPDX-License-Identifier: Apache-2.0
 * P0 — six-layer cortical architecture.
 *
 * Layer 4 receives first-order thalamic drive; L2/3 performs intracortical
 * integration; L5 provides deep output/higher-order thalamic drive; L6
 * provides corticothalamic feedback. L1 is treated as an apical/context
 * integration compartment rather than a conventional output layer.
 */
export type CorticalLayerId = 'L1' | 'L2_3' | 'L4' | 'L5' | 'L6';

export interface CorticalLayerState {
  id: CorticalLayerId;
  activity: number;
  feedforwardDrive: number;
  feedbackDrive: number;
  recurrentDrive: number;
  inhibition: number;
  apicalContext: number;
}

export interface CorticalLaminarInput {
  dtMs: number;
  thalamicSensoryDrive: number;
  thalamicHigherOrderDrive: number;
  thalamicMotorDrive: number;
  associationDrive: number;
  corticalFeedback: number;
  neuromodulatoryGain: number;
  developmentalPlasticity: number;
}

export interface CorticalLaminarState {
  timeMs: number;
  layers: Record<CorticalLayerId, CorticalLayerState>;
  feedforwardFlow: number;
  feedbackFlow: number;
  recurrentIntegration: number;
  layer4Entry: number;
  layer5Output: number;
  layer6CorticothalamicOutput: number;
  laminarIntegration: number;
  excitatoryInhibitoryBalance: number;
}

const c = (x: number) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
const smooth = (x: number, t: number, dt: number, tau = 20) => x + (t - x) * (1 - Math.exp(-Math.max(0, dt) / tau));

export class CorticalLaminarArchitecture {
  private timeMs = 0;
  private readonly layers: Record<CorticalLayerId, CorticalLayerState> = {
    L1: { id: 'L1', activity: 0, feedforwardDrive: 0, feedbackDrive: 0, recurrentDrive: 0, inhibition: 0, apicalContext: 0 },
    L2_3: { id: 'L2_3', activity: 0, feedforwardDrive: 0, feedbackDrive: 0, recurrentDrive: 0, inhibition: 0, apicalContext: 0 },
    L4: { id: 'L4', activity: 0, feedforwardDrive: 0, feedbackDrive: 0, recurrentDrive: 0, inhibition: 0, apicalContext: 0 },
    L5: { id: 'L5', activity: 0, feedforwardDrive: 0, feedbackDrive: 0, recurrentDrive: 0, inhibition: 0, apicalContext: 0 },
    L6: { id: 'L6', activity: 0, feedforwardDrive: 0, feedbackDrive: 0, recurrentDrive: 0, inhibition: 0, apicalContext: 0 },
  };

  public step(input: CorticalLaminarInput): CorticalLaminarState {
    if (!Number.isFinite(input.dtMs) || input.dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    this.timeMs += input.dtMs;
    const th = c(input.thalamicSensoryDrive);
    const ho = c(input.thalamicHigherOrderDrive);
    const motor = c(input.thalamicMotorDrive);
    const assoc = c(input.associationDrive);
    const feedback = c(input.corticalFeedback);
    const gain = Math.max(0.25, Math.min(2, input.neuromodulatoryGain));
    const dev = c(input.developmentalPlasticity);

    const l4Target = c((0.72 * th + 0.28 * motor) * gain * (0.70 + 0.30 * dev));
    const l23Target = c(0.55 * this.layers.L4.activity + 0.30 * assoc + 0.15 * ho + 0.12 * feedback);
    const l5Target = c(0.40 * this.layers.L2_3.activity + 0.35 * assoc + 0.20 * motor + 0.15 * feedback);
    const l6Target = c(0.35 * this.layers.L5.activity + 0.35 * ho + 0.20 * feedback + 0.10 * this.layers.L4.activity);
    const l1Target = c(0.55 * feedback + 0.30 * ho + 0.15 * this.layers.L6.activity);

    this.layers.L4.feedforwardDrive = th;
    this.layers.L2_3.feedforwardDrive = this.layers.L4.activity;
    this.layers.L5.feedforwardDrive = this.layers.L2_3.activity;
    this.layers.L6.feedforwardDrive = this.layers.L5.activity;
    this.layers.L1.feedbackDrive = feedback;

    this.layers.L4.activity = smooth(this.layers.L4.activity, l4Target, input.dtMs);
    this.layers.L2_3.activity = smooth(this.layers.L2_3.activity, l23Target, input.dtMs);
    this.layers.L5.activity = smooth(this.layers.L5.activity, l5Target, input.dtMs);
    this.layers.L6.activity = smooth(this.layers.L6.activity, l6Target, input.dtMs);
    this.layers.L1.activity = smooth(this.layers.L1.activity, l1Target, input.dtMs);

    for (const layer of Object.values(this.layers)) {
      layer.feedbackDrive = feedback;
      layer.recurrentDrive = c(0.55 * layer.activity + 0.45 * assoc);
      layer.inhibition = c(0.22 * layer.activity + 0.10 * (1 - gain / 2));
      layer.apicalContext = c(0.60 * this.layers.L1.activity + 0.40 * feedback);
    }

    const feedforwardFlow = c(0.60 * this.layers.L4.activity + 0.40 * this.layers.L2_3.activity);
    const feedbackFlow = c(0.55 * this.layers.L5.activity + 0.45 * this.layers.L6.activity);
    const recurrentIntegration = c(0.40 * this.layers.L2_3.activity + 0.30 * this.layers.L5.activity + 0.30 * this.layers.L6.activity);
    const balance = c(0.5 + 0.5 * (feedforwardFlow - this.layers.L4.inhibition - feedbackFlow * 0.25));

    return {
      timeMs: this.timeMs,
      layers: Object.fromEntries(Object.entries(this.layers).map(([id, layer]) => [id, { ...layer }])) as Record<CorticalLayerId, CorticalLayerState>,
      feedforwardFlow,
      feedbackFlow,
      recurrentIntegration,
      layer4Entry: this.layers.L4.activity,
      layer5Output: this.layers.L5.activity,
      layer6CorticothalamicOutput: this.layers.L6.activity,
      laminarIntegration: c(0.25 * feedforwardFlow + 0.25 * feedbackFlow + 0.30 * recurrentIntegration + 0.20 * balance),
      excitatoryInhibitoryBalance: balance,
    };
  }

  public getState(): CorticalLaminarState {
    return {
      timeMs: this.timeMs,
      layers: Object.fromEntries(Object.entries(this.layers).map(([id, layer]) => [id, { ...layer }])) as Record<CorticalLayerId, CorticalLayerState>,
      feedforwardFlow: this.layers.L4.activity,
      feedbackFlow: this.layers.L6.activity,
      recurrentIntegration: this.layers.L2_3.activity,
      layer4Entry: this.layers.L4.activity,
      layer5Output: this.layers.L5.activity,
      layer6CorticothalamicOutput: this.layers.L6.activity,
      laminarIntegration: c(Object.values(this.layers).reduce((s, l) => s + l.activity, 0) / 5),
      excitatoryInhibitoryBalance: 0.5,
    };
  }

  /** Restore the complete internal laminar state without advancing dynamics. */
  public importState(state: CorticalLaminarState): void {
    if (!state || !Number.isFinite(state.timeMs) || state.timeMs < 0) {
      throw new Error('Invalid cortical laminar timeMs.');
    }

    const layerIds: CorticalLayerId[] = ['L1', 'L2_3', 'L4', 'L5', 'L6'];
    for (const id of layerIds) {
      const layer = state.layers?.[id];
      if (!layer || layer.id !== id) {
        throw new Error(`Invalid cortical laminar layer: ${id}.`);
      }
      for (const value of [
        layer.activity,
        layer.feedforwardDrive,
        layer.feedbackDrive,
        layer.recurrentDrive,
        layer.inhibition,
        layer.apicalContext,
      ]) {
        if (!Number.isFinite(value)) {
          throw new Error(`Invalid cortical laminar value in ${id}.`);
        }
      }
    }

    this.timeMs = state.timeMs;
    for (const id of layerIds) {
      this.layers[id] = { ...state.layers[id] };
    }
  }

  public reset(): void {
    this.timeMs = 0;
    for (const layer of Object.values(this.layers)) {
      layer.activity = 0; layer.feedforwardDrive = 0; layer.feedbackDrive = 0;
      layer.recurrentDrive = 0; layer.inhibition = 0; layer.apicalContext = 0;
    }
  }
}
