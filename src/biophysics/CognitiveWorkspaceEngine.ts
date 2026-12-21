import fs from 'node:fs';
import path from 'node:path';
import {
  WorkingMemoryDynamicsEngine,
  type WorkingMemoryDynamicsInput,
  type WorkingMemoryDynamicsState,
} from './WorkingMemoryDynamicsEngine';
import {
  UncertaintyConfidenceEngine,
  type UncertaintyConfidenceInput,
  type UncertaintyConfidenceState,
} from './UncertaintyConfidenceEngine';

export interface CognitiveWorkspaceState {
  sensoryPriority: number;
  internalPriority: number;
  saliencePriority: number;
  goalPriority: number;
  attentionSelection: number;
  recurrentAmplification: number;
  workspaceIgnition: number;
  broadcastAvailability: number;
  competitionSuppression: number;
  workingMemory: WorkingMemoryDynamicsState;
  uncertainty: UncertaintyConfidenceState;
  stepCount: number;
  lastUpdatedAt: string | null;
}

export interface CognitiveWorkspaceInput {
  dtMs: number;
  visualDrive: number;
  auditoryDrive: number;
  somatosensoryDrive: number;
  olfactoryDrive: number;
  internalDrive: number;
  salienceDrive: number;
  goalStrength: number;
  attentionGain: number;
  thalamicRelay: number;
  arousal: number;
  recurrentCorticalDrive: number;
  novelty?: number;
  predictionError?: number;
  confidenceEstimate?: number;
  worldPredictionError?: number;
  memoryAccess?: number;
  actionOutcome?: number;
  distractorLoad?: number;
  incomingInformation?: number;
  capacityPressure?: number;
  prefrontalMaintenance?: number;
  globalBroadcast?: number;
}

const clamp = (value: number): number =>
  Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

const defaultWorkingMemory: WorkingMemoryDynamicsState = {
  encodingGate: 0,
  maintenanceActivity: 0,
  activeRepresentation: 0,
  refreshDrive: 0,
  interferenceSuppression: 0,
  capacityLoad: 0,
  overloadRisk: 0,
  workingMemoryStability: 0,
  broadcastReadiness: 0,
};

const defaultUncertainty: UncertaintyConfidenceState = {
  timeMs: 0,
  epistemicUncertainty: 0,
  decisionConfidence: 0,
  calibrationError: 0,
  ambiguitySignal: 0,
  confidenceUpdating: 0,
  certaintyStability: 0,
  confidencePrecision: 0,
};

const defaultState = (): CognitiveWorkspaceState => ({
  sensoryPriority: 0,
  internalPriority: 0,
  saliencePriority: 0,
  goalPriority: 0,
  attentionSelection: 0,
  recurrentAmplification: 0,
  workspaceIgnition: 0,
  broadcastAvailability: 0,
  competitionSuppression: 0,
  workingMemory: { ...defaultWorkingMemory },
  uncertainty: { ...defaultUncertainty },
  stepCount: 0,
  lastUpdatedAt: null,
});

export class CognitiveWorkspaceEngine {
  private readonly storagePath?: string;
  private readonly workingMemory = new WorkingMemoryDynamicsEngine();
  private readonly uncertainty = new UncertaintyConfidenceEngine();
  private state: CognitiveWorkspaceState;
  private timestampProvider:()=>string=()=>new Date().toISOString();

  /** Instance-owned clock for controlled replay; never patches global Date. */
  public setTimestampProvider(provider:()=>string):void {
    if(typeof provider!=='function')throw new Error('Workspace timestamp provider required');
    this.timestampProvider=provider;
  }

  constructor(storagePath?: string) {
    this.storagePath = storagePath;
    this.state = this.load();
    this.workingMemory.importState(this.state.workingMemory);
    this.uncertainty.importState(this.state.uncertainty);
  }

  public step(input: CognitiveWorkspaceInput): CognitiveWorkspaceState {
    const timestamp=this.timestampProvider();
    if(typeof timestamp!=='string'||!Number.isFinite(Date.parse(timestamp)))throw new Error('Invalid workspace timestamp');
    const dt = Math.max(0.1, Number.isFinite(input.dtMs) ? input.dtMs : 100);
    const sensory = clamp((input.visualDrive + input.auditoryDrive + input.somatosensoryDrive + input.olfactoryDrive) / 4);
    const internal = clamp(input.internalDrive);
    const salience = clamp(input.salienceDrive);
    const goal = clamp(input.goalStrength);
    const attention = clamp(input.attentionGain);
    const target = clamp(0.28 * sensory + 0.22 * internal + 0.22 * salience + 0.28 * goal);
    const gate = clamp(attention * input.thalamicRelay * (0.45 + 0.55 * input.arousal));

    this.state.sensoryPriority = this.smooth(this.state.sensoryPriority, sensory, dt);
    this.state.internalPriority = this.smooth(this.state.internalPriority, internal, dt);
    this.state.saliencePriority = this.smooth(this.state.saliencePriority, salience, dt);
    this.state.goalPriority = this.smooth(this.state.goalPriority, goal, dt);
    this.state.attentionSelection = this.smooth(this.state.attentionSelection, clamp(target * 0.65 + attention * 0.35), dt);
    this.state.competitionSuppression = this.smooth(this.state.competitionSuppression, clamp(this.state.attentionSelection * (0.55 + 0.45 * goal)), dt);
    const recurrentTarget = clamp(input.recurrentCorticalDrive * 0.45 + this.state.attentionSelection * 0.35 + gate * 0.20);
    this.state.recurrentAmplification = this.smooth(this.state.recurrentAmplification, recurrentTarget, dt);
    const ignitionTarget = clamp(Math.max(0, target - 0.42) * 1.7) * gate;
    this.state.workspaceIgnition = this.smooth(this.state.workspaceIgnition, ignitionTarget, dt);
    this.state.broadcastAvailability = this.smooth(
      this.state.broadcastAvailability,
      clamp(this.state.workspaceIgnition * 0.55 + this.state.recurrentAmplification * 0.25 + gate * 0.20),
      dt,
    );

    const predictionError = clamp(input.predictionError ?? (1 - salience) * 0.5);
    const novelty = clamp(input.novelty ?? salience);
    const workingMemoryInput: WorkingMemoryDynamicsInput = {
      dtMs: dt,
      attention,
      distractorLoad: clamp(input.distractorLoad ?? this.state.competitionSuppression * 0.35),
      goalRelevance: goal,
      novelty,
      globalBroadcast: clamp(input.globalBroadcast ?? this.state.broadcastAvailability),
      incomingInformation: clamp(input.incomingInformation ?? sensory),
      capacityPressure: clamp(input.capacityPressure ?? sensory),
      prefrontalMaintenance: clamp(input.prefrontalMaintenance ?? this.state.attentionSelection),
      recurrentAmplification: this.state.recurrentAmplification,
    };
    const uncertaintyInput: UncertaintyConfidenceInput = {
      dtMs: dt,
      predictionError,
      confidenceEstimate: clamp(input.confidenceEstimate ?? (1 - predictionError)),
      worldPredictionError: clamp(input.worldPredictionError ?? predictionError),
      memoryAccess: clamp(input.memoryAccess ?? this.state.broadcastAvailability),
      actionOutcome: clamp(input.actionOutcome ?? 0.5),
      novelty,
    };
    this.state.workingMemory = this.workingMemory.step(workingMemoryInput);
    this.state.uncertainty = this.uncertainty.step(uncertaintyInput);
    this.state.stepCount += 1;
    this.state.lastUpdatedAt = timestamp;
    this.persist();
    return this.getState();
  }

  public getState(): CognitiveWorkspaceState {
    return JSON.parse(JSON.stringify(this.state)) as CognitiveWorkspaceState;
  }

  public reset(): void {
    this.workingMemory.reset();
    this.uncertainty.reset();
    this.state = defaultState();
    this.persist();
  }

  private smooth(current: number, target: number, dt: number, tau = 70): number {
    return current + (target - current) * (1 - Math.exp(-dt / tau));
  }

  private load(): CognitiveWorkspaceState {
    if (!this.storagePath) return defaultState();
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<CognitiveWorkspaceState>;
      return {
        ...defaultState(),
        ...parsed,
        workingMemory: { ...defaultWorkingMemory, ...(parsed.workingMemory ?? {}) },
        uncertainty: { ...defaultUncertainty, ...(parsed.uncertainty ?? {}) },
        stepCount: Number.isFinite(parsed.stepCount) ? Number(parsed.stepCount) : 0,
      };
    } catch {
      return defaultState();
    }
  }

  private persist(): void {
    if (!this.storagePath) return;
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temporaryPath = this.storagePath + '.tmp';
      fs.writeFileSync(temporaryPath, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(temporaryPath, this.storagePath);
    } catch {
      // Workspace continuity must not block the cognitive/action pipeline.
    }
  }
}
