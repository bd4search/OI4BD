import fs from 'node:fs';
import path from 'node:path';
import type { PerceptionResult } from './PredictivePerceptionEngine';
import type { ActionExecution } from './SafeActionExecutionEngine';

export interface LearningState {
  version: 1;
  updates: number;
  successfulActions: number;
  blockedActions: number;
  modelConfidence: number;
  adaptationRate: number;
  patternReliability: Record<string, number>;
  lastUpdateAt: string | null;
  lastLesson: string;
  lastError: string | null;
}

export class AdaptiveLearningEngine {
  private readonly storagePath: string;
  private state: LearningState;

  constructor(storagePath: string) {
    this.storagePath = storagePath;
    this.state = this.load();
  }

  learn(type: string, perception: PerceptionResult, executions: ActionExecution[]): LearningState {
    try {
      const successful = executions.filter((item) => item.status === 'executed').length;
      const blocked = executions.filter((item) => item.status === 'awaiting-approval').length;
      const key = String(type).trim().toLowerCase().slice(0, 120);
      const previous = this.state.patternReliability[key] ?? 0.5;
      const outcome = executions.length === 0 ? 0.2 : successful / executions.length;
      const reliability = previous * 0.8 + outcome * 0.2;
      this.state.updates += 1;
      this.state.successfulActions += successful;
      this.state.blockedActions += blocked;
      this.state.adaptationRate = Math.min(1, 0.05 + this.state.updates / 200);
      this.state.modelConfidence = Math.max(
        0,
        Math.min(1, this.state.modelConfidence * 0.9 + reliability * 0.1),
      );
      this.state.patternReliability[key] = reliability;
      this.state.lastUpdateAt = new Date().toISOString();
      this.state.lastLesson = blocked > 0
        ? 'Some actions require approval; keep planning conservative.'
        : perception.predictionError > 0.6
          ? 'Novel signals need more context before confidence increases.'
          : 'Successful local execution strengthens this pattern.';
      this.state.lastError = null;
      this.persist();
    } catch (error) {
      this.state.lastError = error instanceof Error ? error.message : String(error);
      this.persist();
    }
    return this.getState();
  }

  getState(): LearningState {
    return JSON.parse(JSON.stringify(this.state)) as LearningState;
  }

  private load(): LearningState {
    try {
      const parsed = JSON.parse(fs.readFileSync(this.storagePath, 'utf8')) as Partial<LearningState>;
      return {
        version: 1,
        updates: parsed.updates ?? 0,
        successfulActions: parsed.successfulActions ?? 0,
        blockedActions: parsed.blockedActions ?? 0,
        modelConfidence: parsed.modelConfidence ?? 0.4,
        adaptationRate: parsed.adaptationRate ?? 0.05,
        patternReliability: parsed.patternReliability ?? {},
        lastUpdateAt: parsed.lastUpdateAt ?? null,
        lastLesson: parsed.lastLesson ?? 'No lesson learned yet.',
        lastError: parsed.lastError ?? null,
      };
    } catch {
      return {
        version: 1,
        updates: 0,
        successfulActions: 0,
        blockedActions: 0,
        modelConfidence: 0.4,
        adaptationRate: 0.05,
        patternReliability: {},
        lastUpdateAt: null,
        lastLesson: 'No lesson learned yet.',
        lastError: null,
      };
    }
  }

  private persist(): void {
    try {
      fs.mkdirSync(path.dirname(this.storagePath), { recursive: true });
      const temp = this.storagePath + '.tmp';
      fs.writeFileSync(temp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(temp, this.storagePath);
    } catch {
      // Learning failure must not stop action execution.
    }
  }
}