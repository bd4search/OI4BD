import fs from 'node:fs';
import path from 'node:path';

export type CognitivePhase = 'wake' | 'focus' | 'rest' | 'sleep';
export type CognitiveGoal = 'understand' | 'maintain' | 'reflect' | 'consolidate';

export interface CognitiveState {
  version: 1;
  cycles: number;
  lastCycleAt: string | null;
  phase: CognitivePhase;
  goal: CognitiveGoal;
  attention: number;
  arousal: number;
  valence: number;
  curiosity: number;
  maintenanceDrive: number;
  coherenceDrive: number;
  predictionError: number;
  lastThought: string;
  lastError: string | null;
}

export interface CognitiveCycleInput {
  phase: CognitivePhase;
  eventCount: number;
  intentKind?: string;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function initialState(): CognitiveState {
  return {
    version: 1,
    cycles: 0,
    lastCycleAt: null,
    phase: 'wake',
    goal: 'maintain',
    attention: 0.5,
    arousal: 0.45,
    valence: 0,
    curiosity: 0.55,
    maintenanceDrive: 0.5,
    coherenceDrive: 0.5,
    predictionError: 0,
    lastThought: 'I am maintaining internal continuity.',
    lastError: null,
  };
}

export class CognitiveCycleEngine {
  private readonly storagePath: string;
  private state: CognitiveState;

  constructor(storagePath: string) {
    this.storagePath = storagePath;
    this.state = this.load();
  }

  cycle(input: CognitiveCycleInput): CognitiveState {
    try {
      const events = Math.max(0, input.eventCount);
      const novelty = clamp(events / 8);
      this.state.cycles += 1;
      this.state.lastCycleAt = new Date().toISOString();
      this.state.phase = input.phase;
      this.state.predictionError = clamp(
        this.state.predictionError * 0.75 + novelty * 0.25,
      );
      this.state.curiosity = clamp(
        this.state.curiosity * 0.92 + this.state.predictionError * 0.16,
      );
      this.state.maintenanceDrive = clamp(
        this.state.maintenanceDrive * 0.9 + (input.phase === 'sleep' ? 0.2 : 0.03),
      );
      this.state.coherenceDrive = clamp(
        this.state.coherenceDrive * 0.92 + this.state.predictionError * 0.12,
      );
      this.state.arousal = clamp(
        input.phase === 'sleep'
          ? this.state.arousal * 0.88
          : this.state.arousal * 0.94 + novelty * 0.12,
      );
      this.state.attention = clamp(
        this.state.arousal * 0.45 +
        this.state.curiosity * 0.3 +
        this.state.coherenceDrive * 0.25,
      );
      this.state.valence = clamp(
        0.5 + (this.state.coherenceDrive - this.state.predictionError) * 0.45,
      );

      if (input.phase === 'sleep') {
        this.state.goal = 'consolidate';
        this.state.lastThought = 'I am replaying and consolidating what I learned.';
      } else if (input.phase === 'rest') {
        this.state.goal = 'reflect';
        this.state.lastThought = 'I am reviewing internal continuity and unresolved signals.';
      } else if (events > 0 || this.state.predictionError > 0.25) {
        this.state.goal = 'understand';
        this.state.lastThought = 'I am trying to reduce uncertainty about a new signal.';
      } else {
        this.state.goal = 'maintain';
        this.state.lastThought = 'I am maintaining stability while looking for useful novelty.';
      }

      this.persist();
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
      this.persist();
    }
    return this.getState();
  }

  getState(): CognitiveState {
    return JSON.parse(JSON.stringify(this.state)) as CognitiveState;
  }

  private load(): CognitiveState {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<CognitiveState>;
      return { ...initialState(), ...parsed };
    } catch {
      return initialState();
    }
  }

  private persist(): void {
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temp = this.storagePath + '.tmp';
      fs.writeFileSync(temp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(temp, this.storagePath);
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
    }
  }
}