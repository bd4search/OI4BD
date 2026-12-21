/** Reduced cylindrical HH cable; NOT an anatomically calibrated human axon.
 * Geometry -> total capacitance/conductance, axial resistance -> coupling.
 * Backward-Euler coupled voltage solve + exponential half-step gates; sealed ends.
 */
import { AxonSegment, type AxonSegmentState } from './AxonSegment';
import {checkpointTree,checkpointRange,compatibleConfig} from './checkpointValidation';

export interface AxonTractConfig {
  /** Optional base-grid center-to-center resistance, MOhm (not a spike delay). */
  axialResistanceMohm: number;
  numNodes: number;
  internodesPerNode: number;
  isMyelinated: boolean;
  diameterMicrons: number;
  segmentLengthMicrons: number;
  axialResistivityOhmCm: number;
  spatialSubdivisions: number;
  maxSolverStepMs: number;
  nodeLengthMicrons: number;
  internodeLengthMicrons: number;
  nodeDiameterMicrons: number;
  activeSodiumConductanceMsPerCm2: number;
  activePotassiumConductanceMsPerCm2: number;
  activeLeakReversalMv: number;
}
export interface AxonTractState {
  timeMs: number;
  isMyelinated: boolean;
  totalLengthMicrons: number;
  segments: AxonSegmentState[];
  nodeVoltages: { nodeId: number; positionMicrons: number; voltage: number }[];
  transmissionVelocityMetersPerSec?: number;
}

export function cylindricalCableParameters(lengthUm: number, diameterUm: number, resistivityOhmCm: number) {
  if ([lengthUm, diameterUm, resistivityOhmCm].some(v => !Number.isFinite(v) || v <= 0))
    throw new Error('Positive finite cylinder dimensions/resistivity required');
  const lengthCm = lengthUm * 1e-4, diameterCm = diameterUm * 1e-4;
  const areaCm2 = Math.PI * diameterCm * lengthCm;
  const result = { areaCm2, capacitanceNf: areaCm2 * 1000,
    axialResistanceMohm: resistivityOhmCm * lengthCm / (Math.PI * (diameterCm / 2) ** 2) * 1e-6 };
  if (Object.values(result).some(v => !Number.isFinite(v) || v <= 0)) throw new Error('Unrepresentable cable geometry');
  return result;
}

export class AxonTract {
  private config: AxonTractConfig;
  private segments: AxonSegment[] = [];
  private timeMs = 0;
  private hillockInjectedCurrentNa = 0;
  private somaVm: number | null = null;
  private lastSomaTransferChargePc = 0;
  private geometry: { lengthMicrons: number; diameterMicrons: number; resistanceMohm: number }[] = [];
  private edgeConductancesUs: number[] = [];
  private physicalLengthMicrons = 0;

  constructor(customConfig: Partial<AxonTractConfig> = {}) {
    const defaults = { numNodes: 5, internodesPerNode: 2, isMyelinated: true,
      diameterMicrons: 2, segmentLengthMicrons: 50, axialResistivityOhmCm: 100,
      spatialSubdivisions: 1, maxSolverStepMs: 0.005 };
    const geometry = { ...defaults, ...customConfig };
    this.config = { ...geometry,
      nodeLengthMicrons: customConfig.nodeLengthMicrons ?? geometry.segmentLengthMicrons,
      internodeLengthMicrons: customConfig.internodeLengthMicrons ?? geometry.segmentLengthMicrons,
      nodeDiameterMicrons: customConfig.nodeDiameterMicrons ?? geometry.diameterMicrons,
      activeSodiumConductanceMsPerCm2: customConfig.activeSodiumConductanceMsPerCm2 ?? 120,
      activePotassiumConductanceMsPerCm2: customConfig.activePotassiumConductanceMsPerCm2 ?? 36,
      activeLeakReversalMv: customConfig.activeLeakReversalMv ?? -54.4,
      axialResistanceMohm: customConfig.axialResistanceMohm ??
      cylindricalCableParameters(geometry.segmentLengthMicrons, geometry.diameterMicrons, geometry.axialResistivityOhmCm).axialResistanceMohm };
    const c = this.config;
    if (!Number.isInteger(c.numNodes) || c.numNodes < 1 || c.numNodes > 32 ||
        !Number.isInteger(c.internodesPerNode) || c.internodesPerNode < 0 || c.internodesPerNode > 16 ||
        !Number.isInteger(c.spatialSubdivisions) || c.spatialSubdivisions < 1 || c.spatialSubdivisions > 9 ||
        typeof c.isMyelinated !== 'boolean' || !Number.isFinite(c.axialResistanceMohm) || c.axialResistanceMohm <= 0 ||
        ![c.nodeLengthMicrons, c.internodeLengthMicrons, c.nodeDiameterMicrons].every(v => Number.isFinite(v) && v > 0 && v <= 1e5) ||
        ![c.activeSodiumConductanceMsPerCm2, c.activePotassiumConductanceMsPerCm2].every(v => Number.isFinite(v) && v >= 0 && v <= 10000) ||
        !Number.isFinite(c.activeLeakReversalMv) || c.activeLeakReversalMv < -150 || c.activeLeakReversalMv > 100 ||
        !Number.isFinite(c.maxSolverStepMs) || c.maxSolverStepMs < 0.0005 || c.maxSolverStepMs > 0.02 ||
        (c.numNodes + (c.numNodes - 1) * c.internodesPerNode) * c.spatialSubdivisions > 512)
      throw new Error('Invalid or unbounded cable configuration');
    this.buildTract();
  }

  private buildTract(): void {
    const c = this.config;
    const referenceResistance = cylindricalCableParameters(c.segmentLengthMicrons, c.diameterMicrons, c.axialResistivityOhmCm).axialResistanceMohm;
    const resistanceScale = c.axialResistanceMohm / referenceResistance;
    const baseCount = c.numNodes + (c.numNodes - 1) * c.internodesPerNode;
    let position = 0;
    for (let base = 0; base < baseCount; base++) {
      const isNode = base % (c.internodesPerNode + 1) === 0;
      const insulated = c.isMyelinated && !isNode;
      const dx = (isNode ? c.nodeLengthMicrons : c.internodeLengthMicrons) / c.spatialSubdivisions;
      const diameter = isNode ? c.nodeDiameterMicrons : c.diameterMicrons;
      const { areaCm2, capacitanceNf, axialResistanceMohm } = cylindricalCableParameters(dx, diameter, c.axialResistivityOhmCm);
      for (let sub = 0; sub < c.spatialSubdivisions; sub++) {
        const id = this.segments.length;
        this.geometry.push({ lengthMicrons: dx, diameterMicrons: diameter, resistanceMohm: axialResistanceMohm * resistanceScale });
        this.segments.push(new AxonSegment({ id,
          type: insulated ? 'MyelinatedInternode' : 'NodeOfRanvier',
          positionMicrons: position + dx / 2 - c.nodeLengthMicrons / 2,
          Cm_nF: capacitanceNf / (insulated ? 50 : 1),
          gL_uS: areaCm2 * 300 / (insulated ? 60 : 1), // 0.3 mS/cm2 -> uS
          EL_mV: insulated ? -65 : c.activeLeakReversalMv, Vrest_mV: -65,
          gNa_uS: areaCm2 * c.activeSodiumConductanceMsPerCm2 * 1000,
          gK_uS: areaCm2 * c.activePotassiumConductanceMsPerCm2 * 1000,
        }));
        position += dx;
      }
    }
    this.physicalLengthMicrons = position;
    this.edgeConductancesUs = this.geometry.slice(1).map((g, i) =>
      1 / ((g.resistanceMohm + this.geometry[i].resistanceMohm) / 2));
  }

  public injectHillockCurrent(currentNa: number): void {
    if (!Number.isFinite(currentNa)) throw new Error('Finite axon stimulus required');
    this.somaVm = null; this.hillockInjectedCurrentNa = currentNa;
  }

  public step(dt: number): void {
    if (!Number.isFinite(dt) || dt <= 0 || dt > 1) throw new Error('Axon dt must be in (0, 1] ms');
    if(!Number.isFinite(this.timeMs+dt))throw new Error('Axon clock overflow');
    this.lastSomaTransferChargePc = 0;
    const steps = Math.ceil(dt / this.config.maxSolverStepMs), h = dt / steps;
    const n = this.segments.length;
    for (let k = 0; k < steps; k++) {
      const diagonal = new Float64Array(n), rhs = new Float64Array(n);
      this.segments.forEach(s => s.advanceCableGates(h / 2));
      for (let i = 0; i < n; i++) {
        const segment = this.segments[i], terms = segment.getCableTerms(), mass = terms.capacitanceNf / h;
        const gLeft = i > 0 ? this.edgeConductancesUs[i - 1] : 0;
        const gRight = i < n - 1 ? this.edgeConductancesUs[i] : 0;
        diagonal[i] = mass + terms.conductanceUs + gLeft + gRight;
        rhs[i] = mass * segment.getVoltage() + terms.reversalCurrentNa + (i === 0 ? this.hillockInjectedCurrentNa : 0);
        // Soma boundary is coupled continuously, with no threshold or queued arrival.
        if (i === 0 && this.somaVm !== null) {
          const somaConductance = 1 / this.config.axialResistanceMohm;
          diagonal[i] += somaConductance; rhs[i] += somaConductance * this.somaVm;
        }
        if (i > 0) {
          const factor = -gLeft / diagonal[i - 1];
          diagonal[i] += factor * gLeft; rhs[i] -= factor * rhs[i - 1];
        }
      }
      // Thomas solve: all compartments are coupled, not driven by stale axial currents.
      for (let i = n - 1; i >= 0; i--) {
        const voltage = (rhs[i] + (i < n - 1 ? this.edgeConductancesUs[i] * this.segments[i + 1].getVoltage() : 0)) / diagonal[i];
        if (!Number.isFinite(voltage) || voltage < -200 || voltage > 150)
          throw new Error('Cable left validated numerical domain; reduce stimulus or refine model');
        this.segments[i].setVoltage(voltage);
      }
      if (this.somaVm !== null) {
        // The implicit boundary current integrated over h: nA*ms = pC.
        this.lastSomaTransferChargePc += (this.somaVm - this.segments[0].getVoltage()) /
          this.config.axialResistanceMohm * h;
      }
      this.segments.forEach(s => s.advanceCableGates(h / 2));
    }
    this.timeMs += dt;
  }

  public getSegments(): AxonSegment[] { return this.segments; }
  public getNodeSegments(): AxonSegment[] { return this.segments.filter(s => s.type === 'NodeOfRanvier'); }
  /** Fixed physical probe regions, independent of numerical subdivision count.
   * Odd subdivision counts put the probe exactly at each base-region center.
   * Full micro-compartment states remain available via getSegments/getNodeSegments.
   */
  public getConductionProbeSegments(): AxonSegment[] {
    const n = this.config.spatialSubdivisions;
    return this.segments.filter((s, i) => i % n === Math.floor(n / 2) && s.type === 'NodeOfRanvier');
  }
  public getTime(): number { return this.timeMs; }
  public exportCheckpoint() {
    return {schema:'oi.axon-tract.v1' as const,scope:'reduced-cable-owners-only' as const,
      config:{...this.config},timeMs:this.timeMs,
      boundary:{somaCoupled:this.somaVm!==null,somaVm:this.somaVm??0,currentNa:this.hillockInjectedCurrentNa},
      lastSomaTransferChargePc:this.lastSomaTransferChargePc,
      segments:this.segments.map(segment=>segment.exportCheckpoint())};
  }
  public validateCheckpoint(input:unknown):ReturnType<AxonTract['exportCheckpoint']> {
    const cp=checkpointTree(input,this.exportCheckpoint());
    compatibleConfig(cp.config,this.config);checkpointRange([cp.timeMs]);
    if((cp.boundary.somaCoupled&&cp.boundary.currentNa!==0)||(!cp.boundary.somaCoupled&&cp.boundary.somaVm!==0))
      throw new Error('Inconsistent axon boundary mode');
    cp.segments=cp.segments.map((segment,i)=>this.segments[i].validateCheckpoint(segment));
    return cp;
  }
  public importCheckpoint(input:unknown):void {
    const cp=this.validateCheckpoint(input); // validate every segment before any commit
    this.segments.forEach((segment,i)=>segment.importCheckpoint(cp.segments[i]));
    this.timeMs=cp.timeMs;this.somaVm=cp.boundary.somaCoupled?cp.boundary.somaVm:null;
    this.hillockInjectedCurrentNa=cp.boundary.currentNa;
    this.lastSomaTransferChargePc=cp.lastSomaTransferChargePc;
  }
  public getGeometry() { return { config: { ...this.config }, physicalLengthMicrons: this.physicalLengthMicrons,
    segments: this.geometry.map(g => ({ ...g })), edgeConductancesUs: [...this.edgeConductancesUs] }; }
  public getState(): AxonTractState {
    return { timeMs: this.timeMs, isMyelinated: this.config.isMyelinated,
      totalLengthMicrons: this.segments.at(-1)!.positionMicrons - this.segments[0].positionMicrons,
      segments: this.segments.map(s => s.getState()),
      nodeVoltages: this.getNodeSegments().map(s => ({ nodeId: s.id, positionMicrons: s.positionMicrons, voltage: s.getVoltage() })) };
  }
  public getTerminalVoltage(): number { return this.segments.at(-1)!.getVoltage(); }
  public getLastSomaTransferChargePc(): number { return this.lastSomaTransferChargePc; }
  public driveFromSomaVoltage(somaVm: number): void {
    if (!Number.isFinite(somaVm)) throw new Error('Finite soma voltage required');
    this.somaVm = somaVm; this.hillockInjectedCurrentNa = 0;
  }
  public reset(): void {
    this.timeMs = 0; this.hillockInjectedCurrentNa = 0; this.somaVm = null;
    this.lastSomaTransferChargePc = 0;
    this.segments.forEach(s => s.reset());
  }
}
