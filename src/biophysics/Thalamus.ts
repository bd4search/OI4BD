/** @license SPDX-License-Identifier: Apache-2.0
 * P0 — Authoritative thalamic nucleus architecture.
 *
 * এটি scalar gate নয়; first-order, higher-order এবং intralaminar/TRN
 * population state-এর একটি endogenous recurrent substrate।
 */
export type ThalamicNucleusKind = 'firstOrder' | 'higherOrder' | 'intralaminar' | 'reticular';

export interface ThalamicNucleusState {
  id: string;
  kind: ThalamicNucleusKind;
  activity: number;
  relayDrive: number;
  corticothalamicDrive: number;
  inhibitoryDrive: number;
  burstProbability: number;
  tonicTransmission: number;
}

export interface ThalamusInput {
  dtMs: number;
  visualDrive?: number;
  auditoryDrive?: number;
  somatosensoryDrive?: number;
  motorDrive?: number;
  cognitiveDrive?: number;
  limbicDrive?: number;
  corticalFeedback?: number;
  brainstemArousal?: number;
  neuromodulatoryGain?: number;
  sleepFraction?: number;
}

export interface ThalamusState {
  timeMs: number;
  nuclei: Record<string, ThalamicNucleusState>;
  reticularInhibition: number;
  sensoryRelay: number;
  higherOrderRelay: number;
  motorRelay: number;
  cognitiveRelay: number;
  arousalRelay: number;
  thalamocorticalGate: number;
  corticothalamicFeedback: number;
  thalamicIntegration: number;
  relayMode: 'tonic' | 'burst' | 'gated';
}

const c = (x: number) => Math.max(0, Math.min(1, Number.isFinite(x) ? x : 0));
const smooth = (x: number, target: number, dt: number, tau = 18) =>
  x + (target - x) * (1 - Math.exp(-Math.max(0, dt) / tau));

export class Thalamus {
  private timeMs = 0;
  private readonly nuclei = new Map<string, ThalamicNucleusState>();

  constructor() {
    const definitions: Array<[string, ThalamicNucleusKind]> = [
      ['LGN', 'firstOrder'], ['MGN', 'firstOrder'], ['VPL', 'firstOrder'], ['VPM', 'firstOrder'],
      ['VA', 'higherOrder'], ['VL', 'higherOrder'], ['Pulvinar', 'higherOrder'], ['MD', 'higherOrder'],
      ['Anterior', 'higherOrder'], ['Intralaminar', 'intralaminar'], ['TRN', 'reticular'],
    ];
    for (const [id, kind] of definitions) {
      this.nuclei.set(id, {
        id, kind, activity: 0, relayDrive: 0, corticothalamicDrive: 0,
        inhibitoryDrive: 0, burstProbability: 0, tonicTransmission: 0,
      });
    }
  }

  public step(input: ThalamusInput): ThalamusState {
    if (!Number.isFinite(input.dtMs) || input.dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    this.timeMs += input.dtMs;

    const visual = c(input.visualDrive ?? 0);
    const auditory = c(input.auditoryDrive ?? 0);
    const somatic = c(input.somatosensoryDrive ?? 0);
    const motor = c(input.motorDrive ?? 0);
    const cognitive = c(input.cognitiveDrive ?? 0);
    const limbic = c(input.limbicDrive ?? 0);
    const feedback = c(input.corticalFeedback ?? 0);
    const arousal = c(input.brainstemArousal ?? 0);
    const gain = Math.max(0.1, Math.min(2, input.neuromodulatoryGain ?? 1));
    const sleep = c(input.sleepFraction ?? 0);

    const drives: Record<string, number> = {
      LGN: visual, MGN: auditory, VPL: somatic * 0.7, VPM: somatic * 0.3,
      VA: motor * 0.7 + cognitive * 0.3, VL: motor,
      Pulvinar: cognitive * 0.7 + visual * 0.3, MD: cognitive * 0.7 + limbic * 0.3,
      Anterior: limbic, Intralaminar: 0.55 * arousal + 0.45 * cognitive,
    };

    const trn = this.nuclei.get('TRN')!;
    trn.corticothalamicDrive = feedback;
    trn.inhibitoryDrive = c(0.55 * feedback + 0.25 * sleep + 0.20 * (1 - arousal));
    trn.activity = smooth(trn.activity, trn.inhibitoryDrive, input.dtMs, 12);

    for (const nucleus of this.nuclei.values()) {
      if (nucleus.id === 'TRN') continue;
      const drive = c(drives[nucleus.id] ?? 0);
      const higherOrder = nucleus.kind === 'higherOrder' ? 0.75 * feedback : 0.25 * feedback;
      const inhibition = c(0.68 * trn.activity + 0.20 * sleep);
      const hyperpolarization = c((inhibition + sleep * 0.35) * 0.95);
      const burst = c(0.70 * hyperpolarization + 0.30 * sleep);
      const tonic = c((drive + higherOrder) * gain * (1 - burst) * (0.55 + 0.45 * arousal));
      const target = c(0.60 * tonic + 0.25 * drive + 0.15 * higherOrder);

      nucleus.relayDrive = drive;
      nucleus.corticothalamicDrive = higherOrder;
      nucleus.inhibitoryDrive = inhibition;
      nucleus.burstProbability = burst;
      nucleus.tonicTransmission = tonic;
      nucleus.activity = smooth(nucleus.activity, target, input.dtMs);
    }

    const relay = (id: string) => this.nuclei.get(id)!.activity;
    const sensoryRelay = c(0.40 * relay('LGN') + 0.25 * relay('MGN') + 0.20 * relay('VPL') + 0.15 * relay('VPM'));
    const higherOrderRelay = c(0.28 * relay('VA') + 0.22 * relay('VL') + 0.28 * relay('Pulvinar') + 0.22 * relay('MD'));
    const motorRelay = c(0.55 * relay('VA') + 0.45 * relay('VL'));
    const cognitiveRelay = c(0.40 * relay('Pulvinar') + 0.40 * relay('MD') + 0.20 * relay('Anterior'));
    const arousalRelay = c(0.65 * relay('Intralaminar') + 0.35 * arousal);
    const gate = c((0.52 * sensoryRelay + 0.28 * higherOrderRelay + 0.20 * motorRelay) * (0.55 + 0.45 * arousal));
    const allBurst = [...this.nuclei.values()].filter(n => n.kind !== 'reticular').reduce((s, n) => s + n.burstProbability, 0) / 10;
    const mode: ThalamusState['relayMode'] = allBurst > 0.62 ? 'burst' : gate < 0.20 ? 'gated' : 'tonic';

    return {
      timeMs: this.timeMs,
      nuclei: Object.fromEntries([...this.nuclei].map(([id, n]) => [id, { ...n }])),
      reticularInhibition: trn.activity,
      sensoryRelay,
      higherOrderRelay,
      motorRelay,
      cognitiveRelay,
      arousalRelay,
      thalamocorticalGate: gate,
      corticothalamicFeedback: feedback,
      thalamicIntegration: c(0.35 * sensoryRelay + 0.25 * higherOrderRelay + 0.20 * motorRelay + 0.20 * arousalRelay),
      relayMode: mode,
    };
  }

  public getState(): ThalamusState { return this.step({ dtMs: 0 }); }

  /** Restore the complete thalamic relay state without advancing dynamics. */
  public importState(state: ThalamusState): void {
    if (!state || !Number.isFinite(state.timeMs) || state.timeMs < 0) {
      throw new Error('Invalid thalamic timeMs.');
    }
    const ids = [...this.nuclei.keys()];
    if (!state.nuclei || typeof state.nuclei !== 'object' ||
        Object.keys(state.nuclei).length !== ids.length ||
        ids.some((id) => !Object.prototype.hasOwnProperty.call(state.nuclei, id))) {
      throw new Error('Invalid thalamic nuclei set.');
    }
    const scalars = [state.reticularInhibition, state.sensoryRelay, state.higherOrderRelay,
      state.motorRelay, state.cognitiveRelay, state.arousalRelay, state.thalamocorticalGate,
      state.corticothalamicFeedback, state.thalamicIntegration];
    if (scalars.some((v) => !Number.isFinite(v) || v < 0 || v > 1)) {
      throw new Error('Invalid thalamic relay scalar.');
    }
    if (!['tonic', 'burst', 'gated'].includes(state.relayMode)) throw new Error('Invalid relay mode.');
    for (const id of ids) {
      const n = state.nuclei[id];
      const current = this.nuclei.get(id)!;
      if (!n || n.id !== id || n.kind !== current.kind) throw new Error(`Invalid thalamic nucleus: ${id}.`);
      const values = [n.activity, n.relayDrive, n.corticothalamicDrive, n.inhibitoryDrive, n.burstProbability, n.tonicTransmission];
      if (values.some((v) => !Number.isFinite(v) || v < 0 || v > 1)) throw new Error(`Invalid thalamic value: ${id}.`);
    }
    this.timeMs = state.timeMs;
    for (const id of ids) this.nuclei.set(id, { ...state.nuclei[id] });
  }

  public reset(): void {
    this.timeMs = 0;
    for (const n of this.nuclei.values()) {
      n.activity = 0; n.relayDrive = 0; n.corticothalamicDrive = 0;
      n.inhibitoryDrive = 0; n.burstProbability = 0; n.tonicTransmission = 0;
    }
  }
}
