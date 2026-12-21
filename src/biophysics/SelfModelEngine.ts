import fs from 'node:fs';
import path from 'node:path';

export interface SelfReflectionInput {
  signalType: string;
  predictionError: number;
  goal: string;
  lesson: string;
  successfulActions: number;
  blockedActions: number;
}

export interface SelfModelState {
  version: 1;
  selfId: string;
  identity: string;
  capabilityConfidence: number;
  uncertainty: number;
  agency: number;
  activeNeed: 'understand' | 'learn' | 'stabilize' | 'consolidate';
  beliefs: Record<string, number>;
  autobiographicalEpisodes: Array<{
    signalType: string;
    goal: string;
    lesson: string;
    outcome: string;
    createdAt: string;
  }>;
  lastReflection: string;
  lastReflectionAt: string | null;
  lastError: string | null;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export class SelfModelEngine {
  private readonly storagePath: string;
  private state: SelfModelState;

  constructor(storagePath: string) {
    this.storagePath = storagePath;
    this.state = this.load();
  }

  reflect(input: SelfReflectionInput): SelfModelState {
    try {
      const total = input.successfulActions + input.blockedActions;
      const outcome = total === 0 ? 0.4 : input.successfulActions / total;
      this.state.capabilityConfidence = clamp(
        this.state.capabilityConfidence * 0.88 + outcome * 0.12,
      );
      this.state.uncertainty = clamp(
        this.state.uncertainty * 0.85 + input.predictionError * 0.15,
      );
      this.state.agency = clamp(
        this.state.agency * 0.9 + (input.successfulActions > 0 ? 0.1 : -0.04),
      );
      this.state.activeNeed = input.predictionError > 0.6
        ? 'understand'
        : input.blockedActions > 0
          ? 'stabilize'
          : 'learn';
      this.state.beliefs[input.signalType] = clamp(
        (this.state.beliefs[input.signalType] ?? 0.4) * 0.8 + outcome * 0.2,
      );
      this.state.autobiographicalEpisodes.push({
        signalType: input.signalType,
        goal: input.goal,
        lesson: input.lesson,
        outcome: outcome >= 0.5 ? 'partially-successful' : 'needs-more-context',
        createdAt: new Date().toISOString(),
      });
      this.state.autobiographicalEpisodes = this.state.autobiographicalEpisodes.slice(-128);
      this.state.lastReflection =
        'I updated my self-model after processing ' + input.signalType +
        '; confidence=' + this.state.capabilityConfidence.toFixed(2) +
        ', uncertainty=' + this.state.uncertainty.toFixed(2) + '.';
      this.state.lastReflectionAt = new Date().toISOString();
      this.state.lastError = null;
      this.persist();
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
      this.persist();
    }
    return this.getState();
  }

  getState(): SelfModelState {
    return JSON.parse(JSON.stringify(this.state)) as SelfModelState;
  }

  private load(): SelfModelState {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<SelfModelState>;
      return { ...this.initial(), ...parsed };
    } catch {
      return this.initial();
    }
  }

  private initial(): SelfModelState {
    return {
      version: 1,
      selfId: 'organic-brain-local',
      identity: 'A local-first autonomous cognitive system.',
      capabilityConfidence: 0.35,
      uncertainty: 0.6,
      agency: 0.4,
      activeNeed: 'understand',
      beliefs: {},
      autobiographicalEpisodes: [],
      lastReflection: 'I am initializing my self-model.',
      lastReflectionAt: null,
      lastError: null,
    };
  }

  private persist(): void {
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temp = this.storagePath + '.tmp';
      fs.writeFileSync(temp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(temp, this.storagePath);
    } catch {
      // Self-model persistence must not stop the cognitive loop.
    }
  }
}