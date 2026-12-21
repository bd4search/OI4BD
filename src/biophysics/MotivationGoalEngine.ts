import fs from 'node:fs';
import path from 'node:path';
import type { PerceptionResult } from './PredictivePerceptionEngine';

export type GoalKind = 'understand-signal' | 'protect-coherence' | 'consolidate-memory' | 'explore-novelty';

export interface MotivationState {
  version: 1;
  cycles: number;
  curiosity: number;
  coherence: number;
  learning: number;
  stability: number;
  activeGoal: GoalKind;
  goalReason: string;
  lastDecisionAt: string | null;
  lastError: string | null;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export class MotivationGoalEngine {
  private readonly storagePath: string;
  private state: MotivationState;

  constructor(storagePath: string) {
    this.storagePath = storagePath;
    this.state = this.load();
  }

  decide(perception: PerceptionResult, phase: string): MotivationState {
    try {
      this.state.cycles += 1;
      this.state.lastDecisionAt = new Date().toISOString();
      this.state.curiosity = clamp(this.state.curiosity * 0.9 + perception.novelty * 0.2);
      this.state.learning = clamp(this.state.learning * 0.9 + perception.predictionError * 0.2);
      this.state.coherence = clamp(this.state.coherence * 0.92 + perception.salience * 0.12);
      this.state.stability = clamp(this.state.stability * 0.94 + (phase === 'sleep' ? 0.08 : 0.01));

      if (phase === 'sleep') {
        this.state.activeGoal = 'consolidate-memory';
        this.state.goalReason = 'sleep phase prioritizes memory consolidation';
      } else if (perception.predictionError > 0.6) {
        this.state.activeGoal = 'understand-signal';
        this.state.goalReason = 'high prediction error requires explanation';
      } else if (perception.novelty > 0.7) {
        this.state.activeGoal = 'explore-novelty';
        this.state.goalReason = 'novel signal deserves focused exploration';
      } else {
        this.state.activeGoal = 'protect-coherence';
        this.state.goalReason = 'maintain a stable and consistent internal model';
      }
      this.persist();
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
      this.persist();
    }
    return this.getState();
  }

  getState(): MotivationState {
    return JSON.parse(JSON.stringify(this.state)) as MotivationState;
  }

  private load(): MotivationState {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<MotivationState>;
      return { ...this.initial(), ...parsed };
    } catch {
      return this.initial();
    }
  }

  private initial(): MotivationState {
    return {
      version: 1,
      cycles: 0,
      curiosity: 0.55,
      coherence: 0.5,
      learning: 0.5,
      stability: 0.6,
      activeGoal: 'protect-coherence',
      goalReason: 'initial internal stability',
      lastDecisionAt: null,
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
      // Goal selection must not stop the life loop.
    }
  }
}