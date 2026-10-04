/** @license SPDX-License-Identifier: Apache-2.0
 * P0 — distributed recurrent connectome architecture.
 *
 * এটি human-scale node count নয়; বরং region/population graph-এর authoritative
 * substrate। একই state representation পরবর্তীতে আরও population-এ expand করা যায়।
 */
export interface ConnectomeRegionState {
  id: string;
  activity: number;
  inputDrive: number;
  outputDrive: number;
  metabolicSupport: number;
}

export interface ConnectomeProjectionState {
  id: string;
  source: string;
  target: string;
  weight: number;
  delayMs: number;
  excitation: number;
  inhibition: number;
  plasticityTrace: number;
}

export interface DistributedConnectomeArchitectureState {
  timeMs: number;
  regions: Record<string, ConnectomeRegionState>;
  projections: Record<string, ConnectomeProjectionState>;
  recurrentExcitation: number;
  recurrentInhibition: number;
  networkIntegration: number;
  longRangeRecurrence: number;
  causalClosure: number;
}

const c = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : 0));
const smooth = (x: number, t: number, dt: number, tau = 35) => x + (t - x) * (1 - Math.exp(-Math.max(0, dt) / tau));

export class DistributedConnectomeArchitecture {
  private timeMs = 0;
  private readonly regions = new Map<string, ConnectomeRegionState>();
  private readonly projections = new Map<string, ConnectomeProjectionState>();

  constructor() {
    const ids = ['Cortex', 'Thalamus', 'Hippocampus', 'BasalGanglia', 'Cerebellum', 'Brainstem', 'Hypothalamus', 'Amygdala'];
    for (const id of ids) this.regions.set(id, { id, activity: 0, inputDrive: 0, outputDrive: 0, metabolicSupport: 1 });

    const links: Array<[string, string, number, number]> = [
      ['Cortex', 'Thalamus', 0.62, 6], ['Thalamus', 'Cortex', 0.78, 5],
      ['Cortex', 'Hippocampus', 0.52, 18], ['Hippocampus', 'Cortex', 0.48, 20],
      ['Cortex', 'BasalGanglia', 0.58, 10], ['BasalGanglia', 'Thalamus', 0.65, 8],
      ['Cortex', 'Cerebellum', 0.40, 14], ['Cerebellum', 'Thalamus', 0.46, 12],
      ['Brainstem', 'Thalamus', 0.55, 8], ['Thalamus', 'Brainstem', 0.30, 10],
      ['Hypothalamus', 'Brainstem', 0.58, 12], ['Brainstem', 'Cortex', 0.44, 15],
      ['Amygdala', 'Hypothalamus', 0.52, 12], ['Cortex', 'Amygdala', 0.38, 16],
      ['Hippocampus', 'Amygdala', 0.32, 20], ['Amygdala', 'Cortex', 0.40, 15],
      ['BasalGanglia', 'Cortex', 0.34, 11], ['Cerebellum', 'Cortex', 0.28, 13],
    ];
    links.forEach(([source, target, weight, delayMs], index) => {
      const id = `${source}->${target}#${index}`;
      this.projections.set(id, { id, source, target, weight, delayMs, excitation: 0, inhibition: 0, plasticityTrace: 0 });
    });
  }

  public step(
    dtMs: number,
    regionInputs: Partial<Record<string, number>>,
    neuromodulatoryGain = 1,
    developmentalPlasticity = 0.5,
  ): DistributedConnectomeArchitectureState {
    if (!Number.isFinite(dtMs) || dtMs < 0) throw new Error('dtMs must be finite and non-negative');
    this.timeMs += dtMs;
    const incoming = new Map<string, number>();
    for (const id of this.regions.keys()) incoming.set(id, 0);

    for (const projection of this.projections.values()) {
      const source = this.regions.get(projection.source)!;
      const target = this.regions.get(projection.target)!;
      const signal = source.activity * projection.weight;
      const signed = projection.source === 'Brainstem' || projection.source === 'BasalGanglia' || projection.source === 'Cerebellum'
        ? signal
        : signal;
      incoming.set(target.id, (incoming.get(target.id) ?? 0) + signed);
      projection.excitation = c(Math.max(0, signal));
      projection.inhibition = c(Math.max(0, -signal));
      const activityError = target.activity - source.activity;
      projection.plasticityTrace = c(0.96 * projection.plasticityTrace + 0.04 * Math.abs(activityError) * developmentalPlasticity);
      projection.weight = c(
        projection.weight + 0.002 * neuromodulatoryGain * developmentalPlasticity * source.activity * (target.activity - 0.5),
        0.05, 1.5,
      );
    }

    for (const region of this.regions.values()) {
      const external = c(regionInputs[region.id] ?? 0);
      const net = c(0.72 * external + 0.28 * (incoming.get(region.id) ?? 0));
      region.inputDrive = external;
      region.outputDrive = net;
      region.activity = smooth(region.activity, net, dtMs);
      region.metabolicSupport = c(1 - 0.15 * Math.max(0, region.activity - 0.85));
    }

    const activities = [...this.regions.values()].map(r => r.activity);
    const mean = activities.reduce((a, b) => a + b, 0) / activities.length;
    const variance = activities.reduce((s, x) => s + (x - mean) ** 2, 0) / activities.length;
    let exc = 0, inh = 0, trace = 0;
    for (const p of this.projections.values()) { exc += p.excitation; inh += p.inhibition; trace += p.plasticityTrace; }
    const recurrentExcitation = c(exc / this.projections.size);
    const recurrentInhibition = c(inh / this.projections.size);
    const integration = c(0.35 * (1 - Math.min(1, Math.sqrt(variance) * 2)) + 0.30 * mean + 0.20 * (1 - Math.abs(recurrentExcitation - recurrentInhibition)) + 0.15 * c(neuromodulatoryGain / 2));
    const longRange = c(0.50 * integration + 0.30 * recurrentExcitation + 0.20 * (1 - Math.min(1, Math.sqrt(variance) * 2)));
    const closure = c(0.55 * longRange + 0.25 * integration + 0.20 * (1 - Math.abs(recurrentExcitation - recurrentInhibition)));

    return {
      timeMs: this.timeMs,
      regions: Object.fromEntries([...this.regions].map(([id, r]) => [id, { ...r }])),
      projections: Object.fromEntries([...this.projections].map(([id, p]) => [id, { ...p }])),
      recurrentExcitation, recurrentInhibition, networkIntegration: integration,
      longRangeRecurrence: longRange, causalClosure: closure,
    };
  }

  public getState(): DistributedConnectomeArchitectureState {
    return {
      timeMs: this.timeMs,
      regions: Object.fromEntries([...this.regions].map(([id, r]) => [id, { ...r }])),
      projections: Object.fromEntries([...this.projections].map(([id, p]) => [id, { ...p }])),
      recurrentExcitation: 0, recurrentInhibition: 0, networkIntegration: 0,
      longRangeRecurrence: 0, causalClosure: 0,
    };
  }

  public reset(): void {
    this.timeMs = 0;
    for (const region of this.regions.values()) {
      region.activity = 0; region.inputDrive = 0; region.outputDrive = 0; region.metabolicSupport = 1;
    }
    for (const projection of this.projections.values()) {
      projection.plasticityTrace = 0;
    }
  }
}
